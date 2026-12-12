import { test } from "node:test"
import assert from "node:assert/strict"
import { kall } from "./kall.mjs"
import { finnes } from "@netlify/blobs"
import pictures from "../../netlify/functions/pictures.mts"

const lastOpp = (body, type) => kall(pictures, "POST", "/api/pictures", { body, headers: { "content-type": type } })

for (const type of ["image/jpeg", "image/png", "image/webp"]) {
    test(`POST godtar ${type} og bildet kan hentes med riktig type`, async () => {
        const svar = await lastOpp(new Uint8Array([1, 2, 3]), type)
        assert.equal(svar.status, 201)
        const { key, url } = await svar.json()
        assert.equal(url, `/api/pictures/${key}`)
        const hentet = await kall(pictures, "GET", url, { params: { key } })
        assert.equal(hentet.status, 200)
        assert.equal(hentet.headers.get("content-type"), type)
    })
}

for (const type of ["image/gif", "image/svg+xml", "text/html", ""]) {
    test(`POST avviser filtypen «${type}» med 400`, async () => {
        assert.equal((await lastOpp(new Uint8Array([1]), type)).status, 400)
    })
}

test("POST avviser bilder over 5 MB med 413, men godtar akkurat 5 MB", async () => {
    assert.equal((await lastOpp(new Uint8Array(5 * 1024 * 1024 + 1), "image/png")).status, 413)
    assert.equal((await lastOpp(new Uint8Array(5 * 1024 * 1024), "image/png")).status, 201)
})

test("GET av ukjent bilde gir 404", async () => {
    assert.equal((await kall(pictures, "GET", "/api/pictures/finnes-ikke", { params: { key: "finnes-ikke" } })).status, 404)
})

test("sikkerhet: listen over alle bildenøkler er ikke tilgjengelig", async () => {
    await lastOpp(new Uint8Array([1]), "image/png")
    assert.equal((await kall(pictures, "GET", "/api/pictures")).status, 404)
})

test("sikkerhet: bilder kan ikke slettes direkte gjennom API-et", async () => {
    const { key } = await (await lastOpp(new Uint8Array([1]), "image/png")).json()
    assert.equal((await kall(pictures, "DELETE", `/api/pictures/${key}`, { params: { key } })).status, 405)
    assert.equal(finnes("pictures", key), true)
})
