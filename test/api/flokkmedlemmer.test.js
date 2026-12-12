import { test, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { kall } from "./kall.mjs"
import flokkmedlemmer from "../../netlify/functions/flokkmedlemmer.mts"

const NOKKEL = "test-admin-nokkel"
const medlem = { fornavn: "Kari", tittel: "Psykolog", beskrivelse: "B", kategori: "fagfolk" }
const opprett = (body, headers = { "x-admin-nokkel": NOKKEL }) =>
    kall(flokkmedlemmer, "POST", "/api/flokkmedlemmer", { body, headers })

beforeEach(() => { process.env.FLOKK_ADMIN_NOKKEL = NOKKEL })

test("POST med admin-nøkkel lager medlem", async () => {
    const svar = await opprett(medlem)
    assert.equal(svar.status, 201)
    assert.equal((await svar.json()).fornavn, "Kari")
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
    ["ugyldig kategori", { ...medlem, kategori: "andre" }],
]) {
    test(`POST gir 400 ved ${navn}`, async () => {
        assert.equal((await opprett(body)).status, 400)
    })
}

test("GET filtrerer på kategori og henter ett medlem", async () => {
    await opprett({ ...medlem, fornavn: "Inga", kategori: "influensere" })
    const alle = await (await kall(flokkmedlemmer, "GET", "/api/flokkmedlemmer")).json()
    const influensere = await (await kall(flokkmedlemmer, "GET", "/api/flokkmedlemmer?kategori=influensere")).json()
    assert.ok(alle.length > influensere.length)
    assert.ok(influensere.every(m => m.kategori === "influensere"))
    const id = String(alle[0].id)
    assert.equal((await kall(flokkmedlemmer, "GET", `/api/flokkmedlemmer/${id}`, { params: { id } })).status, 200)
})

for (const id of ["abc", "99999"]) {
    test(`GET /api/flokkmedlemmer/${id} gir 404`, async () => {
        assert.equal((await kall(flokkmedlemmer, "GET", `/api/flokkmedlemmer/${id}`, { params: { id } })).status, 404)
    })
}

test("ukjent metode gir 405", async () => {
    assert.equal((await kall(flokkmedlemmer, "DELETE", "/api/flokkmedlemmer/1", { params: { id: "1" } })).status, 405)
})
