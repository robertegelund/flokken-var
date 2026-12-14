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
    await expect(page.getByRole("textbox", { name: "Søk i fagfolk" })).toHaveValue("psykolog")
})

for (const sti of ["/finnes/ikke", "/historier/finnes-ikke"]) {
    test(`ukjent adresse viser 404-siden og svarer 404 (${sti})`, async ({ page }) => {
        const svar = await page.goto(sti)
        expect(svar.status()).toBe(404)
        await expect(page.getByRole("heading", { name: "Siden finnes ikke" })).toBeVisible()
        await expect(page).toHaveTitle("Side ikke funnet – Flokken vår.")
    })
}

test("direkte lenke til en underside virker (SPA-omdirigering)", async ({ page }) => {
    const svar = await page.goto("/historier/del-din-historie")
    expect(svar.status()).toBe(200)
    await expect(page.getByRole("button", { name: "Del din historie" })).toBeVisible()
    await expect(page).toHaveTitle("Del din historie – Flokken vår.")
})

test("undersider ligger under hovedpunktet sitt i menyen", async ({ page }) => {
    await page.goto("/tall")
    const historiene = page.getByRole("link", { name: "Historiene" })
    const delLenke = page.getByRole("link", { name: "Del din historie" })
    const undermeny = page.locator(".undermeny > ul")
    await expect(undermeny).toHaveCSS("opacity", "0")

    // Mus: vises ved hover og kan klikkes.
    await historiene.hover()
    await expect(undermeny).toHaveCSS("opacity", "1")

    // Tastatur: Tab går inn i undermenyen, Escape skjuler den og fokus går til hovedpunktet.
    await page.mouse.move(0, 0)
    await historiene.focus()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("link", { name: "Flokkhistorier" })).toBeFocused()
    await expect(undermeny).toHaveCSS("opacity", "1")
    await page.keyboard.press("Escape")
    await expect(historiene).toBeFocused()
    await expect(undermeny).toHaveCSS("opacity", "0")

    await historiene.hover()
    await page.mouse.move(0, 0)
    await historiene.hover()
    await delLenke.click()
    await expect(page).toHaveURL(/\/historier\/del-din-historie$/)
    await expect(historiene).toHaveAttribute("aria-current", "true")
})

// 1.4.13: undermenyen som vises ved hover, skal kunne nås med pekeren uten å forsvinne.
test("pekeren kan flyttes gradvis fra «Historiene» ned i undermenyen og klikke der", async ({ page }) => {
    await page.goto("/tall")
    await page.getByRole("link", { name: "Historiene" }).hover()
    const flokk = page.getByRole("link", { name: "Flokkhistorier" })
    await expect(page.locator(".undermeny > ul")).toHaveCSS("opacity", "1")
    const boks = await flokk.boundingBox()
    await page.mouse.move(boks.x + boks.width / 2, boks.y + boks.height / 2, { steps: 15 })
    await expect(page.locator(".undermeny > ul")).toHaveCSS("opacity", "1")
    await page.mouse.down()
    await page.mouse.up()
    await expect(page).toHaveURL(/\/historier$/)
})

test("hamburgermenyen på mobil åpnes og lukkes, og undersidene vises fast under hovedpunktet", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.goto("/tall")
    const knapp = page.getByRole("button", { name: "Meny" })
    const historiene = page.getByRole("link", { name: "Historiene" })
    await expect(knapp).toHaveAttribute("aria-expanded", "false")
    await expect(historiene).toBeHidden()

    await knapp.click()
    await expect(knapp).toHaveAttribute("aria-expanded", "true")
    await expect(page.locator(".undermeny > ul")).toHaveCSS("opacity", "1")
    expect((await historiene.boundingBox()).height).toBeGreaterThanOrEqual(44)

    // Escape lukker og gir fokus tilbake til knappen.
    await historiene.focus()
    await page.keyboard.press("Escape")
    await expect(knapp).toHaveAttribute("aria-expanded", "false")
    await expect(knapp).toBeFocused()

    // Sidebytte lukker menyen.
    await knapp.click()
    await page.getByRole("link", { name: "Fagfolk" }).click()
    await expect(page).toHaveURL(/\/fagfolk$/)
    await expect(knapp).toHaveAttribute("aria-expanded", "false")
})
