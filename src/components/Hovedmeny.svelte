<script>
    import { rute, lenkeKlikk } from "../utils/router.js"
    import { sider, finnSide } from "../sider.js"

    $: gjeldendeSide = finnSide($rute.path).side?.sti

    // Undermenyen vises ved hover og fokus (CSS). Escape skjuler den til musen
    // eller fokuset forlater den (WCAG 1.4.13 Innhold ved hover eller fokus).
    let skjult = false

    const skjulMedEscape = (event) => {
        if (event.key !== "Escape") return
        skjult = true
        // Fokus i en skjult underside ville vært usynlig, så flytt det til hovedpunktet.
        event.target.closest?.(".undermeny")?.querySelector("a").focus()
    }

    const visIgjenUtenfor = (event) => {
        if (skjult && !event.target.closest?.(".undermeny")) skjult = false
    }
</script>

<svelte:window on:keydown={skjulMedEscape} on:mouseover={visIgjenUtenfor} on:focusin={visIgjenUtenfor} />

{#each sider as menyvalg (menyvalg.sti)}
    <li class:undermeny={menyvalg.undersider} class:skjult>
        <!-- "page" på selve siden, "true" når en av undersidene vises. -->
        <a
            href={menyvalg.sti}
            aria-current={$rute.path === menyvalg.sti ? "page" : gjeldendeSide === menyvalg.sti ? "true" : undefined}
            on:click={lenkeKlikk(menyvalg.sti)}
        >
            {menyvalg.tittel}
        </a>
        {#if menyvalg.undersider}
            <ul>
                {#each menyvalg.undersider as underside (underside.sti)}
                    <li>
                        <a
                            href={underside.sti}
                            aria-current={$rute.path === underside.sti ? "page" : undefined}
                            on:click={lenkeKlikk(underside.sti)}
                        >
                            {underside.tittel}
                        </a>
                    </li>
                {/each}
            </ul>
        {/if}
    </li>
{/each}

<style>
    .undermeny {
        position: relative;
        white-space: nowrap;
    }

    a[aria-current="true"] {
        border-bottom-color: black;
    }

    /* Skjult, men lenkene kan fortsatt nås med Tab og skjermleser. */
    .undermeny ul {
        position: absolute;
        top: 100%;
        left: 50%;
        z-index: 200;
        flex-direction: column;
        row-gap: 0.4rem;
        margin: 0;
        padding: 1rem 0;
        background: #fff;
        font-size: 0.6em;
        opacity: 0;
        pointer-events: none;
        transform: translate(-50%, -0.8rem);
        transition: opacity 0.18s ease, transform 0.18s ease;
    }

    .undermeny:hover ul, .undermeny:focus-within ul {
        opacity: 1;
        pointer-events: auto;
        transform: translate(-50%, 0);
    }

    .undermeny.skjult ul {
        opacity: 0;
        pointer-events: none;
    }

    .undermeny li {
        padding: 0.3rem 1.5rem;
    }

    /* Mobil og berøringsskjerm har ikke hover: vis undersidene fast under hovedpunktet. */
    @media (max-width: 640px), (hover: none) {
        .undermeny ul, .undermeny.skjult ul, .undermeny:hover ul, .undermeny:focus-within ul {
            position: static;
            opacity: 1;
            pointer-events: auto;
            transform: none;
            padding: 0.6rem 0 0;
        }
    }

    /* Hamburgermenyen på mobil: større undersider og trykkflater på minst 44 px. */
    @media (max-width: 640px) {
        .undermeny ul {
            font-size: 0.75em;
        }

        li, .undermeny li {
            padding: 0;
        }

        a {
            min-height: 4.4rem;
            padding-top: 0.6rem;
        }
    }

    /* Nettbrett: hold hovedpunktene på linje selv om Historiene blir høyere. */
    @media (min-width: 641px) and (hover: none) {
        :global(nav > ul) {
            align-items: flex-start;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .undermeny ul {
            transition: none;
        }
    }
</style>
