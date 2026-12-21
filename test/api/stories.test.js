import { test } from "node:test"
import assert from "node:assert/strict"
import { kall } from "./kall.mjs"
import { finnes } from "@netlify/blobs"
import pictures from "../../netlify/functions/pictures.mts"
import stories from "../../netlify/functions/stories.mts"

const gyldig = { title: "Tittel", content: "Innhold", categories: ["Familie"] }
const opprett = async (data = gyldig) => {
    const svar = await kall(stories, "POST", "/api/stories", { body: data })
    assert.equal(svar.status, 201)
    return svar.json()
}

test("POST lager historie og gir slettenøkkel, men aldri createdBy", async () => {
    const historie = await opprett()
    assert.ok(historie.id)
    assert.match(historie.slettenokkel, /^[0-9a-f-]{36}$/)
    assert.equal("createdBy" in historie, false)
})

test("POST trimmer tekst og fjerner tomme kategorier", async () => {
    const historie = await opprett({ title: "  T  ", content: " I ", categories: [" A ", "", 3] })
    assert.equal(historie.title, "T")
    assert.deepEqual(historie.categories, ["A"])
})

for (const [navn, body] of [
    ["ugyldig JSON", "{ikke json"],
    ["JSON null", "null"],
    ["mangler tittel", { content: "I", categories: ["A"] }],
    ["tom tittel etter trimming", { title: "   ", content: "I", categories: ["A"] }],
    ["mangler kategorier", { title: "T", content: "I", categories: [] }],
    ["feil type på tittel", { title: 42, content: "I", categories: ["A"] }],
    ["kategorier er ikke en liste", { title: "T", content: "I", categories: "A" }],
    ["bilde fra en annen adresse", { ...gyldig, imageUrl: "https://example.com/sporing.jpg" }],
    ["bildesti utenfor /api/pictures", { ...gyldig, imageUrl: "/api/pictures/../stories" }],
]) {
    test(`POST gir 400 ved ${navn}`, async () => {
        const svar = await kall(stories, "POST", "/api/stories", { body, headers: { "content-type": "application/json" } })
        assert.equal(svar.status, 400)
    })
}

test("GET lister og henter uten createdBy", async () => {
    const { id } = await opprett()
    const liste = await (await kall(stories, "GET", "/api/stories")).json()
    assert.ok(liste.some(h => h.id === id))
    assert.ok(liste.every(h => !("createdBy" in h)))
    const en = await (await kall(stories, "GET", `/api/stories/${id}`, { params: { id: String(id) } })).json()
    assert.equal("createdBy" in en, false)
})

for (const id of ["abc", "1.5", "-1", "9999999999", "99999"]) {
    test(`GET /api/stories/${id} gir 404`, async () => {
        const svar = await kall(stories, "GET", `/api/stories/${id}`, { params: { id } })
        assert.equal(svar.status, 404)
    })
}

test("DELETE uten nøkkel gir 401, med feil nøkkel 403, og historien blir stående", async () => {
    const { id } = await opprett()
    const params = { id: String(id) }
    assert.equal((await kall(stories, "DELETE", `/api/stories/${id}`, { params })).status, 401)
    assert.equal((await kall(stories, "DELETE", `/api/stories/${id}`, { params, headers: { "x-slettenokkel": "feil" } })).status, 403)
    assert.equal((await kall(stories, "GET", `/api/stories/${id}`, { params })).status, 200)
})

test("DELETE uten id gir 400, og ukjent id gir 404", async () => {
    assert.equal((await kall(stories, "DELETE", "/api/stories", { headers: { "x-slettenokkel": "x" } })).status, 400)
    assert.equal((await kall(stories, "DELETE", "/api/stories/99999", { params: { id: "99999" }, headers: { "x-slettenokkel": "x" } })).status, 404)
})

test("DELETE med riktig nøkkel sletter historien og bildet", async () => {
    const bilde = await (await kall(pictures, "POST", "/api/pictures", { body: new Uint8Array([1, 2, 3]), headers: { "content-type": "image/png" } })).json()
    const { id, slettenokkel } = await opprett({ ...gyldig, imageUrl: bilde.url })
    assert.equal(finnes("pictures", bilde.key), true)
    const params = { id: String(id) }
    assert.equal((await kall(stories, "DELETE", `/api/stories/${id}`, { params, headers: { "x-slettenokkel": slettenokkel } })).status, 204)
    assert.equal((await kall(stories, "GET", `/api/stories/${id}`, { params })).status, 404)
    assert.equal(finnes("pictures", bilde.key), false)
})

test("ukjent metode gir 405", async () => {
    assert.equal((await kall(stories, "PUT", "/api/stories")).status, 405)
})
