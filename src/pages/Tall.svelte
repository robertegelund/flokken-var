<script>
    import { onMount } from "svelte"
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
    let valgtAldersgruppe = "alle"
    // Id-ene til grafene brukeren har åpnet. Gjelder på tvers av fylke og aldersgruppe.
    let apne = new Set()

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
    $: iAldersgruppe = data?.indikatorer.filter(i =>
        valgtAldersgruppe === "alle" || i.aldersgruppe === valgtAldersgruppe || i.aldersgruppe === "alle") ?? []
    // Bare indikatorer med tall for valgt fylke vises.
    $: indikatorer = iAldersgruppe.filter(i => i.serier[valgtFylke])
    $: utenfor = iAldersgruppe.length - indikatorer.length

    const veksle = (id) => {
        if (!apne.delete(id)) apne.add(id)
        apne = apne
    }
    const apneAlle = (apen) => {
        apne = new Set(apen ? indikatorer.map(i => i.id) : [])
    }
</script>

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

        <div class="kontroller">
            <p>Velg en overskrift for å se grafen og tallene.</p>
            <div class="knapper">
                <button type="button" class="knapp-sekundar" on:click={() => apneAlle(true)}>Åpne alle</button>
                <button type="button" class="knapp-sekundar" on:click={() => apneAlle(false)}>Lukk alle</button>
            </div>
        </div>
        {#if utenfor}
            <p class="utenfor">
                {utenfor === 1 ? "Én graf" : `${utenfor} grafer`} i denne aldersgruppen har ikke tall for {fylke.navn}
                og vises ikke. Velg «Hele landet» for å se alle.
            </p>
        {/if}
    {/if}

    {#each indikatorer as indikator (indikator.id)}
        <Indikator {indikator} {fylke} apen={apne.has(indikator.id)} veksle={() => veksle(indikator.id)} />
    {/each}

    <!-- Vises når hentingen er ferdig, også hvis den feilet, så boksen ikke skyves ned av tallene. -->
    {#if !laster}
        <aside class="hjelp" aria-labelledby="hjelp-tittel">
            <h2 id="hjelp-tittel">Trenger du noen å snakke med?</h2>
            <ul>
                {#each hjelpetelefoner as { nummer, tekst } (nummer)}
                    <li><a href="tel:{nummer.replaceAll(' ', '')}">{nummer}</a> {tekst}</li>
                {/each}
            </ul>
        </aside>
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
        margin-bottom: 3.5rem;
    }

    .ingress, .hentet {
        margin: 1.5rem 0;
    }

    .hjelp {
        border-left: 0.6rem solid #1f5f8b;
        border-radius: 0.8rem;
        background: #f3f7fa;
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
        display: inline-block;
        padding: 1rem 0;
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
        margin-left: 1rem;
    }

    .kontroller {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem 2rem;
        margin: 4rem 0 1rem;
        padding-bottom: 1rem;
        border-bottom: 1px solid #d9d9d9;
    }

    .kontroller p {
        margin: 0;
    }

    .knapper {
        display: flex;
        gap: 1rem;
    }

    .knapper button {
        margin: 0;
        padding: 0.6rem 1.8rem;
    }

    .utenfor {
        margin: 0 0 1rem;
    }
</style>
