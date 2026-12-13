<script>
    import { rute, lenkeKlikk } from "../utils/router.js"

    // Hele menystrukturen. Nye undersider legges i `undersider` til sitt hovedpunkt.
    const hovedmenyValg = [
        { sti: "/", tittel: "Forside" },
        {
            sti: "/historier",
            tittel: "Historiene",
            undersider: [
                { sti: "/historier", tittel: "Flokkhistorier" },
                { sti: "/historier/del-din-historie", tittel: "Del din historie" }
            ]
        },
        { sti: "/fagfolk", tittel: "Fagfolk" },
        { sti: "/tall", tittel: "Tall" }
    ]

    $: gjeldendeSide = "/" + ($rute.path.split("/").filter(Boolean)[0] ?? "")

    const lukkMedEscape = (event) => {
        const apenUndermeny = event.key === "Escape" && event.target.closest?.(".undermeny[open]")
        if (!apenUndermeny) return
        apenUndermeny.open = false
        apenUndermeny.querySelector("summary").focus()
    }

    const velgUnderside = (sti) => (event) => {
        event.currentTarget.closest("details").open = false
        lenkeKlikk(sti)(event)
    }
</script>

<svelte:window on:keydown={lukkMedEscape} />

{#each hovedmenyValg as menyvalg (menyvalg.sti)}
    <li>
        {#if menyvalg.undersider}
            <details class="undermeny">
                <summary class:aktiv={gjeldendeSide === menyvalg.sti}>{menyvalg.tittel}</summary>
                <ul>
                    {#each menyvalg.undersider as underside (underside.sti)}
                        <li>
                            <a
                                href={underside.sti}
                                aria-current={$rute.path === underside.sti ? "page" : undefined}
                                on:click={velgUnderside(underside.sti)}
                            >
                                {underside.tittel}
                            </a>
                        </li>
                    {/each}
                </ul>
            </details>
        {:else}
            <a
                href={menyvalg.sti}
                aria-current={gjeldendeSide === menyvalg.sti ? "page" : undefined}
                on:click={lenkeKlikk(menyvalg.sti)}
            >
                {menyvalg.tittel}
            </a>
        {/if}
    </li>
{/each}

<style>
    .undermeny {
        position: relative;
    }

    summary {
        cursor: pointer;
        padding-bottom: 0.4rem;
        border-bottom: dotted 0.2rem transparent;
    }

    summary:hover, summary.aktiv {
        border-bottom-color: black;
    }

    summary:focus-visible {
        outline: 0.25rem solid #005fcc;
        outline-offset: 0.2rem;
    }

    .undermeny ul {
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        z-index: 200;
        flex-direction: column;
        margin: 0.5rem 0 0;
        padding: 1rem 0;
        background: #fff;
        border: 0.1rem solid #666;
        font-size: 0.8em;
        white-space: nowrap;
    }

    .undermeny li {
        padding: 0.4rem 1.5rem;
    }

    @media (max-width: 640px) {
        .undermeny ul {
            position: static;
            transform: none;
            border: none;
            padding: 0.5rem 0 0;
        }
    }
</style>
