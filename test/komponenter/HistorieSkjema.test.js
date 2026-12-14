import { describe, test, expect, beforeEach, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/svelte"
import userEvent from "@testing-library/user-event"
import HistorieSkjema from "../../src/components/HistorieSkjema.svelte"
import { lagreHistorie, lastOppHistorieBilde } from "../../src/utils/historie-handtering.js"

vi.mock("../../src/utils/historie-handtering.js", () => ({
    lagreHistorie: vi.fn(),
    lastOppHistorieBilde: vi.fn(),
}))

// Velger en fil i filfeltet slik nettleseren gjør: files settes, og change sendes.
// (user-event.upload gjør files skrivebeskyttet, som kolliderer med bind:files.)
const velgFil = async (input, valgt) => {
    Object.defineProperty(input, "files", { value: [valgt], writable: true, configurable: true })
    await fireEvent.change(input)
}

const fil = (navn, type, storrelse = 10) => {
    const f = new File(["x"], navn, { type })
    Object.defineProperty(f, "size", { value: storrelse })
    return f
}

const fyllUt = async (bruker, { tittel = "Min historie", innhold = "Dette skjedde." } = {}) => {
    await bruker.type(screen.getByLabelText(/Hva heter historien din/), tittel)
    await bruker.type(screen.getByLabelText(/fortelle din historie/), innhold)
}

const delKnapp = () => screen.getByRole("button", { name: /Del din historie|Deler historien/ })
const filfelt = () => screen.getByLabelText(/Legg til et historiebilde/)

let bruker
beforeEach(() => {
    vi.mocked(lagreHistorie).mockReset().mockResolvedValue(true)
    vi.mocked(lastOppHistorieBilde).mockReset().mockResolvedValue("/api/pictures/1.png")
    bruker = userEvent.setup()
})

// Feilen vises både i oppsummeringen (lenke) og ved feltet.
const feilVed = (felt) => document.getElementById(felt.getAttribute("aria-describedby"))?.textContent

describe("validering", () => {
    test("tomme påkrevde felt gir oppsummering med fokus og feil ved hvert felt, og ingenting sendes", async () => {
        render(HistorieSkjema)
        await bruker.click(screen.getByLabelText("Familie"))
        await bruker.click(delKnapp())
        const oppsummering = screen.getByRole("alert")
        expect(document.activeElement).toBe(oppsummering)
        expect(oppsummering.querySelectorAll("a")).toHaveLength(3)
        const tittel = screen.getByLabelText(/Hva heter historien din/)
        expect(tittel.getAttribute("aria-invalid")).toBe("true")
        expect(feilVed(tittel)).toBe("Feil: Skriv hva historien din heter.")
        expect(feilVed(screen.getByRole("group", { name: /historiekategori/ }))).toBe("Feil: Velg minst én historiekategori.")
        expect(lagreHistorie).not.toHaveBeenCalled()
    })

    test("lenken i oppsummeringen flytter fokus til feltet, og feilen forsvinner når den rettes", async () => {
        render(HistorieSkjema)
        await bruker.click(delKnapp())
        await bruker.click(screen.getByRole("link", { name: "Skriv historien din." }))
        const innhold = screen.getByLabelText(/fortelle din historie/)
        expect(document.activeElement).toBe(innhold)
        await bruker.type(innhold, "Noe")
        expect(innhold.getAttribute("aria-invalid")).toBe("false")
        expect(screen.queryByRole("link", { name: "Skriv historien din." })).toBeNull()
    })

    test("feil filtype gir feilmelding før opplasting", async () => {
        render(HistorieSkjema)
        await fyllUt(bruker)
        await velgFil(filfelt(), fil("bilde.gif", "image/gif"))
        await bruker.click(delKnapp())
        expect(feilVed(filfelt())).toBe("Feil: Du kan kun laste opp JPG, PNG eller WEBP.")
        expect(lastOppHistorieBilde).not.toHaveBeenCalled()
        expect(lagreHistorie).not.toHaveBeenCalled()
    })

    test("bilde over 5 MB gir feilmelding før opplasting", async () => {
        render(HistorieSkjema)
        await fyllUt(bruker)
        await velgFil(filfelt(), fil("stort.jpg", "image/jpeg", 5 * 1024 * 1024 + 1))
        await bruker.click(delKnapp())
        expect(feilVed(filfelt())).toBe("Feil: Bildet må være mindre enn 5 MB.")
        expect(lastOppHistorieBilde).not.toHaveBeenCalled()
    })
})

describe("innsending", () => {
    test("uten bilde sendes trimmet tittel, innhold og valgte kategorier", async () => {
        const onHistorieDelt = vi.fn()
        render(HistorieSkjema, { onHistorieDelt })
        await fyllUt(bruker, { tittel: "  Tittel  ", innhold: " Innhold " })
        await bruker.click(screen.getByLabelText("Arbeid"))
        await bruker.click(delKnapp())
        expect(await screen.findByText(/Historien din er publisert/)).toBeTruthy()
        expect(lastOppHistorieBilde).not.toHaveBeenCalled()
        expect(lagreHistorie).toHaveBeenCalledWith("Tittel", "Innhold", ["Familie", "Arbeid"], "", "")
        expect(onHistorieDelt).toHaveBeenCalledOnce()
    })

    test("med bilde lastes bildet opp først, og beskrivelsen sendes med", async () => {
        render(HistorieSkjema)
        await fyllUt(bruker)
        await velgFil(filfelt(), fil("bilde.png", "image/png"))
        await bruker.type(screen.getByLabelText(/Beskriv bildet/), " To venner ")
        await bruker.click(delKnapp())
        await screen.findByText(/Historien din er publisert/)
        expect(lastOppHistorieBilde).toHaveBeenCalledOnce()
        expect(lagreHistorie).toHaveBeenCalledWith("Min historie", "Dette skjedde.", ["Familie"], "To venner", "/api/pictures/1.png")
    })

    test("beskrivelsesfeltet vises bare når et bilde er valgt", async () => {
        render(HistorieSkjema)
        expect(screen.queryByLabelText(/Beskriv bildet/)).toBeNull()
        await velgFil(filfelt(), fil("bilde.png", "image/png"))
        expect(screen.getByLabelText(/Beskriv bildet/)).toBeTruthy()
    })

    test("etter publisering vises status med fokus og lenke, og «Skriv en ny historie» gir et tomt skjema", async () => {
        render(HistorieSkjema)
        await fyllUt(bruker)
        await bruker.click(screen.getByLabelText("Arbeid"))
        await bruker.click(delKnapp())
        const status = await screen.findByRole("status")
        expect(document.activeElement).toBe(status)
        expect(screen.getByRole("link", { name: /Historiene-siden/ }).getAttribute("href")).toBe("/historier")
        await bruker.click(screen.getByRole("button", { name: "Skriv en ny historie" }))
        const tittel = screen.getByLabelText(/Hva heter historien din/)
        expect(document.activeElement).toBe(tittel)
        expect(tittel.value).toBe("")
        expect(screen.getByLabelText(/fortelle din historie/).value).toBe("")
        expect(screen.getByLabelText("Familie").checked).toBe(true)
        expect(screen.getByLabelText("Arbeid").checked).toBe(false)
    })

    test("knappen er låst mens historien sendes, så den ikke deles to ganger", async () => {
        let fullfor
        vi.mocked(lagreHistorie).mockReturnValue(new Promise(r => { fullfor = r }))
        render(HistorieSkjema)
        await fyllUt(bruker)
        await bruker.click(delKnapp())
        expect(delKnapp().disabled).toBe(true)
        expect(delKnapp().textContent).toContain("Deler historien")
        fullfor(true)
        expect(await screen.findByText(/Historien din er publisert/)).toBeTruthy()
    })

    test("feilet bildeopplasting gir feilmelding, og historien lagres ikke", async () => {
        vi.mocked(lastOppHistorieBilde).mockResolvedValue(null)
        render(HistorieSkjema)
        await fyllUt(bruker)
        await velgFil(filfelt(), fil("bilde.png", "image/png"))
        await bruker.click(delKnapp())
        expect(await screen.findByText("Opplasting av bilde feilet. Prøv igjen.")).toBeTruthy()
        expect(lagreHistorie).not.toHaveBeenCalled()
        expect(delKnapp().disabled).toBe(false)
    })

    test("feilet lagring gir feilmelding og beholder det brukeren skrev", async () => {
        vi.mocked(lagreHistorie).mockResolvedValue(false)
        const onHistorieDelt = vi.fn()
        render(HistorieSkjema, { onHistorieDelt })
        await fyllUt(bruker)
        await bruker.click(delKnapp())
        expect(await screen.findByText("Kunne ikke dele historien. Prøv igjen.")).toBeTruthy()
        expect(screen.getByLabelText(/Hva heter historien din/).value).toBe("Min historie")
        expect(onHistorieDelt).not.toHaveBeenCalled()
    })
})
