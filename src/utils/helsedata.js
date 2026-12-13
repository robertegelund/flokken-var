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
    const siste = perioder.length - 1
    const xEtiketter = [...new Set([0, Math.round(siste / 2), siste])].map(i => ({ tekst: perioder[i], x: x(i) }))
    return { ticks: ticks.map(verdi => ({ verdi, y: y(verdi) })), linjer, xEtiketter }
}
