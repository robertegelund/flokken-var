import { test, expect } from "@playwright/test"
import { brukTesttall } from "../test/fixtures/helsetall.js"

// Faste testtall i stedet for ekte tall fra FHI og SSB, så testene sjekker form, ikke verdier.
test.beforeEach(({ page }) => brukTesttall(page))

test("tallsiden viser alle indikatorene med tabell, kilde og hjelpetelefoner", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("link", { name: "Se tallene om psykisk helse." }).click()
    await expect(page).toHaveTitle("Tall om psykisk helse – Flokken vår")
    await expect(page.getByRole("link", { name: "116 123" })).toHaveAttribute("href", "tel:116123")
    await expect(page.getByRole("article")).toHaveCount(22)

    const depresjon = page.getByRole("article", { name: "Depressive symptomer blant ungdom" })
    await depresjon.getByRole("button", { name: "Depressive symptomer blant ungdom" }).click()
    await expect(depresjon.locator("figcaption")).toHaveText(/^Hele landet, prosent\. Alle: \d/)
    await depresjon.getByText("Vis alle tallene i en tabell").click()
    await expect(depresjon.getByRole("table")).toBeVisible()
    expect(await depresjon.getByRole("row").count()).toBeGreaterThan(5)
    await expect(depresjon.getByRole("link", { name: "NLOD 2.0" })).toBeVisible()
})

test("fylkesvelgeren bytter tall, og grafer uten tall for fylket vises ikke", async ({ page }) => {
    await page.goto("/tall")
    await page.getByLabel("Vis tall for").selectOption({ label: "Oslo" })
    const depresjon = page.getByRole("article", { name: "Depressive symptomer blant ungdom" })
    await depresjon.getByRole("button", { name: "Depressive symptomer blant ungdom" }).click()
    await expect(depresjon.locator("figcaption")).toHaveText(/^Oslo, prosent\./)
    await expect(page.getByRole("article", { name: "Pasienter i psykisk helsevern for voksne" })).toHaveCount(0)
    await expect(page.getByText(/grafer i denne aldersgruppen har ikke tall for Oslo/)).toBeVisible()
})

test("aldersgruppe viser bare indikatorene for den gruppen, pluss de som gjelder alle aldre", async ({ page }) => {
    await page.goto("/tall")
    await expect(page.getByRole("article")).toHaveCount(22)
    await page.getByLabel("Aldersgruppe").selectOption({ label: "Voksne" })
    await expect(page.getByRole("article")).toHaveCount(11)
    await expect(page.getByRole("article", { name: "Selvmord blant voksne etter alder" })).toBeVisible()
    await expect(page.getByRole("article", { name: "Tilfredshet med livet blant voksne" })).toBeVisible()
    await expect(page.getByRole("article", { name: "Selvmord", exact: true })).toBeVisible()
    await page.getByLabel("Aldersgruppe").selectOption({ label: "Barn og unge" })
    await expect(page.getByRole("article")).toHaveCount(12)
    await expect(page.getByRole("article", { name: "Depressive symptomer blant ungdom" })).toBeVisible()
})

test("grafene er lukket til de åpnes, og det som er åpnet forblir åpent når fylket endres", async ({ page }) => {
    await page.goto("/tall")
    await expect(page.getByRole("article")).toHaveCount(22)
    await expect(page.getByText("Velg en overskrift for å se grafen og tallene.")).toBeVisible()
    await expect(page.locator("figure")).toHaveCount(0)

    await page.getByLabel("Aldersgruppe").selectOption({ label: "Barn og unge" })
    await page.getByRole("button", { name: "Åpne alle" }).click()
    await expect(page.locator("figure")).toHaveCount(12)
    await page.getByRole("button", { name: "Lukk alle" }).click()
    await expect(page.locator("figure")).toHaveCount(0)

    const knapp = page.getByRole("button", { name: "Mobbing på skolen" })
    await expect(knapp).toHaveAttribute("aria-expanded", "false")
    await knapp.click()
    await expect(knapp).toHaveAttribute("aria-expanded", "true")
    const mobbing = page.getByRole("article", { name: "Mobbing på skolen" })
    await expect(mobbing.locator("figure")).toBeVisible()

    await page.getByLabel("Vis tall for").selectOption({ label: "Oslo" })
    await expect(page.locator("figure")).toHaveCount(1)
    await expect(mobbing.locator("figcaption")).toHaveText(/^Oslo, prosent\./)

    await knapp.click()
    await expect(page.locator("figure")).toHaveCount(0)
})

for (const [utfall, svar] of [["er ferdig", (rute) => rute.fallback()], ["feiler", (rute) => rute.abort()]]) {
    test(`hjelpetelefonene vises når hentingen av tallene ${utfall}, uten at innholdet flytter seg`, async ({ page }) => {
        let slipp
        const sluppet = new Promise((resolve) => { slipp = resolve })
        await page.route("**/api/helsedata", async (rute) => {
            await sluppet
            await svar(rute)
        })
        await page.goto("/tall")
        await expect(page.getByText("Henter tall …")).toBeVisible()
        const hjelp = page.getByRole("complementary", { name: "Trenger du noen å snakke med?" })
        await expect(hjelp).toHaveCount(0)

        slipp()
        await expect(hjelp).toBeVisible()
        const cls = await page.evaluate(() => new Promise((resolve) => {
            new PerformanceObserver((liste) => resolve(liste.getEntries().reduce((sum, { value }) => sum + value, 0)))
                .observe({ type: "layout-shift", buffered: true })
            setTimeout(() => resolve(0), 500)
        }))
        expect(cls).toBeLessThan(0.1)
    })
}
