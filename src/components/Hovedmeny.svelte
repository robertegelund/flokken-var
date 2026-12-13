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

    // Stien til hovedpunktet med åpen undermeny, eller null.
    let apen = null

    // Lukk når et klikk eller fokus havner utenfor undermenyen (WAI-ARIA disclosure-mønsteret).
    const lukkUtenfor = (event) => {
        if (apen && !event.target.closest?.(".undermeny")) apen = null
    }

    const lukkMedEscape = (event) => {
        if (event.key !== "Escape" || !apen) return
        event.target.closest?.(".undermeny")?.querySelector("button").focus()
        apen = null
    }

    const velgSide = (sti) => (event) => {
        apen = null
        lenkeKlikk(sti)(event)
    }
</script>

<svelte:window on:click={lukkUtenfor} on:focusin={lukkUtenfor} on:keydown={lukkMedEscape} />

{#each hovedmenyValg as menyvalg (menyvalg.sti)}
    <li class:undermeny={menyvalg.undersider}>
        <!-- "page" på selve siden, "true" når en av undersidene vises. -->
        <a
            href={menyvalg.sti}
            aria-current={$rute.path === menyvalg.sti ? "page" : gjeldendeSide === menyvalg.sti ? "true" : undefined}
            on:click={velgSide(menyvalg.sti)}
        >
            {menyvalg.tittel}
        </a>
        {#if menyvalg.undersider}
            <button
                type="button"
                class="vis-undersider"
                aria-expanded={apen === menyvalg.sti}
                aria-label="Undersider for {menyvalg.tittel}"
                on:click={() => apen = apen === menyvalg.sti ? null : menyvalg.sti}
            >
                <span aria-hidden="true">▾</span>
            </button>
            {#if apen === menyvalg.sti}
                <ul>
                    {#each menyvalg.undersider as underside (underside.sti)}
                        <li>
                            <a
                                href={underside.sti}
                                aria-current={$rute.path === underside.sti ? "page" : undefined}
                                on:click={velgSide(underside.sti)}
                            >
                                {underside.tittel}
                            </a>
                        </li>
                    {/each}
                </ul>
            {/if}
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

    .vis-undersider {
        min-width: 4.4rem;
        min-height: 4.4rem;
        vertical-align: middle;
    }

    /* Ingen understrek på pilknappen; fokus vises med omrisset fra global.css. */
    .vis-undersider:focus, .vis-undersider:hover {
        border-bottom-color: transparent;
    }

    .vis-undersider span {
        display: inline-block;
        transition: transform 0.15s ease;
    }

    .vis-undersider[aria-expanded="true"] span {
        transform: rotate(180deg);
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
