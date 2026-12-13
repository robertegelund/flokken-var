<script>
    import { onMount } from "svelte"
    import { hentHistorier } from "../utils/historie-handtering.js"
    import { rute } from "../utils/router.js"
    import FlokkHistorier from "../components/FlokkHistorier.svelte"
    import HistorieSkjema from "../components/HistorieSkjema.svelte"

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
</script>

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
