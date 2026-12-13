import { test, expect } from "vitest"
import { render, screen, within } from "@testing-library/svelte"
import Indikator from "../../src/components/Indikator.svelte"

const indikator = {
    id: "ensomhet",
    tittel: "Ensomhet blant ungdom",
    beskrivelse: "Andel elever som er plaget av ensomhet.",
    enhet: "prosent",
    kilde: "Folkehelsestatistikk",
    kildeUrl: "https://statistikk.fhi.no/",
    lisens: { navn: "NLOD 2.0", url: "https://data.norge.no/nlod/no/2.0" },
    forbehold: "Spørreundersøkelse.",
    perioder: ["2024", "2025"],
    serier: {
        0: [{ navn: "Alle", verdier: [10.5, 12] }, { navn: "Jenter", verdier: [14, null] }],
        "03": [{ navn: "Alle", verdier: [9, 11] }],
    },
}

const vis = (fylke) => render(Indikator, { indikator, fylke })

test("har overskrift, tekstoppsummering, tabell og synlig kilde", () => {
    vis({ kode: "0", navn: "Hele landet" })
    expect(screen.getByRole("article", { name: "Ensomhet blant ungdom" })).toBeTruthy()
    expect(screen.getByText("Hele landet, prosent. Alle: 10,5 i 2024 og 12 i 2025. Jenter: 14 i 2024.")).toBeTruthy()
    const tabell = screen.getByRole("table", { name: "Ensomhet blant ungdom, Hele landet, prosent" })
    expect(within(tabell).getAllByRole("columnheader").map(th => th.textContent)).toEqual(["Periode", "Alle", "Jenter"])
    expect(within(tabell).getByRole("rowheader", { name: "2025" }).parentElement.textContent).toContain("–")
    expect(screen.getByRole("link", { name: "NLOD 2.0" }).getAttribute("href")).toBe("https://data.norge.no/nlod/no/2.0")
    expect(document.querySelector("svg.diagram").getAttribute("aria-hidden")).toBe("true")
})

test("viser tall for valgt fylke", () => {
    vis({ kode: "03", navn: "Oslo" })
    expect(screen.getByText(/^Oslo, prosent\. Alle: 9 i 2024 og 11 i 2025\.$/)).toBeTruthy()
    expect(screen.queryByText(/Ingen tall for/)).toBeNull()
})

test("sier fra og viser hele landet når fylket mangler tall", () => {
    vis({ kode: "46", navn: "Vestland" })
    expect(screen.getByRole("button", { name: "Ensomhet blant ungdom Ingen tall for Vestland, viser hele landet" })).toBeTruthy()
    expect(screen.getByRole("table", { name: /Hele landet/ })).toBeTruthy()
})

test("overskriften er en knapp som legger grafen sammen og åpner den", async () => {
    let veksler = 0
    const { rerender } = render(Indikator, { indikator, fylke: { kode: "0", navn: "Hele landet" }, apen: false, veksle: () => veksler++ })
    const knapp = screen.getByRole("button", { name: "Ensomhet blant ungdom" })
    expect(knapp.getAttribute("aria-expanded")).toBe("false")
    expect(screen.getByRole("article", { name: "Ensomhet blant ungdom" })).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
    knapp.click()
    expect(veksler).toBe(1)
    await rerender({ apen: true })
    expect(knapp.getAttribute("aria-expanded")).toBe("true")
    expect(screen.getByRole("table")).toBeTruthy()
})
