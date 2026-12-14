import { test, expect } from "vitest"
import { readFileSync } from "node:fs"
import { sider, finnSide } from "../../src/sider.js"

const alleStier = sider.flatMap(side => [side.sti, ...(side.undersider ?? []).map(u => u.sti)])

test("hovedsider og undersider får hver sin sidetittel", () => {
    expect(finnSide("/").tittel).toBe("Forsiden")
    expect(finnSide("/historier").tittel).toBe("Historiene")
    expect(finnSide("/historier/del-din-historie")).toMatchObject({ tittel: "Del din historie", side: { sti: "/historier" } })
    expect(finnSide("/tall").tittel).toBe("Tall om psykisk helse")
})

test("ukjente sider og undersider gir 404-siden", () => {
    for (const sti of ["/finnes/ikke", "/historier/finnes-ikke"]) {
        expect(finnSide(sti)).toMatchObject({ tittel: "Side ikke funnet", side: undefined })
    }
})

// Ellers svarer Netlify 404 på en side som finnes.
test("alle stier i menyen svarer 200 i netlify.toml", () => {
    const toml = readFileSync("netlify.toml", "utf8")
    for (const sti of alleStier.filter(sti => sti !== "/")) {
        expect(toml).toContain(`from = "${sti}"\n  to = "/index.html"\n  status = 200`)
    }
})
