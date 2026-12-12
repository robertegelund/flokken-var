import { test } from "node:test"
import assert from "node:assert/strict"
import { velgFlokk, sokIFlokk } from "../src/utils/flokk-handtering.js"

const medlemmer = [
    { fornavn: "Kari", etternavn: "Nordmann", tittel: "Psykolog", beskrivelse: "Skriver om angst", kategori: "fagfolk" },
    { fornavn: "Ola", etternavn: null, tittel: "Podkaster", beskrivelse: "Snakker om søvn", kategori: "influensere" },
]

test("velgFlokk gir alle for «alle» og filtrerer ellers på kategori", () => {
    assert.equal(velgFlokk(medlemmer, "alle").length, 2)
    assert.deepEqual(velgFlokk(medlemmer, "fagfolk").map(m => m.fornavn), ["Kari"])
    assert.deepEqual(velgFlokk(medlemmer, "ukjent"), [])
})

test("sokIFlokk søker i navn, tittel og beskrivelse uten å skille store og små bokstaver", () => {
    assert.deepEqual(sokIFlokk(medlemmer, "NORDMANN").map(m => m.fornavn), ["Kari"])
    assert.deepEqual(sokIFlokk(medlemmer, "søvn").map(m => m.fornavn), ["Ola"])
    assert.equal(sokIFlokk(medlemmer, "").length, 2)
})

test("sokIFlokk tåler manglende felt", () => {
    assert.deepEqual(sokIFlokk([{ fornavn: "Per" }], "per").length, 1)
})
