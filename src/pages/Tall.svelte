<script>
    import { onMount } from "svelte"
    import Hovedmeny from "../components/Hovedmeny.svelte"
    import Indikator from "../components/Indikator.svelte"
    import { hentHelsedata, formaterDato, fylkesmerknad } from "../utils/helsedata.js"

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
    let valgtAldersgruppe = "alle"
    // Id-ene til grafene brukeren har lagt sammen. Gjelder på tvers av fylke og aldersgruppe.
    let skjult = new Set()

    const aldersgrupper = [
        { kode: "alle", navn: "Alle aldersgrupper" },
        { kode: "voksne", navn: "Voksne" },
        { kode: "barn", navn: "Barn og unge" }
    ]

    onMount(async () => {
        data = await hentHelsedata()
        laster = false
    })

    $: fylke = data?.fylker.find(f => f.kode === valgtFylke)
    // Indikatorer for alle aldre (som selvmord) vises uansett valg.
    $: indikatorer = data?.indikatorer.filter(i =>
        valgtAldersgruppe === "alle" || i.aldersgruppe === valgtAldersgruppe || i.aldersgruppe === "alle") ?? []
    // Listen viser bare grafene som har tall for valgt fylke. De andre vises likevel under, med merknad.
    $: iListen = indikatorer.filter(i => !fylkesmerknad(i, fylke))
    $: antallApne = iListen.filter(i => !skjult.has(i.id)).length
    $: utenfor = indikatorer.length - iListen.length

    const vis = (id, apen) => {
        if (apen) skjult.delete(id)
        else skjult.add(id)
        skjult = skjult
    }
    const visAlle = (apen) => {
        for (const { id } of indikatorer) vis(id, apen)
    }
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

    <div aria-live="polite">
        {#if laster}
            <p>Henter tall …</p>
        {:else if !data}
            <p>Tallene kunne ikke hentes akkurat nå. Prøv igjen senere.</p>
        {/if}
    </div>

    {#if data}
        <div class="velger">
            <div>
                <label for="fylke">Vis tall for</label>
                <select id="fylke" bind:value={valgtFylke}>
                    {#each data.fylker as { kode, navn } (kode)}
                        <option value={kode}>{navn}</option>
                    {/each}
                </select>
            </div>
            <div>
                <label for="aldersgruppe">Aldersgruppe</label>
                <select id="aldersgruppe" bind:value={valgtAldersgruppe}>
                    {#each aldersgrupper as { kode, navn } (kode)}
                        <option value={kode}>{navn}</option>
                    {/each}
                </select>
            </div>
        </div>
        <p class="hentet">Tallene ble hentet fra kildene {formaterDato(data.hentet)}, og hentes på nytt hver måned.</p>

        <fieldset class="utvalg">
            <legend>Velg statistikk ({antallApne} av {iListen.length} vises)</legend>
            <div class="knapper">
                <button type="button" on:click={() => visAlle(true)}>Vis alle</button>
                <button type="button" on:click={() => visAlle(false)}>Skjul alle</button>
            </div>
            <ul>
                {#each iListen as { id, tittel } (id)}
                    <li>
                        <label>
                            <input type="checkbox" checked={!skjult.has(id)} on:change={(e) => vis(id, e.currentTarget.checked)} />
                            {tittel}
                        </label>
                    </li>
                {/each}
            </ul>
            {#if utenfor}
                <p class="utenfor">
                    {utenfor === 1 ? "Én graf" : `${utenfor} grafer`} har ikke tall for {fylke.navn} og står ikke i listen.
                    De vises likevel under, med tall for hele landet og merknaden «Ingen tall for {fylke.navn}».
                </p>
            {/if}
        </fieldset>
    {/if}

    {#each indikatorer as indikator (indikator.id)}
        <Indikator {indikator} {fylke} apen={!skjult.has(indikator.id)} veksle={() => vis(indikator.id, skjult.has(indikator.id))} />
    {/each}

    <aside class="hjelp" aria-labelledby="hjelp-tittel">
        <h2 id="hjelp-tittel">Trenger du noen å snakke med?</h2>
        <ul>
            {#each hjelpetelefoner as { nummer, tekst } (nummer)}
                <li><a href="tel:{nummer.replaceAll(' ', '')}">{nummer}</a> {tekst}</li>
            {/each}
        </ul>
    </aside>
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
        margin-bottom: 3.5rem;
    }

    .ingress, .hentet {
        margin: 1.5rem 0;
    }

    .hjelp {
        border: 1px solid #d9d9d9;
        border-left: 0.6rem solid #1b64be;
        padding: 1.5rem 2rem;
        margin: 2rem 0;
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
        gap: 1rem 3rem;
    }

    select {
        padding: 0.5rem;
        margin-left: 1rem;
    }

    .utvalg {
        border: 1px solid #d9d9d9;
        padding: 1rem 2rem 1.5rem;
        margin: 4rem 0;
    }

    legend {
        padding: 0 0.5rem;
    }

    .knapper {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        margin: 0.5rem 0 1rem;
    }

    .knapper button {
        margin: 0;
        padding: 0.5rem 1.5rem;
    }

    /* To kolonner der det er plass. Global CSS gjør ul til en flex-rad. */
    .utvalg ul {
        display: block;
        columns: 2 28rem;
        font-size: inherit;
        margin: 0;
    }

    .utvalg li {
        padding: 0.2rem 0;
        text-align: left;
        break-inside: avoid;
    }

    .utenfor {
        margin: 1rem 0 0;
    }

    .utvalg label {
        display: flex;
        align-items: baseline;
        gap: 0.8rem;
        cursor: pointer;
    }

    input[type="checkbox"] {
        flex: none;
        width: 1.8rem;
        height: 1.8rem;
    }
</style>
