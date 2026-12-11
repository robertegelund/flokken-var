<script>
    import { lagreHistorie, lastOppHistorieBilde } from "../utils/historie-handtering.js"
    export let onHistorieDelt = () => {}
    let historieTittel
    let historieInnhold
    let historieKategorier = ["Familie", "Vennskap", "Forhold", "Barndom", "Seksualitet", "Arbeid", "Fritid", "Annet"]
    let valgteHistorieKategorier = ["Familie"]
    let files
    $: historieBildeFil = files?.[0]
    let historieBildeBeskrivelse = ""
    let historienErDelt = false
    let feilmelding = ""
    let senderInn = false
    const tillatteFiltyper = ["image/jpeg", "image/png", "image/webp"]
    const maksFilstorrelse = 5 * 1024 * 1024

    const validerHistorieBilde = (fil) => {
        if (!tillatteFiltyper.includes(fil.type)) {
            return "Du kan kun laste opp JPG, PNG eller WEBP."
        }
        if (fil.size > maksFilstorrelse) {
            return "Bildet må være mindre enn 5 MB."
        }
        return ""
    }

    const sendInnHistorie = async () => {
        feilmelding = valgteHistorieKategorier.length === 0
            ? "Velg minst én historiekategori."
            : historieBildeFil ? validerHistorieBilde(historieBildeFil) : ""
        if (feilmelding) {
            return
        }

        senderInn = true
        historienErDelt = false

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
        if (historienErDelt) {
            tomSkjema()
            onHistorieDelt()
        }
        else feilmelding = "Kunne ikke dele historien. Prøv igjen."
    }

    // Etter vellykket deling tømmes skjemaet, slik at en ny historie kan deles.
    const tomSkjema = () => {
        historieTittel = ""
        historieInnhold = ""
        valgteHistorieKategorier = ["Familie"]
        files = new DataTransfer().files
        historieBildeBeskrivelse = ""
    }
</script>

<form on:submit|preventDefault={sendInnHistorie}>
    <label for="historie-navn">Hva heter historien din? (Feltet må ha noe innhold)</label>
    <input id="historie-navn" bind:value={historieTittel} autocomplete="off" required/>
    <label for="historie-innhold">Her kan du fortelle din historie (Feltet må ha noe innhold)</label>
    <textarea id="historie-innhold" bind:value={historieInnhold} required></textarea>
    <fieldset class="historie-kategorier">
        <legend>Velg historiekategori(er)</legend>
        {#each historieKategorier as historieKategori}
            <label class="historie-kategori-valg">
                <input type="checkbox" bind:group={valgteHistorieKategorier} value={historieKategori}>
                {historieKategori}
            </label>
        {/each}
    </fieldset>
        <label for="historie-bilde-opplasting-input">Legg til et historiebilde (Du velger selv om du vil ha bilde)</label>
            <input id="historie-bilde-opplasting-input" type="file" accept="image/png,image/jpeg,image/webp" bind:files>
            {#if feilmelding}
                <p class="opplasting-feil" aria-live="assertive">{feilmelding}</p>
            {/if}
            {#if historieBildeFil}
                <label for="historie-bilde-beskrivelse">Beskriv bildet med noen ord (for skjermlesere)</label>
                <input id="historie-bilde-beskrivelse" bind:value={historieBildeBeskrivelse} autocomplete="off" placeholder="F.eks. «To venner som ler sammen utendørs»">
            {/if}

        <button disabled={senderInn}>{senderInn ? "Deler historien …" : "Del din historie"}</button>
        {#if historienErDelt}
            <p class="historie-er-delt" aria-live="polite"><b>Historien din er delt. Klikk Flokkhistorier øverst for å se den.</b></p>
        {/if}
</form>

<style>
    form {
        width: min(70rem, 92%);
        display: flex;
        flex-direction: column;
        font-size: 1.8rem;
    }

    input, textarea {
        padding: 1rem;
        margin-bottom: 3rem;
        outline: none;
        border: none;
        border-bottom: dotted 0.2rem black;
    }


    textarea {
        height: 15rem;
    }

    label {
        margin-bottom: 1.2rem;
    }

    .historie-kategorier {
        border: none;
        padding: 0;
        margin: 0 0 3rem;
    }

    .historie-kategorier legend {
        padding: 0;
        margin-bottom: 1.2rem;
        font-size: inherit;
    }

    .historie-kategori-valg {
        display: flex;
        align-items: center;
        gap: 0.8rem;
        margin-bottom: 0.8rem;
        cursor: pointer;
    }

    .historie-kategori-valg input {
        margin: 0;
        cursor: pointer;
    }

    button {
        padding: 1rem 2rem;
        min-width: 18rem;
        align-self: center;
        margin-bottom: 2.5rem;
        cursor: pointer;
    }

    .opplasting-feil {
        color: #a80000;
        font-size: 1.6rem;
        margin-bottom: 2rem;
    }

    .historie-er-delt {
        margin-top: 2rem;
        font-size: 2rem;
    }
</style>
