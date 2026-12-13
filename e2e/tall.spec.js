import { test, expect } from "@playwright/test"

// Bruker ekte tall fra FHI og SSB via /api/helsedata, så testene sjekker form, ikke verdier.
test("tallsiden viser alle indikatorene med tabell, kilde og hjelpetelefoner", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("link", { name: "Se tall om psykisk helse i Norge." }).click()
    await expect(page).toHaveTitle("Tall om psykisk helse – Flokken vår.")
    await expect(page.getByRole("link", { name: "116 123" })).toHaveAttribute("href", "tel:116123")
    await expect(page.getByRole("article")).toHaveCount(22, { timeout: 30_000 })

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
    const helsevern = page.getByRole("article", { name: "Pasienter i psykisk helsevern for voksne" })
    await expect(helsevern.getByRole("button")).toHaveAccessibleName("Pasienter i psykisk helsevern for voksne Ingen tall for Oslo, viser hele landet")
    // Grafer uten tall for fylket står ikke i listen, men vises under med merknad.
    await expect(page.getByRole("checkbox", { name: /^Pasienter i psykisk helsevern for voksne/ })).toHaveCount(0)
    await expect(page.getByRole("checkbox", { name: /^Depressive symptomer blant ungdom/ })).toHaveCount(1)
    await expect(depresjon.getByText(/Ingen tall for/)).toHaveCount(0)
    await expect(helsevern.locator("figcaption")).toHaveText(/^Hele landet, pasienter\./)
})

test("aldersgruppe viser bare indikatorene for den gruppen, pluss de som gjelder alle aldre", async ({ page }) => {
    await page.goto("/tall")
    await expect(page.getByRole("article")).toHaveCount(22, { timeout: 30_000 })
    await page.getByLabel("Aldersgruppe").selectOption({ label: "Voksne" })
    await expect(page.getByRole("article")).toHaveCount(11)
    await expect(page.getByRole("article", { name: "Selvmord blant voksne etter alder" })).toBeVisible()
    await expect(page.getByRole("article", { name: "Tilfredshet med livet blant voksne" })).toBeVisible()
    await expect(page.getByRole("article", { name: "Selvmord", exact: true })).toBeVisible()
    await page.getByLabel("Aldersgruppe").selectOption({ label: "Barn og unge" })
    await expect(page.getByRole("article")).toHaveCount(12)
    await expect(page.getByRole("article", { name: "Depressive symptomer blant ungdom" })).toBeVisible()
})

test("listen over statistikk viser grafene i valgt aldersgruppe, og valget bevares når fylket endres", async ({ page }) => {
    await page.goto("/tall")
    await expect(page.getByRole("article")).toHaveCount(22, { timeout: 30_000 })
    await page.getByLabel("Aldersgruppe").selectOption({ label: "Barn og unge" })
    const utvalg = page.getByRole("group", { name: /^Velg statistikk/ })
    await expect(utvalg.getByRole("checkbox")).toHaveCount(12)
    await expect(utvalg).toHaveAccessibleName("Velg statistikk (12 av 12 vises)")

    await utvalg.getByRole("button", { name: "Skjul alle" }).click()
    await expect(page.locator("figure")).toHaveCount(0)
    await utvalg.getByRole("checkbox", { name: "Mobbing på skolen" }).check()
    await expect(utvalg).toHaveAccessibleName("Velg statistikk (1 av 12 vises)")
    const mobbing = page.getByRole("article", { name: "Mobbing på skolen" })
    await expect(mobbing.locator("figure")).toBeVisible()
    await expect(page.getByRole("button", { name: "Mobbing på skolen" })).toHaveAttribute("aria-expanded", "true")

    await page.getByLabel("Vis tall for").selectOption({ label: "Oslo" })
    await expect(page.locator("figure")).toHaveCount(1)
    await expect(mobbing.locator("figcaption")).toHaveText(/^Oslo, prosent\./)

    // Overskriften legger grafen sammen igjen, og listen følger med.
    await page.getByRole("button", { name: "Mobbing på skolen" }).click()
    await expect(page.locator("figure")).toHaveCount(0)
    await expect(utvalg.getByRole("checkbox", { name: "Mobbing på skolen" })).not.toBeChecked()
})
