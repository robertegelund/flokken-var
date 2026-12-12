import { expect } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

// Kriteriene i WCAG 2.0 og 2.1, nivå A og AA, som forskriften om universell utforming av IKT krever.
export const WCAG_21_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]

export const sjekkAxe = async (page) => {
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_21_AA).analyze()
    const oppsummering = violations.map(v =>
        `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map(n => n.target.join(" ")).join("\n  ")}`)
    expect(oppsummering, "Brudd på WCAG 2.1 AA funnet av axe").toEqual([])
}

// Sørger for at sidene har innhold, slik at kort og lister også blir sjekket.
export const leggInnTestdata = async (request) => {
    const historier = await (await request.get("/api/stories")).json()
    if (!historier.some(h => h.title === "UU-testhistorie")) {
        const svar = await request.post("/api/stories", {
            data: { title: "UU-testhistorie", content: "En historie som brukes i UU-testene.", categories: ["Angst"] },
        })
        expect(svar.ok()).toBe(true)
    }
    const medlemmer = await (await request.get("/api/flokkmedlemmer")).json()
    if (!medlemmer.some(m => m.fornavn === "Testa")) {
        const svar = await request.post("/api/flokkmedlemmer", {
            headers: { "x-admin-nokkel": process.env.FLOKK_ADMIN_NOKKEL ?? "lokal-utvikling" },
            data: { fornavn: "Testa", etternavn: "Testesen", tittel: "Psykolog", beskrivelse: "Brukes i UU-testene.", kategori: "fagfolk" },
        })
        expect(svar.ok()).toBe(true)
    }
}

// Synlig fokus (2.4.7): det fokuserte elementet må ha en omriss- eller skyggemarkering.
export const harSynligFokus = (locator) =>
    locator.evaluate(el => {
        const s = getComputedStyle(el)
        return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none"
    })
