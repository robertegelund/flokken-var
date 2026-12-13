<script>
    import { onMount } from "svelte"
    import Hovedmeny from "../components/Hovedmeny.svelte"
    import Indikator from "../components/Indikator.svelte"
    import { hentHelsedata, formaterDato } from "../utils/helsedata.js"

    const hjelpetelefoner = [
        { nummer: "113", tekst: "Medisinsk nødhjelp" },
        { nummer: "116 117", tekst: "Legevakt" },
        { nummer: "116 123", tekst: "Mental Helse hjelpetelefonen" },
        { nummer: "22 40 00 40", tekst: "Kirkens SOS" },
        { nummer: "116 111", tekst: "Alarmtelefonen for barn og unge" }
    ]

    let data = null
    let laster = true
    let valgtFylke = "0"

    onMount(async () => {
        data = await hentHelsedata()
        laster = false
    })

    $: fylke = data?.fylker.find(f => f.kode === valgtFylke)
</script>

<nav aria-label="Hovedmeny">
    <ul>
        <Hovedmeny />
    </ul>
</nav>

<section id="hovedinnhold" tabindex="-1" class="tall">
    <h1>Tall om psykisk helse i Norge</h1>
    <p class="ingress">
        Utvalgte tall fra Folkehelseinstituttet og Statistisk sentralbyrå. Tallene sier noe om
        befolkningen, ikke om hvordan det går med den enkelte.
    </p>

    <aside class="hjelp" aria-labelledby="hjelp-tittel">
        <h2 id="hjelp-tittel">Trenger du noen å snakke med?</h2>
        <ul>
            {#each hjelpetelefoner as { nummer, tekst } (nummer)}
                <li><a href="tel:{nummer.replaceAll(' ', '')}">{nummer}</a> {tekst}</li>
            {/each}
        </ul>
    </aside>

    <div aria-live="polite">
        {#if laster}
            <p>Henter tall …</p>
        {:else if !data}
            <p>Tallene kunne ikke hentes akkurat nå. Prøv igjen senere.</p>
        {/if}
    </div>

    {#if data}
        <div class="velger">
            <label for="fylke">Vis tall for</label>
            <select id="fylke" bind:value={valgtFylke}>
                {#each data.fylker as { kode, navn } (kode)}
                    <option value={kode}>{navn}</option>
                {/each}
            </select>
        </div>
        <p class="hentet">Tallene ble hentet fra kildene {formaterDato(data.hentet)}, og hentes på nytt hver måned.</p>

        {#each data.indikatorer as indikator (indikator.id)}
            <Indikator {indikator} {fylke} />
        {/each}
    {/if}
</section>

<style>
    .tall {
        font-size: 1.7rem;
        line-height: 1.5;
        padding-bottom: 4rem;
    }

    .tall > :global(*) {
        width: 100%;
        max-width: 70rem;
    }

    h1 {
        font-size: clamp(2.8rem, 2rem + 2vw, 4rem);
        font-weight: 400;
        text-align: center;
    }

    .ingress, .hentet {
        margin: 1.5rem 0;
    }

    .hjelp {
        border: 1px solid #d9d9d9;
        border-left: 0.6rem solid #1b64be;
        padding: 1.5rem 2rem;
        margin: 2rem 0 4rem;
    }

    .hjelp h2 {
        font-size: 2rem;
        font-weight: 400;
    }

    .hjelp ul {
        display: block;
        font-size: inherit;
        margin: 0.5rem 0 0;
    }

    .hjelp li {
        padding: 0;
        text-align: left;
    }

    .hjelp a {
        font-weight: 400;
        text-decoration: underline;
    }

    .velger {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 1rem;
    }

    select {
        padding: 0.5rem;
    }
</style>
