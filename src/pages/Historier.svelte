<script>
    import { onMount } from "svelte"
    import { hentHistorier } from "../utils/historie-handtering.js"
    import { rute, naviger, settSokIUrl, lenkeKlikk } from "../utils/router.js"
    import FlokkHistorier from "../components/FlokkHistorier.svelte"
    import HistorieSkjema from "../components/HistorieSkjema.svelte"
    import Hovedmeny from "../components/Hovedmeny.svelte"

    const historieFaner = [
        { sti: "/historier", id: "FlokkHistorier", tekst: "Flokkhistorier" },
        { sti: "/historier/del-din-historie", id: "HistorieSkjema", tekst: "Del din historie" }
    ]

    $: aktivFane = $rute.path === "/historier/del-din-historie" ? "HistorieSkjema" : "FlokkHistorier"
    $: historieSokeord = $rute.sok

    let flokkHistorieUtvalg = []
    let henterHistorier = true

    const oppdaterHistorier = async () => {
        henterHistorier = true
        flokkHistorieUtvalg = await hentHistorier()
        henterHistorier = false
    }

    onMount(oppdaterHistorier)

    $: valgteFlokkHistorier = flokkHistorieUtvalg.filter( historie =>
        historie.title.toLowerCase().includes(historieSokeord.toLowerCase()) ||
        historie.content.toLowerCase().includes(historieSokeord.toLowerCase()))

    // Søket gjelder hele listen, så vi bytter til den når brukeren skriver, ikke når feltet
    // får fokus. Kontekstbytte ved fokus bryter WCAG 3.2.1 og gjør resten av siden
    // (f.eks. skjemaet) umulig å nå med Tab.
    const oppdaterSokeord = (event) => {
        if (aktivFane !== "FlokkHistorier") naviger("/historier", { erstatt: true, fokuser: false })
        settSokIUrl(event.target.value)
    }
</script>

<nav aria-label="Hovedmeny og historievalg">
    <ul>
        <Hovedmeny />
        {#each historieFaner as fane (fane.id)}
            <li>
                <a
                    href={fane.sti}
                    aria-current={aktivFane === fane.id ? "page" : undefined}
                    on:click={lenkeKlikk(fane.sti)}
                >
                    {fane.tekst}
                </a>
            </li>
        {/each}
        <li>
            <input
                value={historieSokeord}
                on:input={oppdaterSokeord}
                placeholder="Søk i historier"
                aria-label="Søk i historier"
            >
        </li>
    </ul>
</nav>

<section id="hovedinnhold" tabindex="-1">
    <h1 class="sr-only">{aktivFane === "FlokkHistorier" ? "Flokkhistorier" : "Del din historie"}</h1>
    {#if aktivFane === "FlokkHistorier"}
        {#if henterHistorier}
            <p class="historier-status" aria-live="polite">Laster historier …</p>
        {:else if valgteFlokkHistorier.length === 0}
            <p class="historier-status" aria-live="polite">Ingen historier funnet.</p>
        {:else}
            <FlokkHistorier {valgteFlokkHistorier} {oppdaterHistorier} />
        {/if}
    {:else}
        <HistorieSkjema onHistorieDelt={oppdaterHistorier} />
    {/if}
</section>

<style>
    .historier-status {
        font-size: 1.8rem;
        margin: 4rem 0;
    }
</style>
