export const hentHelsedata = async () => {
    try {
        const respons = await fetch("/api/helsedata")
        return respons.ok ? await respons.json() : null
    } catch (error) {
        console.error(error)
        return null
    }
}

const tallformat = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 1 })

export const formaterTall = (verdi) => (verdi === null ? "–" : tallformat.format(verdi))

const akseformat = new Intl.NumberFormat("nb-NO", { notation: "compact" })

// Kort form på aksen, for eksempel «200k».
export const formaterAkse = (verdi) => akseformat.format(verdi)

export const formaterDato = (iso) =>
    new Date(iso).toLocaleDateString("nb-NO", { day: "numeric", month: "long", year: "numeric" })

// Første og siste tall for hver serie, som tekstalternativ til grafen.
export const oppsummer = (perioder, serier) =>
    serier.map(({ navn, verdier }) => {
        const forste = verdier.findIndex(v => v !== null)
        const siste = verdier.findLastIndex(v => v !== null)
        if (forste === -1) return `${navn}: ingen tall.`
        if (forste === siste) return `${navn}: ${formaterTall(verdier[forste])} i ${perioder[forste]}.`
        return `${navn}: ${formaterTall(verdier[forste])} i ${perioder[forste]} og ${formaterTall(verdier[siste])} i ${perioder[siste]}.`
    }).join(" ")

// Fire like store, runde intervaller fra 0 og opp forbi største verdi.
const lagSkala = (maks) => {
    const ra = maks / 4 || 1
    const storrelse = 10 ** Math.floor(Math.log10(ra))
    const steg = [1, 2, 2.5, 5, 10].find(n => n * storrelse >= ra) * storrelse
    return [0, 1, 2, 3, 4].map(i => i * steg)
}

// Koordinater for et linjediagram med bredde x høyde. Manglende tall bryter linjen.
export const lagDiagram = (perioder, serier, bredde, hoyde) => {
    const maks = Math.max(...serier.flatMap(s => s.verdier.filter(v => v !== null)), 0)
    const ticks = lagSkala(maks)
    const topp = ticks[4]
    const x = (i) => (perioder.length === 1 ? bredde / 2 : (i / (perioder.length - 1)) * bredde)
    const y = (v) => hoyde - (v / topp) * hoyde
    const linjer = serier.map(({ verdier }) => {
        const punkter = []
        let d = ""
        verdier.forEach((v, i) => {
            if (v === null) return
            d += `${verdier[i - 1] == null ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`
            punkter.push([x(i), y(v)])
        })
        return { d, punkter }
    })
    return { ticks: ticks.map(verdi => ({ verdi, y: y(verdi) })), linjer, xStreker: perioder.map((_, i) => x(i)) }
}

// Så mange etiketter på x-aksen som får plass, med jevn avstand bakover fra siste periode.
// Perioder som "2021–2025" merkes med siste år, og aksetittelen forklarer det.
export const lagXAkse = (perioder, bredde, etikettbredde) => {
    const siste = perioder.length - 1
    const x = (i) => (siste === 0 ? bredde / 2 : (i / siste) * bredde)
    const steg = Math.max(1, Math.ceil(siste / Math.floor(bredde / etikettbredde)))
    const etiketter = []
    for (let i = siste; i >= 0; i -= steg) etiketter.unshift({ tekst: perioder[i].split("–").pop(), x: x(i) })
    const tittel = perioder[siste].includes("–")
        ? `Femårsperioder, merket med siste år: ${etiketter.at(-1).tekst} betyr ${perioder[siste]}.`
        : "År"
    return { etiketter, tittel }
}

// Tekst når indikatoren mangler tall for fylket, slik at den vises hele landet i stedet.
export const fylkesmerknad = (indikator, fylke) =>
    indikator.serier[fylke.kode] ? "" : `Ingen tall for ${fylke.navn}, viser hele landet`
