import { test, expect, beforeEach, beforeAll, vi } from "vitest"
import { render, screen } from "@testing-library/svelte"
import userEvent from "@testing-library/user-event"
import FlokkHistorie from "../../src/components/FlokkHistorie.svelte"
import { slettHistorie } from "../../src/utils/historie-handtering.js"

vi.mock("../../src/utils/historie-handtering.js", () => ({ slettHistorie: vi.fn() }))

const historie = {
    id: 3,
    title: "En lang historie",
    content: "Dette er innholdet i en historie som er lengre enn førti tegn.",
    categories: ["Familie", "Arbeid"],
    imageUrl: "/api/pictures/3.png",
    imageDescription: "To venner",
    publishedAt: "2026-05-17T12:00:00.000Z",
}

const vis = (props = {}) => render(FlokkHistorie, {
    historieID: historie.id, historieData: historie, oppdaterHistorier: vi.fn(), ...props,
})

// jsdom mangler showModal()/close() på <dialog>.
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event("close")) }
})

beforeEach(() => {
    localStorage.clear()
    vi.mocked(slettHistorie).mockReset()
})

test("viser tittel, forkortet innhold, kategorier, bilde med alt-tekst og dato", () => {
    vis()
    expect(screen.getByRole("heading", { name: "En lang historie" })).toBeTruthy()
    expect(screen.getByText(/\[\.\.\.\]/)).toBeTruthy()
    expect(screen.getByText(/Familie/)).toBeTruthy()
    expect(screen.getByRole("img", { name: "To venner" }).getAttribute("src")).toBe("/api/pictures/3.png")
    expect(screen.getByText("17. mai 2026")).toBeTruthy()
})

test("sletteknappen vises bare for historier som har slettenøkkel i denne nettleseren", () => {
    vis()
    expect(screen.queryByRole("button", { name: /Slett historien/ })).toBeNull()
})

test("egen historie kan slettes, og listen oppdateres etterpå", async () => {
    localStorage.setItem("flokken-slettenokkel-3", "hemmelig")
    vi.mocked(slettHistorie).mockResolvedValue(true)
    const oppdaterHistorier = vi.fn()
    vis({ oppdaterHistorier })
    await userEvent.click(screen.getByRole("button", { name: "Slett historien En lang historie" }))
    expect(slettHistorie).toHaveBeenCalledWith(3)
    expect(oppdaterHistorier).toHaveBeenCalledOnce()
})

test("mislykket sletting oppdaterer ikke listen", async () => {
    localStorage.setItem("flokken-slettenokkel-3", "hemmelig")
    vi.mocked(slettHistorie).mockResolvedValue(false)
    const oppdaterHistorier = vi.fn()
    vis({ oppdaterHistorier })
    await userEvent.click(screen.getByRole("button", { name: /Slett historien/ }))
    expect(oppdaterHistorier).not.toHaveBeenCalled()
})

test("historien åpnes i en modal med hele teksten, og lukkeknappen fjerner den", async () => {
    vis()
    expect(screen.queryByRole("dialog")).toBeNull()
    await userEvent.click(screen.getByRole("button", { name: /En lang historie/ }))
    expect(screen.getByRole("dialog", { name: "En lang historie" }).textContent).toContain(historie.content)
    await userEvent.click(screen.getByRole("button", { name: "Lukk" }))
    expect(screen.queryByRole("dialog")).toBeNull()
})
