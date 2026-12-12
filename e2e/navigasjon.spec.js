import { test, expect } from "@playwright/test"

test("tilbake- og fremknappene i nettleseren følger klientruteren", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("link", { name: /Les andres og del dine egne historier/ }).click()
    await expect(page).toHaveURL(/\/historier$/)
    await page.getByRole("link", { name: "Fagfolk + Influencere" }).click()
    await expect(page).toHaveURL(/\/fagfolk$/)
    await expect(page).toHaveTitle("Fagfolk og influencere – Flokken vår.")

    await page.goBack()
    await expect(page).toHaveURL(/\/historier$/)
    await expect(page).toHaveTitle("Historiene – Flokken vår.")
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
    await page.goForward()
    await expect(page).toHaveURL(/\/historier$/)
})

test("filtrene i fagfolk bytter liste og markerer valgt filter", async ({ page }) => {
    await page.goto("/fagfolk")
    await page.getByRole("link", { name: "Influensere", exact: true }).click()
    await expect(page).toHaveURL(/\/fagfolk\/influensere$/)
    await expect(page.getByRole("link", { name: "Influensere", exact: true })).toHaveAttribute("aria-current", "page")
})

test("søk i adressen fylles inn i søkefeltet", async ({ page }) => {
    await page.goto("/fagfolk?sok=psykolog")
    await expect(page.getByRole("textbox", { name: "Søk blant fagfolk og influencere" })).toHaveValue("psykolog")
})

test("ukjent adresse viser 404-siden", async ({ page }) => {
    await page.goto("/finnes/ikke")
    await expect(page.getByRole("heading", { name: "Siden finnes ikke" })).toBeVisible()
    await expect(page).toHaveTitle("Side ikke funnet – Flokken vår.")
})

test("direkte lenke til en underside virker (SPA-omdirigering)", async ({ page }) => {
    const svar = await page.goto("/historier/del-din-historie")
    expect(svar.status()).toBe(200)
    await expect(page.getByRole("button", { name: "Del din historie" })).toBeVisible()
})
