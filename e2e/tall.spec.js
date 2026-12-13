import { test, expect } from "@playwright/test"

// Bruker ekte tall fra FHI og SSB via /api/helsedata, så testene sjekker form, ikke verdier.
test("tallsiden viser alle indikatorene med tabell, kilde og hjelpetelefoner", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("link", { name: "Se tall om psykisk helse i Norge." }).click()
    await expect(page).toHaveTitle("Tall om psykisk helse – Flokken vår.")
    await expect(page.getByRole("link", { name: "116 123" })).toHaveAttribute("href", "tel:116123")
    await expect(page.getByRole("article")).toHaveCount(6, { timeout: 30_000 })

    const depresjon = page.getByRole("article", { name: "Depressive symptomer blant ungdom" })
    await expect(depresjon.locator("figcaption")).toHaveText(/^Hele landet, prosent\. Alle: \d/)
    await depresjon.getByText("Vis alle tallene i en tabell").click()
    await expect(depresjon.getByRole("table")).toBeVisible()
    expect(await depresjon.getByRole("row").count()).toBeGreaterThan(5)
    await expect(depresjon.getByRole("link", { name: "NLOD 2.0" })).toBeVisible()
})

test("fylkesvelgeren bytter tall der kilden har fylker, og sier fra der den ikke har det", async ({ page }) => {
    await page.goto("/tall")
    await page.getByLabel("Vis tall for").selectOption({ label: "Oslo" })
    const depresjon = page.getByRole("article", { name: "Depressive symptomer blant ungdom" })
    await expect(depresjon.locator("figcaption")).toHaveText(/^Oslo, prosent\./)
    const helsevern = page.getByRole("article", { name: "Pasienter i psykisk helsevern" })
    await expect(helsevern.getByText("Tallene finnes ikke for Oslo. Viser hele landet.")).toBeVisible()
    await expect(helsevern.locator("figcaption")).toHaveText(/^Hele landet, pasienter\./)
})
