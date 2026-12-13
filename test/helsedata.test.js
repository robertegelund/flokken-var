import { test } from "node:test"
import assert from "node:assert/strict"
import { hentHelsedata, formaterTall, formaterAkse, formaterDato, oppsummer, lagDiagram, lagXAkse, fylkesmerknad } from "../src/utils/helsedata.js"

test("formaterTall bruker norsk desimalkomma og tankestrek for manglende tall", () => {
    assert.equal(formaterTall(14.25), "14,3")
    assert.equal(formaterTall(0), "0")
    assert.equal(formaterTall(null), "–")
})

test("formaterAkse gir kort form for store tall", () => {
    assert.equal(formaterAkse(200000), "200k")
    assert.equal(formaterAkse(2.5), "2,5")
})

test("formaterDato gir norsk dato", () => {
    assert.equal(formaterDato("2026-12-13T10:00:00Z"), "13. desember 2026")
})

test("oppsummer gir første og siste tall for hver serie", () => {
    const perioder = ["2012", "2013", "2014"]
    assert.equal(
        oppsummer(perioder, [
            { navn: "Alle", verdier: [null, 10.5, 12] },
            { navn: "Jenter", verdier: [null, 8, null] },
            { navn: "Gutter", verdier: [null, null, null] },
        ]),
        "Alle: 10,5 i 2013 og 12 i 2014. Jenter: 8 i 2013. Gutter: ingen tall."
    )
})

test("lagDiagram gir runde skalatrinn fra 0 og bryter linjen der tall mangler", () => {
    const { ticks, linjer, xStreker } = lagDiagram(["a", "b", "c", "d"], [{ navn: "Alle", verdier: [10, null, 30, 37] }], 300, 200)
    assert.deepEqual(ticks.map(t => t.verdi), [0, 10, 20, 30, 40])
    assert.equal(ticks[0].y, 200)
    assert.equal(ticks[4].y, 0)
    assert.equal(linjer[0].d, "M0.0,150.0M200.0,50.0L300.0,15.0")
    assert.equal(linjer[0].punkter.length, 3)
    assert.deepEqual(xStreker, [0, 100, 200, 300])
})

test("lagXAkse viser så mange år som får plass, alltid med det siste", () => {
    const aar = Array.from({ length: 14 }, (_, i) => String(2012 + i))
    assert.deepEqual(lagXAkse(aar, 392, 80).etiketter.map(e => e.tekst), ["2013", "2017", "2021", "2025"])
    assert.deepEqual(lagXAkse(aar, 392, 50).etiketter.map(e => e.tekst), ["2013", "2015", "2017", "2019", "2021", "2023", "2025"])
    assert.equal(lagXAkse(aar, 392, 80).tittel, "År")
})

test("lagXAkse merker femårsperioder med siste år og forklarer det i aksetittelen", () => {
    const perioder = Array.from({ length: 32 }, (_, i) => `${1990 + i}–${1994 + i}`)
    const { etiketter, tittel } = lagXAkse(perioder, 392, 80)
    assert.deepEqual(etiketter.map(e => e.tekst), ["2001", "2009", "2017", "2025"])
    assert.equal(tittel, "Femårsperioder, merket med siste år: 2025 betyr 2021–2025.")
})

test("lagDiagram tåler én periode og bare nuller", () => {
    const { ticks, linjer } = lagDiagram(["2020"], [{ navn: "Alle", verdier: [0] }], 300, 200)
    assert.deepEqual(ticks.map(t => t.verdi), [0, 1, 2, 3, 4])
    assert.equal(linjer[0].d, "M150.0,200.0")
    assert.deepEqual(lagXAkse(["2020"], 300, 80).etiketter, [{ tekst: "2020", x: 150 }])
})

test("hentHelsedata gir data, eller null ved feil", async (t) => {
    t.mock.method(globalThis, "fetch", async () => Response.json({ hentet: "x" }))
    assert.deepEqual(await hentHelsedata(), { hentet: "x" })
    t.mock.method(globalThis, "fetch", async () => new Response("", { status: 502 }))
    assert.equal(await hentHelsedata(), null)
    t.mock.method(console, "error", () => {})
    t.mock.method(globalThis, "fetch", async () => { throw new Error("nett") })
    assert.equal(await hentHelsedata(), null)
})

test("fylkesmerknad sier fra bare når fylket mangler tall", () => {
    const indikator = { serier: { 0: [], "03": [] } }
    assert.equal(fylkesmerknad(indikator, { kode: "03", navn: "Oslo" }), "")
    assert.equal(fylkesmerknad(indikator, { kode: "55", navn: "Troms" }), "Ingen tall for Troms, viser hele landet")
})
