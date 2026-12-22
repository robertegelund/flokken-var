import { test, expect } from "vitest"
import { readFileSync } from "node:fs"
import { ruter, finnSide } from "../../src/sider.js"

test("hovedsider og undersider får hver sin sidetittel", () => {
    expect(finnSide("/").tittel).toBe("Historier og tall om psykisk helse")
    expect(finnSide("/historier").tittel).toBe("Historier om livet og psykisk helse")
    expect(finnSide("/historier/del-din-historie")).toMatchObject({ tittel: "Del din historie", side: { sti: "/historier" } })
    expect(finnSide("/tall").tittel).toBe("Tall om psykisk helse")
})

// Søkemotorer bruker dem til å skille sidene. Anførselstegn og < ville ødelagt HTML-en fra bygget.
test("alle sider har egen beskrivelse som er trygg i HTML", () => {
    const beskrivelser = [...ruter.values()].map(({ beskrivelse }) => beskrivelse)
    expect(new Set(beskrivelser).size).toBe(ruter.size)
    for (const beskrivelse of beskrivelser) expect(beskrivelse).toMatch(/^[^'"<>&]{50,160}$/)
})

test("ukjente sider og undersider gir 404-siden", () => {
    for (const sti of ["/finnes/ikke", "/historier/finnes-ikke"]) {
        expect(finnSide(sti)).toMatchObject({ tittel: "Side ikke funnet", side: undefined })
    }
})

// Ellers svarer Netlify 404 på en side som finnes.
test("alle stier i menyen svarer 200 i netlify.toml", () => {
    const toml = readFileSync("netlify.toml", "utf8")
    for (const sti of [...ruter.keys()].filter(sti => sti !== "/")) {
        expect(toml).toContain(`from = "${sti}"\n  to = "/build/${sti.slice(1).replaceAll("/", "-")}.html"\n  status = 200`)
    }
})

test("sidene der innholdet venter på API-et, forhåndslaster det", () => {
    expect([...ruter].filter(([, { api }]) => api).map(([sti, { api }]) => [sti, api])).toEqual([
        ["/historier", "/api/stories"],
        ["/fagfolk", "/api/flokkmedlemmer"],
    ])
})
