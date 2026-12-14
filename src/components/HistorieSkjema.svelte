<script>
    import { tick } from "svelte"
    import { lagreHistorie, lastOppHistorieBilde } from "../utils/historie-handtering.js"
    import { lenkeKlikk } from "../utils/router.js"
    export let onHistorieDelt = () => {}
    let historieTittel = ""
    let historieInnhold = ""
    let historieKategorier = ["Familie", "Vennskap", "Forhold", "Barndom", "Seksualitet", "Arbeid", "Fritid", "Annet"]
    let valgteHistorieKategorier = ["Familie"]
    let files
    $: historieBildeFil = files?.[0]
    let historieBildeBeskrivelse = ""
    let historienErDelt = false
    let feilmelding = ""
    let senderInn = false
    let forsokt = false
    let feiloppsummering
    let statusmelding
    let tittelfelt
    const tillatteFiltyper = ["image/jpeg", "image/png", "image/webp"]
    const maksFilstorrelse = 5 * 1024 * 1024

    // Feil per felt, med feltets id som nøkkel, slik at oppsummeringen kan lenke til feltet.
    const valider = (tittel, innhold, kategorier, bilde) => {
        const feil = {}
        if (!tittel.trim()) feil["historie-navn"] = "Skriv hva historien din heter."
        if (!innhold.trim()) feil["historie-innhold"] = "Skriv historien din."
        if (kategorier.length === 0) feil["historie-kategori"] = "Velg minst én historiekategori."
        if (bilde && !tillatteFiltyper.includes(bilde.type)) feil["historie-bilde-opplasting-input"] = "Du kan kun laste opp JPG, PNG eller WEBP."
        else if (bilde?.size > maksFilstorrelse) feil["historie-bilde-opplasting-input"] = "Bildet må være mindre enn 5 MB."
        return feil
    }

    // Etter første innsending oppdateres feilene mens brukeren retter dem.
    $: feil = forsokt ? valider(historieTittel, historieInnhold, valgteHistorieKategorier, historieBildeFil) : {}

    const sendInnHistorie = async () => {
        forsokt = true
        feilmelding = ""
        await tick()
        if (Object.keys(feil).length) {
            feiloppsummering.focus()
            return
        }

        senderInn = true
        let historieBildeUrl = ""
        if (historieBildeFil) {
            historieBildeUrl = await lastOppHistorieBilde(historieBildeFil)
            if (!historieBildeUrl) {
                feilmelding = "Opplasting av bilde feilet. Prøv igjen."
                senderInn = false
                return
            }
        }

        // Bildebeskrivelsen sendes bare med når det faktisk er et bilde.
        const bildebeskrivelse = historieBildeUrl ? historieBildeBeskrivelse.trim() : ""
        historienErDelt = await lagreHistorie(historieTittel.trim(), historieInnhold.trim(), valgteHistorieKategorier, bildebeskrivelse, historieBildeUrl)
        senderInn = false
        if (!historienErDelt) {
            feilmelding = "Kunne ikke dele historien. Prøv igjen."
            return
        }
        tomSkjema()
        onHistorieDelt()
        // Skjemaet erstattes av statusmeldingen, så fokus må flyttes dit.
        await tick()
        statusmelding.focus()
    }

    const tomSkjema = () => {
        forsokt = false
        historieTittel = ""
        historieInnhold = ""
        valgteHistorieKategorier = ["Familie"]
        files = undefined
        historieBildeBeskrivelse = ""
    }

    const skrivNyHistorie = async () => {
        historienErDelt = false
        await tick()
        tittelfelt.focus()
    }

    const fokuserFelt = (id) => (event) => {
        event.preventDefault()
        document.getElementById(id).focus()
    }
</script>

