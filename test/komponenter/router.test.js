import { test, expect, beforeEach, vi } from "vitest"
import { get } from "svelte/store"
import { rute, naviger, settSokIUrl, lenkeKlikk } from "../../src/utils/router.js"

beforeEach(() => {
    window.scrollTo = vi.fn()
    window.history.replaceState({}, "", "/")
    rute.set({ path: "/", sok: "" })
})

test("naviger legger til et nytt historikkinnslag og oppdaterer ruten", () => {
    const lengde = window.history.length
    naviger("/historier", { fokuser: false })
    expect(window.location.pathname).toBe("/historier")
    expect(window.history.length).toBe(lengde + 1)
    expect(get(rute)).toEqual({ path: "/historier", sok: "" })
})

test("naviger med erstatt bytter ut innslaget i stedet for å legge til", () => {
    const lengde = window.history.length
    naviger("/fagfolk", { erstatt: true, fokuser: false })
    expect(window.location.pathname).toBe("/fagfolk")
    expect(window.history.length).toBe(lengde)
})

test("settSokIUrl setter og fjerner ?sok= uten nytt historikkinnslag", () => {
    naviger("/historier", { fokuser: false })
    const lengde = window.history.length
    settSokIUrl("angst og uro")
    expect(window.location.search).toBe("?sok=angst+og+uro")
    expect(get(rute).sok).toBe("angst og uro")
    settSokIUrl("")
    expect(window.location.search).toBe("")
    expect(window.history.length).toBe(lengde)
})

test("tilbakeknappen (popstate) oppdaterer ruten", () => {
    window.history.pushState({}, "", "/historier?sok=hei")
    window.dispatchEvent(new PopStateEvent("popstate"))
    expect(get(rute)).toEqual({ path: "/historier", sok: "hei" })
})

test("naviger flytter fokus til hovedinnholdet", async () => {
    document.body.innerHTML = '<section id="hovedinnhold" tabindex="-1"></section>'
    naviger("/historier")
    await vi.waitFor(() => expect(document.activeElement?.id).toBe("hovedinnhold"))
})

test("vanlig klikk navigerer i appen", () => {
    const event = new MouseEvent("click", { button: 0, cancelable: true })
    lenkeKlikk("/fagfolk")(event)
    expect(event.defaultPrevented).toBe(true)
    expect(window.location.pathname).toBe("/fagfolk")
})

test.each([["ctrlKey"], ["metaKey"], ["shiftKey"], ["altKey"]])("klikk med %s overlates til nettleseren", (tast) => {
    const event = new MouseEvent("click", { button: 0, cancelable: true, [tast]: true })
    lenkeKlikk("/fagfolk")(event)
    expect(event.defaultPrevented).toBe(false)
    expect(window.location.pathname).toBe("/")
})

test("midtklikk overlates til nettleseren", () => {
    const event = new MouseEvent("click", { button: 1, cancelable: true })
    lenkeKlikk("/fagfolk")(event)
    expect(event.defaultPrevented).toBe(false)
})

test("skråstrek på slutten gir samme side", () => {
    naviger("/historier/", { fokuser: false })
    expect(get(rute).path).toBe("/historier")
    naviger("/", { fokuser: false })
    expect(get(rute).path).toBe("/")
})
