import { test, expect } from "@playwright/test"
import { sjekkAxe, leggInnTestdata } from "./hjelpere.js"
import { brukTesttall } from "../test/fixtures/helsetall.js"

const sider = [
    { sti: "/", navn: "Forsiden" },
    { sti: "/historier", navn: "Historiene", venterPa: "UU-testhistorie" },
    { sti: "/historier/del-din-historie", navn: "Del din historie" },
    { sti: "/fagfolk", navn: "Fagfolkene", venterPa: "Testa" },
    // Grafene er lukket som standard, så alle åpnes før sjekken.
    { sti: "/tall", navn: "Tall om psykisk helse", venterPa: "Depressive symptomer blant ungdom", knapp: "Åpne alle" },
    { sti: "/finnes-ikke", navn: "Side ikke funnet" },
]

test.beforeAll(async ({ request }) => leggInnTestdata(request))
test.beforeEach(({ page }) => brukTesttall(page))

for (const { sti, navn, venterPa, knapp } of sider) {
    test(`axe: ${navn} (${sti}) har ingen WCAG 2.1 AA-brudd`, async ({ page }) => {
        await page.goto(sti)
        if (venterPa) await expect(page.getByText(venterPa).first()).toBeVisible({ timeout: 30_000 })
        if (knapp) await page.getByRole("button", { name: knapp }).click()
        await expect(page).toHaveTitle(/Flokken vår/)
        await sjekkAxe(page)
    })

    // 1.4.10 Reflow: innholdet skal kunne leses i 320 CSS-piksler uten vannrett rulling.
    test(`reflow: ${navn} (${sti}) får ikke vannrett rulling i 320 px`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 640 })
        await page.goto(sti)
        if (venterPa) await expect(page.getByText(venterPa).first()).toBeVisible({ timeout: 30_000 })
        if (knapp) await page.getByRole("button", { name: knapp }).click()
        const forBred = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
        expect(forBred).toBe(false)
    })
}

// 3.1.1 Språk på siden.
test("siden har norsk språkkode", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("html")).toHaveAttribute("lang", /^(no|nb|nn)/)
})
