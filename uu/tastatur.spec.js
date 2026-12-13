import { test, expect } from "@playwright/test"
import { leggInnTestdata, harSynligFokus } from "./hjelpere.js"

test.beforeAll(async ({ request }) => leggInnTestdata(request))

// 2.4.1 Hoppe over blokker.
test("første tab gir synlig hopp-lenke som flytter fokus til hovedinnholdet", async ({ page }) => {
    await page.goto("/historier")
    await page.keyboard.press("Tab")
    const hopp = page.getByRole("link", { name: "Hopp til hovedinnhold" })
    await expect(hopp).toBeFocused()
    await expect(hopp).toBeInViewport()
    await page.keyboard.press("Enter")
    await expect(page.locator("#hovedinnhold")).toBeFocused()
})

// 2.1.1 Tastatur, 2.4.3 Fokusrekkefølge, 2.4.2 Sidetitler.
test("hovedmenyen kan brukes med tastatur, og fokus og tittel følger sidebyttet", async ({ page }) => {
    await page.goto("/fagfolk")
    const historiene = page.locator("summary", { hasText: "Historiene" })
    for (let i = 0; i < 10 && !(await historiene.evaluate(el => el === document.activeElement)); i++) {
        await page.keyboard.press("Tab")
    }
    await expect(historiene).toBeFocused()
    await page.keyboard.press("Enter")
    await page.keyboard.press("Tab")
    await expect(page.getByRole("link", { name: "Flokkhistorier" })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/\/historier$/)
    await expect(page.locator("#hovedinnhold")).toBeFocused()
    await expect(page).toHaveTitle("Historiene – Flokken vår.")
})

// 2.1.1 Tastatur, 2.4.7 Synlig fokus, 3.2.1 Ved fokus: alt på skjemasiden nås med Tab uten at siden bytter.
test("alle interaktive elementer nås med Tab, har synlig fokus og fanger ikke fokus", async ({ page }) => {
    await page.goto("/historier/del-din-historie")
    const interaktive = await page.locator("a[href], button:not([disabled]), input, textarea, select, summary").filter({ visible: true }).count()
    const besokt = new Set()
    for (let i = 0; i < interaktive + 5; i++) {
        await page.keyboard.press("Tab")
        const fokusert = page.locator(":focus")
        if (await fokusert.count() === 0) continue
        const id = await fokusert.evaluate(el => el.outerHTML.slice(0, 120))
        expect(await harSynligFokus(fokusert), `Mangler synlig fokus: ${id}`).toBe(true)
        besokt.add(id)
    }
    expect(besokt.size).toBeGreaterThanOrEqual(interaktive)
    await expect(page).toHaveURL(/\/historier\/del-din-historie$/)
})

// 3.2.1 Ved fokus: å tabbe forbi søkefeltet skal ikke bytte side.
for (const sti of ["/historier/del-din-historie", "/fagfolk"]) {
    test(`søkefeltet bytter ikke side ved fokus (${sti})`, async ({ page }) => {
        await page.goto(sti)
        await page.getByRole("textbox", { name: /Søk/ }).focus()
        await expect(page).toHaveURL(new RegExp(sti + "$"))
    })
}

// 2.1.1 Tastatur, 3.3.2 Ledetekster: skjemaet kan fylles ut og sendes bare med tastatur.
test("Del din historie kan sendes inn bare med tastatur", async ({ page }) => {
    await page.goto("/historier/del-din-historie")
    await page.getByLabel(/Hva heter historien din/).focus()
    await page.keyboard.type("Tastaturhistorie")
    await page.keyboard.press("Tab")
    await expect(page.getByLabel(/fortelle din historie/)).toBeFocused()
    await page.keyboard.type("Skrevet uten mus.")
    // «Familie» er forhåndsvalgt; gå videre til «Vennskap» og velg den med mellomrom.
    await page.keyboard.press("Tab")
    await page.keyboard.press("Tab")
    await expect(page.getByRole("checkbox", { name: "Vennskap" })).toBeFocused()
    await page.keyboard.press("Space")
    await expect(page.getByRole("checkbox", { name: "Vennskap" })).toBeChecked()
    await page.getByRole("button", { name: "Del din historie" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.getByText("Historien din er delt")).toBeVisible()
})
