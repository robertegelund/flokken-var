<script>
    import { onMount } from "svelte"
    import Hovedmeny from "../components/Hovedmeny.svelte"
    import FlokkMedlemmer from "../components/FlokkMedlemmer.svelte"
    import { hentFlokkMedlemmer, velgFlokk, sokIFlokk } from "../utils/flokk-handtering.js"
    import { rute, naviger, settSokIUrl, lenkeKlikk } from "../utils/router.js"

    const flokkValg = [
        { sti: "/fagfolk", id: "alle", tekst: "Alle" },
        { sti: "/fagfolk/fagfolk", id: "fagfolk", tekst: "Fagfolk" },
        { sti: "/fagfolk/influensere", id: "influensere", tekst: "Influensere" }
    ]

    $: underside = $rute.path.split("/").filter(Boolean)[1]
    $: aktivFlokk = underside === "fagfolk" || underside === "influensere" ? underside : "alle"
    $: sokeord = $rute.sok

    let flokkMedlemmer = []
    let henterFlokkMedlemmer = true

    onMount(async () => {
        flokkMedlemmer = await hentFlokkMedlemmer()
        henterFlokkMedlemmer = false
    })

    $: valgtFlokk = sokeord.length === 0 ? velgFlokk(flokkMedlemmer, aktivFlokk) : sokIFlokk(flokkMedlemmer, sokeord)

    // Søket gjelder hele listen, så vi bytter til den når brukeren skriver, ikke når feltet
    // får fokus. Kontekstbytte ved fokus bryter WCAG 3.2.1 og gjør resten av siden
    // (f.eks. skjemaet) umulig å nå med Tab.
    const oppdaterSokeord = (event) => {
        if (aktivFlokk !== "alle") naviger("/fagfolk", { erstatt: true, fokuser: false })
        settSokIUrl(event.target.value)
    }
</script>

<nav aria-label="Hovedmeny og flokkfilter">
    <ul>
        <Hovedmeny />
        {#each flokkValg as flokkvalg (flokkvalg.id)}
            <li>
                <a
                    href={flokkvalg.sti}
                    aria-current={aktivFlokk === flokkvalg.id ? "page" : undefined}
                    on:click={lenkeKlikk(flokkvalg.sti)}
                >
                    {flokkvalg.tekst}
                </a>
            </li>
        {/each}
        <li>
            <input
                value={sokeord}
                on:input={oppdaterSokeord}
                placeholder="Søk i fagfolk+influencere"
                aria-label="Søk blant fagfolk og influencere"
            >
        </li>
    </ul>
</nav>

<section id="hovedinnhold" tabindex="-1">
    <h1 class="sr-only">Fagfolk og influencere</h1>
    {#if henterFlokkMedlemmer}
        <p class="flokkmedlemmer-status" aria-live="polite">Laster fagfolk og influencere …</p>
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
