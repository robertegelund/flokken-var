<script>
    import { formaterTall, formaterAkse, oppsummer, lagDiagram, lagXAkse } from "../utils/helsedata.js"

    export let indikator
    export let fylke
    // Lagt sammen vises bare overskriften. Tilstanden eies av siden, så den bevares når fylke endres.
    export let apen = true
    export let veksle = () => {}

    // Minst 3:1 kontrast mot hvit (WCAG 1.4.11). Seriene skilles også med linjestil (1.4.1).
    const farger = ["#1b64be", "#c2410c", "#047857"]
    const streker = ["", "8 4", "2 4"]
    const bredde = 480
    const hoyde = 240
    const venstre = 64
    const hoyre = 24
    const topp = 40
    const bunn = 36

    // Siden viser bare indikatorer som har tall for valgt fylke.
    $: serier = indikator.serier[fylke.kode]
    $: diagram = lagDiagram(indikator.perioder, serier, bredde - venstre - hoyre, hoyde - topp - bunn)
    // To sett med årstall: tettere på brede skjermer, glissent der skriften er større (se CSS).
    $: xAkse = lagXAkse(indikator.perioder, bredde - venstre - hoyre, 50)
    $: xAkseSmal = lagXAkse(indikator.perioder, bredde - venstre - hoyre, 90)
</script>

