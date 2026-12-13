import { test, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { kall } from "./kall.mjs"
import { getStore } from "@netlify/blobs"
import helsedata, { lesJsonStat, periodeNavn, tilSerier } from "../../netlify/functions/helsedata.mts"

// Lager et JSON-stat2-datasett med én verdi per kombinasjon av kategorier.
const datasett = (dimensjoner, verdi = (i) => i + 1) => {
    const id = Object.keys(dimensjoner)
    const size = id.map(d => dimensjoner[d].length)
    const antall = size.reduce((a, b) => a * b, 1)
    return {
        version: "2.0", class: "dataset", id, size,
        dimension: Object.fromEntries(id.map(d => [d, { category: { index: dimensjoner[d] } }])),
        value: Array.from({ length: antall }, (_, i) => verdi(i)),
    }
}

let kalte = []
let verdi

// Svarer som FHI (POST med dimensjoner i body) og SSB (GET med valueCodes i adressen).
const falskFetch = async (url, init = {}) => {
    kalte.push({ url, init })
    if (url.startsWith("https://statistikk-data.fhi.no/api/open/v1/")) {
        const { dimensions } = JSON.parse(init.body)
        const dims = Object.fromEntries(dimensions.map(d => [d.code, d.code === "AAR" ? ["2012_2012", "2013_2013"] : d.values]))
        return Response.json(datasett(dims, verdi))
    }
    if (url.startsWith("https://data.ssb.no/api/pxwebapi/v2/tables/13762/data?")) {
        return Response.json(datasett({ Tilfredshet: ["01"], Kjonn: ["0", "2", "1"], Alder: ["18+"], ContentsCode: ["Gjsn"], Tid: ["2020", "2021"] }, verdi))
    }
    return new Response("Ukjent adresse", { status: 404 })
}

const hent = () => kall(helsedata, "GET", "/api/helsedata")
const lager = getStore("helsedata")

beforeEach((t) => {
    kalte = []
    verdi = (i) => i + 1
    t.mock.method(globalThis, "fetch", falskFetch)
    t.mock.method(console, "error", () => {})
})

test("uten lagrede tall og med kildene nede svarer API-et 502", async (t) => {
    t.mock.method(globalThis, "fetch", async () => { throw new Error("nede") })
    assert.equal((await hent()).status, 502)
})

test("GET henter alle indikatorene fra kildene og lagrer dem", async () => {
    const svar = await hent()
    assert.equal(svar.status, 200)
    assert.match(svar.headers.get("netlify-cdn-cache-control"), /s-maxage=86400/)
    const data = await svar.json()
    assert.equal(data.fylker.length, 16)
    assert.deepEqual(data.indikatorer.map(i => i.id),
        ["depressive-symptomer", "ensomhet", "livskvalitet-ungdom", "tilfredshet-voksne", "selvmord",
            "psykisk-helsevern-voksne", "psykisk-helsevern-barn"])
    assert.deepEqual(data.indikatorer.map(i => i.aldersgruppe), ["barn", "barn", "barn", "voksne", "alle", "voksne", "barn"])

    const depresjon = data.indikatorer[0]
    assert.deepEqual(depresjon.perioder, ["2012", "2013"])
    assert.deepEqual(Object.keys(depresjon.serier).length, 16)
    assert.deepEqual(depresjon.serier["0"].map(s => s.navn), ["Alle", "Jenter", "Gutter"])
    assert.equal(depresjon.lisens.navn, "NLOD 2.0")

    assert.deepEqual(data.indikatorer[3].serier["0"].map(s => s.navn), ["Alle", "Kvinner", "Menn"])
    assert.deepEqual(data.indikatorer[5].serier["0"].map(s => s.navn), ["Pasienter"])
    assert.equal(data.indikatorer[5].serier["03"], undefined)
    assert.ok(kalte.some(k => k.url.endsWith("/npr/Table/464/data")))

    assert.equal((await lager.get("siste-v2", { type: "json" })).hentet, data.hentet)
})

test("sikkerhet: funksjonen kaller bare FHI og SSB, med faste spørringer", async () => {
    await lager.delete("siste-v2")
    await hent()
    assert.equal(kalte.length, 7)
    for (const { url } of kalte) {
        assert.ok(url.startsWith("https://statistikk-data.fhi.no/") || url.startsWith("https://data.ssb.no/"), url)
    }
    const depresjon = JSON.parse(kalte.find(k => k.url.endsWith("/nokkel/Table/339/data")).init.body)
    assert.deepEqual(depresjon.dimensions.find(d => d.code === "DEPRESJON"), { code: "DEPRESJON", filter: "item", values: ["Ja"] })
    assert.equal(depresjon.response.format, "json-stat2")
})

test("tall som er yngre enn 30 dager, serveres uten nye kall til kildene", async () => {
    await hent()
    kalte = []
    assert.equal((await hent()).status, 200)
    assert.equal(kalte.length, 0)
})

test("tall eldre enn 30 dager hentes på nytt", async () => {
    const gamle = await lager.get("siste-v2", { type: "json" })
    await lager.setJSON("siste-v2", { ...gamle, hentet: "2020-01-01T00:00:00.000Z" })
    const data = await (await hent()).json()
    assert.notEqual(data.hentet, "2020-01-01T00:00:00.000Z")
    assert.ok(kalte.length > 0)
})

test("feiler kildene, brukes de gamle tallene videre", async (t) => {
    const gamle = await lager.get("siste-v2", { type: "json" })
    await lager.setJSON("siste-v2", { ...gamle, hentet: "2020-01-01T00:00:00.000Z" })
    t.mock.method(globalThis, "fetch", async () => new Response("Feil", { status: 500 }))
    const svar = await hent()
    assert.equal(svar.status, 200)
    assert.equal((await svar.json()).hentet, "2020-01-01T00:00:00.000Z")
})

test("en kilde uten tall lagres ikke", async () => {
    await lager.setJSON("siste-v2", { hentet: "2020-01-01T00:00:00.000Z", indikatorer: [] })
    verdi = () => ".."
    const data = await (await hent()).json()
    assert.equal(data.hentet, "2020-01-01T00:00:00.000Z")
    assert.equal((await lager.get("siste-v2", { type: "json" })).hentet, "2020-01-01T00:00:00.000Z")
})

test("andre metoder enn GET gir 405", async () => {
    for (const metode of ["POST", "PUT", "DELETE"]) {
        assert.equal((await kall(helsedata, metode, "/api/helsedata")).status, 405)
    }
})

test("lesJsonStat tåler index som objekt, glisne verdier og manglende tall", () => {
    const ds = {
        class: "dataset", id: ["A", "B"], size: [2, 3],
        dimension: { A: { category: { index: { y: 1, x: 0 } } }, B: { category: { index: ["1", "2", "3"] } } },
        // FHI bruker ".." og "." for tall som mangler eller er skjult.
        value: { 0: "..", 1: 5, 2: ".", 3: null, 4: "", 5: 7 },
    }
    assert.deepEqual(lesJsonStat(ds), [{ A: "x", B: "2", verdi: 5 }, { A: "y", B: "3", verdi: 7 }])
    assert.throws(() => lesJsonStat({ class: "collection" }))
    assert.throws(() => lesJsonStat({ ...ds, value: [Infinity] }), /Ugyldig tallverdi/)
})

test("periodeNavn og tilSerier", () => {
    assert.equal(periodeNavn("2012_2012"), "2012")
    assert.equal(periodeNavn("2021_2025"), "2021–2025")
    assert.equal(periodeNavn("2020"), "2020")
    const { perioder, serier } = tilSerier([
        { geo: "0", periode: "2013_2013", serie: "Alle", verdi: 2 },
        { geo: "0", periode: "2012_2012", serie: "Alle", verdi: 1 },
        { geo: "03", periode: "2013_2013", serie: "Alle", verdi: 3 },
    ])
    assert.deepEqual(perioder, ["2012", "2013"])
    assert.deepEqual(serier, { 0: [{ navn: "Alle", verdier: [1, 2] }], "03": [{ navn: "Alle", verdier: [null, 3] }] })
    assert.throws(() => tilSerier([]))
})
