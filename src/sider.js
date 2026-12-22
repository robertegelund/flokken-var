// Alle sidene og menystrukturen på ett sted. Nye undersider legges i `undersider` til sitt
// hovedpunkt, og nye hovedsider får komponenten sin i App.svelte. Bygget lager en HTML-fil per side
// (rollup.config.js), og stien må også inn i netlify.toml (sjekkes i test/komponenter/sider.test.js).
// `api` hentes av nettleseren samtidig med JavaScript-en (preload), når det største innholdet på siden venter på det.
// `sidetittel` og `beskrivelse` vises i søkeresultater og når noen deler en lenke.
export const sider = [
    {
        sti: "/",
        tittel: "Forsiden",
        sidetittel: "Historier og tall om psykisk helse",
        beskrivelse: "Vi lever alle i en og samme flokk. Les og del historier om livet, og se tall om psykisk helse i Norge. Testversjon under arbeid."
    },
    {
        sti: "/historier",
        tittel: "Historiene",
        sidetittel: "Historier om livet og psykisk helse",
        beskrivelse: "Les og søk i historier om familie, vennskap, arbeid og psykisk helse. Dette er en testversjon, og historiene er fiktive.",
        sok: "Søk i historier",
        api: "/api/stories",
        undersider: [
            {
                sti: "/historier/del-din-historie",
                tittel: "Del din historie",
                beskrivelse: "Skriv og publiser din egen historie uten å logge inn. Du kan slette den igjen fra samme nettleser."
            }
        ]
    },
    {
        sti: "/fagfolk",
        tittel: "Fagfolkene",
        sidetittel: "Fagfolk innen psykisk helse",
        beskrivelse: "Oversikt over fagfolk som jobber med psykisk helse. Dette er en testversjon, og fagfolkene er fiktive.",
        sok: "Søk i fagfolk",
        api: "/api/flokkmedlemmer"
    },
    {
        sti: "/tall",
        tittel: "Tallene",
        sidetittel: "Tall om psykisk helse",
        beskrivelse: "Tall om psykisk helse i Norge for voksne, barn og unge, etter fylke. Grafer og tabeller med data fra FHI og SSB."
    }
]

// Sti -> side, sidetittel og beskrivelse, bygd én gang slik at oppslaget er O(1).
export const ruter = new Map(sider.flatMap(side => [side, ...(side.undersider ?? [])].map(({ sti, tittel, sidetittel, beskrivelse, api }) =>
    [sti, { side, tittel: sidetittel ?? tittel, beskrivelse, api }])))

const ikkeFunnet = { side: undefined, tittel: "Side ikke funnet" }

export const finnSide = (sti) => ruter.get(sti) ?? ikkeFunnet

export const dokumenttittel = (tittel) => `${tittel} – Flokken vår`
