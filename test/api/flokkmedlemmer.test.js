import { test, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { kall } from "./kall.mjs"
import flokkmedlemmer from "../../netlify/functions/flokkmedlemmer.mts"
import { db } from "./fakes/db.mjs"
import { flokkmedlemmer as tabell } from "../../db/schema.js"

const NOKKEL = "test-admin-nokkel"
const medlem = { fornavn: "Kari", tittel: "Psykolog", beskrivelse: "B" }
const opprett = (body, headers = { "x-admin-nokkel": NOKKEL }) =>
    kall(flokkmedlemmer, "POST", "/api/flokkmedlemmer", { body, headers })

beforeEach(() => { process.env.FLOKK_ADMIN_NOKKEL = NOKKEL })

test("POST med admin-nøkkel lager medlem", async () => {
    const svar = await opprett(medlem)
    assert.equal(svar.status, 201)
    const opprettet = await svar.json()
    assert.equal(opprettet.fornavn, "Kari")
    assert.equal(opprettet.kategori, "fagfolk")
})

test("POST lagrer alltid som fagfolk, også om en annen kategori sendes", async () => {
    assert.equal((await (await opprett({ ...medlem, kategori: "influensere" })).json()).kategori, "fagfolk")
})

test("sikkerhet: POST uten admin-nøkkel gir 401", async () => {
    assert.equal((await opprett(medlem, {})).status, 401)
})

test("sikkerhet: POST med feil admin-nøkkel gir 403", async () => {
    assert.equal((await opprett(medlem, { "x-admin-nokkel": "feil" })).status, 403)
    assert.equal((await opprett(medlem, { "x-admin-nokkel": NOKKEL + "x" })).status, 403)
})

test("sikkerhet: uten FLOKK_ADMIN_NOKKEL er skriving stengt for alle", async () => {
    delete process.env.FLOKK_ADMIN_NOKKEL
    assert.equal((await opprett(medlem, { "x-admin-nokkel": "" })).status, 401)
    assert.equal((await opprett(medlem, { "x-admin-nokkel": "hva som helst" })).status, 403)
})

for (const [navn, body] of [
    ["ugyldig JSON", "{"],
    ["mangler tittel", { ...medlem, tittel: undefined }],
]) {
    test(`POST gir 400 ved ${navn}`, async () => {
        assert.equal((await opprett(body)).status, 400)
    })
}

test("GET viser bare fagfolk, også om databasen har gamle influenserrader", async () => {
    await opprett(medlem)
    const [influenser] = await db.insert(tabell).values({ ...medlem, fornavn: "Inga", kategori: "influensere" }).returning()
    const alle = await (await kall(flokkmedlemmer, "GET", "/api/flokkmedlemmer")).json()
    assert.ok(alle.length > 0)
    assert.ok(alle.every(m => m.kategori === "fagfolk"))
    const id = String(alle[0].id)
    assert.equal((await kall(flokkmedlemmer, "GET", `/api/flokkmedlemmer/${id}`, { params: { id } })).status, 200)
    const influenserId = String(influenser.id)
    assert.equal((await kall(flokkmedlemmer, "GET", `/api/flokkmedlemmer/${influenserId}`, { params: { id: influenserId } })).status, 404)
})

for (const id of ["abc", "99999"]) {
    test(`GET /api/flokkmedlemmer/${id} gir 404`, async () => {
        assert.equal((await kall(flokkmedlemmer, "GET", `/api/flokkmedlemmer/${id}`, { params: { id } })).status, 404)
    })
}

test("ukjent metode gir 405", async () => {
    assert.equal((await kall(flokkmedlemmer, "DELETE", "/api/flokkmedlemmer/1", { params: { id: "1" } })).status, 405)
})