{#if historienErDelt}
    <div class="historie-er-delt" role="status" tabindex="-1" bind:this={statusmelding}>
        <h2>Historien din er publisert</h2>
        <p>Takk for at du delte den. Nå kan andre lese den på Historiene-siden.</p>
        <a href="/historier" on:click={lenkeKlikk("/historier")}>Se historien din på Historiene-siden</a>
        <button type="button" on:click={skrivNyHistorie}>Skriv en ny historie</button>
    </div>
{:else}
<form novalidate on:submit|preventDefault={sendInnHistorie}>
    <p class="pakrevd-forklaring">Felt merket med <span class="pakrevd" aria-hidden="true">*</span> må fylles ut.</p>

    {#if Object.keys(feil).length}
        <div class="feiloppsummering" role="alert" tabindex="-1" bind:this={feiloppsummering}>
            <h2>Noe mangler før du kan publisere</h2>
            <ul>
                {#each Object.entries(feil) as [id, tekst] (id)}
                    <li><a href="#{id}" on:click={fokuserFelt(id)}>{tekst}</a></li>
                {/each}
            </ul>
        </div>
    {/if}

    <label for="historie-navn">Hva heter historien din? <span class="pakrevd" aria-hidden="true">*</span></label>
    {#if feil["historie-navn"]}<p id="historie-navn-feil" class="feil">Feil: {feil["historie-navn"]}</p>{/if}
    <input id="historie-navn" bind:this={tittelfelt} bind:value={historieTittel} autocomplete="off" required
        aria-invalid={!!feil["historie-navn"]} aria-describedby={feil["historie-navn"] ? "historie-navn-feil" : undefined}/>

    <label for="historie-innhold">Her kan du fortelle din historie <span class="pakrevd" aria-hidden="true">*</span></label>
    {#if feil["historie-innhold"]}<p id="historie-innhold-feil" class="feil">Feil: {feil["historie-innhold"]}</p>{/if}
    <textarea id="historie-innhold" bind:value={historieInnhold} required
        aria-invalid={!!feil["historie-innhold"]} aria-describedby={feil["historie-innhold"] ? "historie-innhold-feil" : undefined}></textarea>

    <fieldset class="historie-kategorier" aria-describedby={feil["historie-kategori"] ? "historie-kategori-feil" : undefined}>
        <legend>Velg historiekategori(er) <span class="pakrevd" aria-hidden="true">*</span></legend>
        {#if feil["historie-kategori"]}<p id="historie-kategori-feil" class="feil">Feil: {feil["historie-kategori"]}</p>{/if}
        {#each historieKategorier as historieKategori, i (historieKategori)}
            <label class="historie-kategori-valg">
                <input type="checkbox" id={i === 0 ? "historie-kategori" : undefined} bind:group={valgteHistorieKategorier} value={historieKategori}>
                {historieKategori}
            </label>
        {/each}
    </fieldset>

    <label for="historie-bilde-opplasting-input">Legg til et historiebilde (valgfritt)</label>
    {#if feil["historie-bilde-opplasting-input"]}<p id="historie-bilde-feil" class="feil">Feil: {feil["historie-bilde-opplasting-input"]}</p>{/if}
    <input id="historie-bilde-opplasting-input" type="file" accept="image/png,image/jpeg,image/webp" bind:files
        aria-invalid={!!feil["historie-bilde-opplasting-input"]} aria-describedby={feil["historie-bilde-opplasting-input"] ? "historie-bilde-feil" : undefined}>
    {#if historieBildeFil}
        <label for="historie-bilde-beskrivelse">Beskriv bildet med noen ord (for skjermlesere)</label>
        <input id="historie-bilde-beskrivelse" bind:value={historieBildeBeskrivelse} autocomplete="off" placeholder="F.eks. «To venner som ler sammen utendørs»">
    {/if}

    {#if feilmelding}
        <p class="feil" role="alert">{feilmelding}</p>
    {/if}
    <button disabled={senderInn}>{senderInn ? "Deler historien …" : "Del din historie"}</button>
</form>
{/if}

<style>
    form {
        width: min(70rem, 92%);
        display: flex;
        flex-direction: column;
        font-size: 1.8rem;
    }

    label, legend {
        font-weight: 400;
        margin-bottom: 1rem;
    }

    /* Kantfargen #767676 har 4,5:1 mot hvitt (WCAG 1.4.11 krever 3:1). */
    input:not([type]), textarea {
        padding: 1.2rem 1.4rem;
        margin-bottom: 2.8rem;
        border: 0.15rem solid #767676;
        border-radius: 0.8rem;
        transition: border-color 0.15s;
    }

    input:not([type]):hover, textarea:hover {
        border-color: #333;
    }

    textarea {
        height: 18rem;
        resize: vertical;
    }

    .historie-kategorier {
        border: none;
        padding: 0;
        margin: 0 0 2.8rem;
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
    }

    .historie-kategorier legend, .historie-kategorier .feil {
        width: 100%;
        padding: 0;
        font-size: inherit;
    }

    .historie-kategorier .feil {
        font-size: 1.6rem;
    }

    /* Kategoriene som brikker. Den ekte avkrysningsboksen beholdes, så tastatur,
       skjermleser og høykontrastmodus virker som før. */
    .historie-kategori-valg {
        display: flex;
        align-items: center;
        gap: 0.8rem;
        margin: 0;
        padding: 0.8rem 1.6rem;
        border: 0.15rem solid #767676;
        border-radius: 99rem;
        font-size: 1.6rem;
        cursor: pointer;
        transition: background-color 0.15s, border-color 0.15s;
    }

    .historie-kategori-valg:hover {
        border-color: #333;
    }

    .historie-kategori-valg:has(:checked) {
        background: #eaf2f8;
        border-color: #1f5f8b;
        font-weight: 400;
    }

    .historie-kategori-valg:has(:focus-visible) {
        outline: 0.25rem solid #005fcc;
        outline-offset: 0.2rem;
    }

    .historie-kategori-valg input {
        width: 1.8rem;
        height: 1.8rem;
        margin: 0;
        accent-color: #1f5f8b;
        cursor: pointer;
    }

    .historie-kategori-valg input:focus-visible {
        outline: none;
    }

    input[type="file"] {
        margin-bottom: 2.8rem;
        border: none;
        font-size: 1.6rem;
    }

    input[type="file"]::file-selector-button {
        margin-right: 1.2rem;
        padding: 0.8rem 1.6rem;
        border: 0.15rem solid #1f5f8b;
        border-radius: 99rem;
        background: #fff;
        color: #1f5f8b;
        font: inherit;
        cursor: pointer;
    }

    input[type="file"]::file-selector-button:hover {
        background: #eaf2f8;
    }

    /* Hovedknappen: hvit tekst på #1f5f8b gir 6,8:1. */
    button {
        align-self: center;
        min-width: 20rem;
        margin: 1rem 0 2.5rem;
        padding: 1.2rem 3rem;
        border: none;
        border-radius: 99rem;
        background: #1f5f8b;
        color: #fff;
        font-weight: 400;
        cursor: pointer;
        transition: background-color 0.15s;
    }

    button:not(:disabled):hover {
        background: #174a6d;
    }

    button:disabled {
        background: #8aa9c0;
        color: #fff;
        cursor: progress;
    }

    .pakrevd {
        color: #a80000;
        font-weight: bold;
    }

    .pakrevd-forklaring {
        margin-bottom: 2rem;
    }

    .feil {
        color: #a80000;
        font-size: 1.6rem;
        font-weight: bold;
        margin: 0 0 1rem;
    }

    [aria-invalid="true"] {
        border-color: #a80000;
        border-width: 0.2rem;
    }

    /* Rolig bakgrunn og bare en kantlinje til venstre, men fortsatt tydelig rødt (3:1 mot hvitt). */
    .feiloppsummering {
        border-left: solid 0.6rem #a80000;
        border-radius: 0.8rem;
        background: #fdf4f3;
        padding: 1.5rem 2rem;
        margin-bottom: 3rem;
    }

    .feiloppsummering ul {
        display: block;
        margin: 0;
        padding-left: 2rem;
        font-size: 1.6rem;
        list-style: disc;
    }

    .feiloppsummering li {
        padding: 0;
        text-align: left;
    }

    .feiloppsummering h2, .historie-er-delt h2 {
        font-size: 2rem;
        margin: 0 0 1rem;
    }

    .feiloppsummering a {
        color: inherit;
        text-decoration: underline;
    }

    .historie-er-delt {
        width: min(70rem, 92%);
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 1.5rem;
        border-left: solid 0.6rem #00703c;
        border-radius: 0.8rem;
        background: #f0f7f3;
        padding: 2rem 2.4rem;
        font-size: 1.8rem;
    }

    .historie-er-delt button {
        align-self: flex-start;
        margin: 0;
    }
</style>
