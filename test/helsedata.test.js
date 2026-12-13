import { test } from "node:test"
import assert from "node:assert/strict"
import { hentHelsedata, formaterTall, formaterAkse, formaterDato, oppsummer, lagDiagram } from "../src/utils/helsedata.js"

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
    const { ticks, linjer, xEtiketter } = lagDiagram(["a", "b", "c", "d"], [{ navn: "Alle", verdier: [10, null, 30, 37] }], 300, 200)
    assert.deepEqual(ticks.map(t => t.verdi), [0, 10, 20, 30, 40])
    assert.equal(ticks[0].y, 200)
    assert.equal(ticks[4].y, 0)
    assert.equal(linjer[0].d, "M0.0,150.0M200.0,50.0L300.0,15.0")
    assert.equal(linjer[0].punkter.length, 3)
    assert.deepEqual(xEtiketter.map(e => e.tekst), ["a", "c", "d"])
})

test("lagDiagram tåler én periode og bare nuller", () => {
    const { ticks, linjer, xEtiketter } = lagDiagram(["2020"], [{ navn: "Alle", verdier: [0] }], 300, 200)
    assert.deepEqual(ticks.map(t => t.verdi), [0, 1, 2, 3, 4])
    assert.equal(linjer[0].d, "M150.0,200.0")
    assert.deepEqual(xEtiketter.map(e => e.tekst), ["2020"])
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
