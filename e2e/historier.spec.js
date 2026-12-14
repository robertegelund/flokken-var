import { test, expect } from "@playwright/test"

test("hovedflyt: del historie med bilde, finn den, søk etter den og slett den", async ({ page, browser }) => {
    const tittel = `E2E-historie ${Date.now()}`
    await page.goto("/historier/del-din-historie")
    await page.getByLabel(/Hva heter historien din/).fill(tittel)
    await page.getByLabel(/fortelle din historie/).fill("En historie fra ende-til-ende-testen.")
    await page.getByRole("checkbox", { name: "Vennskap" }).check()
    await page.getByLabel(/Legg til et historiebilde/).setInputFiles("public/images/per.jpg")
    await page.getByLabel(/Beskriv bildet/).fill("Testbilde av Per")
    await page.getByRole("button", { name: "Del din historie" }).click()
    await expect(page.getByText("Historien din er delt")).toBeVisible()

    // Fokus holder undermenyen åpen (focus-within) mens musen flyttes til undersiden.
    // Hover alene var ustabilt i CI. Hover testes for seg i navigasjon.spec.js.
    await page.getByRole("link", { name: "Historiene" }).focus()
    await page.getByRole("link", { name: "Flokkhistorier" }).click()
    await expect(page).toHaveURL(/\/historier$/)
    const kort = page.locator("article").filter({ hasText: tittel })
    await expect(kort).toBeVisible()
    await expect(kort.getByRole("img", { name: "Testbilde av Per" })).toBeVisible()

    // Søket filtrerer listen og lagres i adressen.
    await page.getByRole("textbox", { name: "Søk i historier" }).fill(tittel)
    await expect(page).toHaveURL(/sok=/)
    await expect(page.locator("article:visible")).toHaveCount(1)

    // En annen nettleser har ikke slettenøkkelen og får ingen sletteknapp.
    const annen = await browser.newPage()
    await annen.goto(`/historier?sok=${encodeURIComponent(tittel)}`)
    await expect(annen.locator("article").filter({ hasText: tittel })).toBeVisible()
    await expect(annen.getByRole("button", { name: `Slett historien ${tittel}` })).toHaveCount(0)
    await annen.close()

    await kort.getByRole("button", { name: `Slett historien ${tittel}` }).click()
    await expect(page.locator("article").filter({ hasText: tittel })).toHaveCount(0)
})

test("en historie åpnes i en modal som lukkes med Escape og knapp", async ({ page, request }) => {
    const tittel = `Åpne-lukke ${Date.now()}`
    await request.post("/api/stories", { data: { title: tittel, content: "Full tekst som vises når historien åpnes.", categories: ["Annet"] } })
    await page.goto(`/historier?sok=${encodeURIComponent(tittel)}`)
    const apne = page.getByRole("button", { name: new RegExp(tittel) }).first()
    const modal = page.getByRole("dialog", { name: tittel })
    await apne.click()
    await expect(modal).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(modal).toHaveCount(0)
    await expect(apne).toBeFocused()
    await apne.click()
    await modal.getByRole("button", { name: "Lukk" }).click()
    await expect(modal).toHaveCount(0)
})
