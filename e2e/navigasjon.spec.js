import { test, expect } from "@playwright/test"

test("tilbake- og fremknappene i nettleseren følger klientruteren", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("link", { name: /Les andres og del dine egne historier/ }).click()
    await expect(page).toHaveURL(/\/historier$/)
    await page.getByRole("link", { name: "Fagfolk", exact: true }).click()
    await expect(page).toHaveURL(/\/fagfolk$/)
    await expect(page).toHaveTitle("Fagfolk – Flokken vår.")

    await page.goBack()
    await expect(page).toHaveURL(/\/historier$/)
    await expect(page).toHaveTitle("Historiene – Flokken vår.")
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
    await page.goForward()
    await expect(page).toHaveURL(/\/historier$/)
})

test("søk i adressen fylles inn i søkefeltet", async ({ page }) => {
    await page.goto("/fagfolk?sok=psykolog")
    await expect(page.getByRole("textbox", { name: "Søk blant fagfolk" })).toHaveValue("psykolog")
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

test("undersider ligger under hovedpunktet sitt i menyen", async ({ page }) => {
    await page.goto("/tall")
    const historiene = page.locator("summary", { hasText: "Historiene" })
    const delLenke = page.getByRole("link", { name: "Del din historie" })
    await expect(delLenke).toBeHidden()

    // Tastatur: åpne med Enter, lukk med Escape og få fokus tilbake.
    await historiene.focus()
    await page.keyboard.press("Enter")
    await expect(delLenke).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(delLenke).toBeHidden()
    await expect(historiene).toBeFocused()

    await historiene.click()
    await delLenke.click()
    await expect(page).toHaveURL(/\/historier\/del-din-historie$/)
    await expect(delLenke).toBeHidden()
    await historiene.click()
    await expect(delLenke).toHaveAttribute("aria-current", "page")
})
