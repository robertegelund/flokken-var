import { test, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { lagreHistorie, slettHistorie } from "../src/utils/historie-handtering.js"
import { harSlettenokkel } from "../src/utils/klient.js"

// Enkel erstatning for nettleserens localStorage og fetch.
let lager
let kall
beforeEach(() => {
    lager = new Map()
    globalThis.localStorage = {
        getItem: k => (lager.has(k) ? lager.get(k) : null),
        setItem: (k, v) => lager.set(k, String(v)),
    }
    kall = []
})
const svar = (status, body) => async (url, init) => {
    kall.push({ url, init })
    return new Response(body === undefined ? null : JSON.stringify(body), { status })
}

test("lagreHistorie sender riktig body og lagrer slettenøkkelen lokalt", async () => {
    globalThis.fetch = svar(201, { id: 7, slettenokkel: "hemmelig" })
    assert.equal(await lagreHistorie("Tittel", "Innhold", ["angst"]), true)
    assert.equal(kall[0].url, "/api/stories")
    assert.deepEqual(JSON.parse(kall[0].init.body), { title: "Tittel", content: "Innhold", categories: ["angst"] })
    assert.equal(harSlettenokkel(7), true)
})

test("lagreHistorie gir false og lagrer ingen nøkkel når serveren avviser", async () => {
    globalThis.fetch = svar(400)
    assert.equal(await lagreHistorie("", "", []), false)
    assert.equal(lager.size, 0)
})

test("slettHistorie kaller ikke API-et uten lokal slettenøkkel", async () => {
    globalThis.fetch = svar(200)
    assert.equal(await slettHistorie(7), false)
    assert.equal(kall.length, 0)
})

test("slettHistorie sender slettenøkkelen i headeren", async () => {
    lager.set("flokken-slettenokkel-7", "hemmelig")
    globalThis.fetch = svar(204)
    assert.equal(await slettHistorie(7), true)
    assert.equal(kall[0].init.method, "DELETE")
    assert.equal(kall[0].init.headers["x-slettenokkel"], "hemmelig")
})

test("utilgjengelig localStorage gir ingen krasj", async () => {
    globalThis.localStorage = { getItem() { throw new Error("blokkert") }, setItem() { throw new Error("blokkert") } }
    globalThis.fetch = svar(201, { id: 8, slettenokkel: "x" })
    assert.equal(await lagreHistorie("T", "I", ["k"]), true)
    assert.equal(harSlettenokkel(8), false)
})
