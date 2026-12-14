<script>
    import { onMount } from "svelte"
    import FlokkMedlemmer from "../components/FlokkMedlemmer.svelte"
    import { hentFlokkMedlemmer, sokIFlokk } from "../utils/flokk-handtering.js"
    import { rute } from "../utils/router.js"

    $: sokeord = $rute.sok

    let flokkMedlemmer = []
    let henterFlokkMedlemmer = true

    onMount(async () => {
        flokkMedlemmer = await hentFlokkMedlemmer()
        henterFlokkMedlemmer = false
    })

    $: valgtFlokk = sokIFlokk(flokkMedlemmer, sokeord)
</script>

<section id="hovedinnhold" tabindex="-1">
    <h1 class="sr-only">Fagfolkene</h1>
    {#if henterFlokkMedlemmer}
        <p class="flokkmedlemmer-status" aria-live="polite">Laster fagfolk …</p>
    {:else if valgtFlokk.length === 0}
        <p class="flokkmedlemmer-status" aria-live="polite">Ingen treff.</p>
    {:else}
        <FlokkMedlemmer {valgtFlokk} />
    {/if}
</section>

<style>
    .flokkmedlemmer-status {
        font-size: 1.8rem;
        margin: 4rem 0;
    }
</style>
