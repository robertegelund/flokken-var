import Velkommen from "./pages/Velkommen.svelte"
import Historier from "./pages/Historier.svelte"
import Flokken from "./pages/Flokken.svelte"
import Tall from "./pages/Tall.svelte"
import SidenFinnesIkke from "./pages/SidenFinnesIkke.svelte"

// Alle sidene og menystrukturen på ett sted. Nye undersider legges i `undersider` til sitt
// hovedpunkt. Nye stier må også inn i netlify.toml (sjekkes i test/komponenter/sider.test.js).
export const sider = [
    { sti: "/", tittel: "Forside", komponent: Velkommen },
    {
        sti: "/historier",
        tittel: "Historiene",
        komponent: Historier,
        sok: "Søk i historier",
        undersider: [
            { sti: "/historier", tittel: "Flokkhistorier" },
            { sti: "/historier/del-din-historie", tittel: "Del din historie" }
        ]
    },
    { sti: "/fagfolk", tittel: "Fagfolk", komponent: Flokken, sok: "Søk i fagfolk" },
    { sti: "/tall", tittel: "Tall", sidetittel: "Tall om psykisk helse", komponent: Tall }
]

// Sti -> side og sidetittel, bygd én gang slik at oppslaget er O(1).
const ruter = new Map()
for (const side of sider) {
    ruter.set(side.sti, { side, tittel: side.sidetittel ?? side.tittel, komponent: side.komponent })
    for (const underside of side.undersider ?? []) {
        if (!ruter.has(underside.sti)) ruter.set(underside.sti, { side, tittel: underside.tittel, komponent: side.komponent })
    }
}

const ikkeFunnet = { side: undefined, tittel: "Side ikke funnet", komponent: SidenFinnesIkke }

export const finnSide = (sti) => ruter.get(sti) ?? ikkeFunnet