<article class="indikator" class:lukket={!apen} aria-labelledby="{indikator.id}-tittel">
    <h2 id="{indikator.id}-tittel">
        <button type="button" aria-expanded={apen} on:click={veksle}>
            <svg class="pil" width="20" height="20" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M5 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
            <span class="tittel">{indikator.tittel}</span>
        </button>
    </h2>
    {#if apen}
        <p>{indikator.beskrivelse}</p>

        <figure>
            <ul class="tegnforklaring" aria-hidden="true">
                {#each serier as serie, i (serie.navn)}
                    <li>
                        <svg width="32" height="12" viewBox="0 0 32 12">
                            <line x1="0" y1="6" x2="32" y2="6" stroke={farger[i]} stroke-width="2" stroke-dasharray={streker[i]} />
                        </svg>
                        {serie.navn}
                    </li>
                {/each}
            </ul>

            <!-- Skjult for skjermlesere: oppsummeringen og tabellen under har de samme tallene. -->
            <svg class="diagram" viewBox="0 0 {bredde} {hoyde}" aria-hidden="true">
                <g transform="translate({venstre},{topp})">
                    <text x={-venstre} y="-18">{indikator.enhet}</text>
                    {#each diagram.ticks as tick (tick.verdi)}
                        <line x1="0" x2={bredde - venstre - hoyre} y1={tick.y} y2={tick.y} stroke="#d9d9d9" />
                        <text x="-8" y={tick.y} text-anchor="end" dominant-baseline="middle">{formaterAkse(tick.verdi)}</text>
                    {/each}
                    {#each diagram.xStreker as x (x)}
                        <line x1={x} x2={x} y1={hoyde - topp - bunn} y2={hoyde - topp - bunn + 5} stroke="#767676" />
                    {/each}
                    {#each [{ akse: xAkse, klasse: "bred" }, { akse: xAkseSmal, klasse: "smal" }] as { akse, klasse } (klasse)}
                        <g class={klasse}>
                            {#each akse.etiketter as etikett, i (etikett.tekst)}
                                <text x={etikett.x} y={hoyde - topp - bunn + 28} text-anchor={etikett.x === 0 ? "start" : i === akse.etiketter.length - 1 ? "end" : "middle"}>{etikett.tekst}</text>
                            {/each}
                        </g>
                    {/each}
                    {#each diagram.linjer as linje, i (i)}
                        <path d={linje.d} fill="none" stroke={farger[i]} stroke-width="2" stroke-dasharray={streker[i]} stroke-linejoin="round" stroke-linecap="round" />
                        {#each linje.punkter as [x, y] (x)}
                            <circle cx={x} cy={y} r="4" fill={farger[i]} stroke="#fff" stroke-width="2" />
                        {/each}
                    {/each}
                </g>
            </svg>

            <p class="aksetittel" aria-hidden="true">{xAkse.tittel}</p>
            <figcaption>{fylke.navn}, {indikator.enhet}. {oppsummer(indikator.perioder, serier)}</figcaption>
        </figure>

        <details>
            <summary>Vis alle tallene i en tabell</summary>
            <table>
                <caption>{indikator.tittel}, {fylke.navn}, {indikator.enhet}</caption>
                <thead>
                    <tr>
                        <th scope="col">Periode</th>
                        {#each serier as serie (serie.navn)}
                            <th scope="col">{serie.navn}</th>
                        {/each}
                    </tr>
                </thead>
                <tbody>
                    {#each indikator.perioder as periode, p (periode)}
                        <tr>
                            <th scope="row">{periode}</th>
                            {#each serier as serie (serie.navn)}
                                <td>{formaterTall(serie.verdier[p])}</td>
                            {/each}
                        </tr>
                    {/each}
                </tbody>
            </table>
            <p class="merknad">– betyr at tallet mangler eller er skjult av personvernhensyn.</p>
        </details>

        <p class="kilde">
            Kilde: <a href={indikator.kildeUrl}>{indikator.kilde}</a>.
            Lisens: <a href={indikator.lisens.url}>{indikator.lisens.navn}</a>.
            {indikator.forbehold}
        </p>
    {/if}
</article>

<style>
    .indikator {
        width: 100%;
        max-width: 70rem;
        margin: 0;
        padding-bottom: 4rem;
        border-bottom: 1px solid #d9d9d9;
        font-size: 1.7rem;
        line-height: 1.5;
    }

    .lukket {
        padding-bottom: 0;
    }

    figure {
        margin: 0;
    }

    h2 {
        font-size: 2.4rem;
        font-weight: 400;
        margin: 0;
    }

    h2 button {
        display: flex;
        align-items: center;
        gap: 1rem;
        width: 100%;
        margin: 0;
        padding: 1.2rem 0.5rem;
        border: none;
        background: none;
        color: inherit;
        font-weight: inherit;
        text-align: left;
        cursor: pointer;
    }

    /* Hover og pil viser at overskriften kan klikkes. Fokusringen kommer fra global.css. */
    /* Lange ord som «spesialisthelsetjenesten» brytes heller enn å gi vannrett rulling (1.4.10). */
    .tittel {
        min-width: 0;
        overflow-wrap: anywhere;
        hyphens: auto;
    }

    h2 button:hover {
        background: #eaf2f8;
    }

    h2 button:hover .tittel {
        text-decoration: underline;
    }

    .pil {
        flex: none;
        color: #1f5f8b;
        transition: transform 0.15s;
    }

    [aria-expanded="true"] .pil {
        transform: rotate(90deg);
    }

    @media (prefers-reduced-motion: reduce) {
        .pil {
            transition: none;
        }
    }

    .tegnforklaring {
        flex-direction: row;
        justify-content: flex-start;
        font-size: 1.6rem;
        margin: 1.5rem 0 0.5rem;
        gap: 0.5rem 2rem;
    }

    .tegnforklaring li {
        padding: 0;
        display: flex;
        align-items: center;
        gap: 0.8rem;
    }

    .diagram {
        width: 100%;
        height: auto;
        font-size: 15px;
        fill: #595959;
    }

    /* Grafen skaleres ned på smale skjermer, så teksten i den gjøres større. */
    .smal {
        display: none;
    }

    @media (max-width: 600px) {
        .diagram {
            font-size: 26px;
        }

        .bred {
            display: none;
        }

        .smal {
            display: inline;
        }
    }

    .kilde a {
        text-decoration: underline;
    }

    .aksetittel {
        font-size: 1.5rem;
        color: #595959;
        text-align: center;
    }

    figcaption {
        margin: 1rem 0;
    }

    summary {
        cursor: pointer;
        color: rgb(0, 100, 200);
    }

    table {
        border-collapse: collapse;
        margin: 1rem 0;
    }

    caption {
        text-align: left;
        font-weight: 400;
        margin-bottom: 0.5rem;
    }

    th, td {
        padding: 0.4rem 1.2rem;
        border-bottom: 1px solid #d9d9d9;
        text-align: right;
    }

    th[scope="row"], thead th:first-child {
        text-align: left;
        font-weight: 400;
    }

    .merknad, .kilde {
        font-size: 1.5rem;
        color: #595959;
    }
</style>
