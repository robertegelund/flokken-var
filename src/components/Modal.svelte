<script>
    import { onMount } from "svelte"
    export let tittel, lukk

    // Native <dialog> med showModal(): fokusfelle, Escape, inert bakgrunn og at fokus
    // går tilbake til knappen som åpnet den, uten egen kode.
    let dialog
    onMount(() => dialog.showModal())
</script>

<!-- Klikk på bakteppet (selve dialog-elementet, utenfor innholdet) lukker. Tastatur har Escape og lukkeknappen. -->
<dialog bind:this={dialog} aria-label={tittel} on:close={lukk} on:click={(e) => e.target === dialog && dialog.close()}>
    <div class="innhold">
        <button type="button" on:click={() => dialog.close()} class="lukk" aria-label="Lukk">
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" />
            </svg>
        </button>
        <h2>{tittel}</h2>
        <slot />
    </div>
</dialog>

<style>
    dialog {
        width: min(92vw, 70rem);
        max-height: 88dvh;
        /* Litt over midten, slik at modalen ikke havner lavt på store skjermer. */
        margin: 6dvh auto auto;
        padding: 0;
        border: none;
        border-radius: 0.4rem;
        color: #333;
    }

    dialog::backdrop {
        background: rgba(0, 0, 0, 0.7);
    }

    .innhold {
        position: relative;
        padding: 6rem clamp(2rem, 1rem + 3vw, 4rem) 4rem;
        font-size: 1.8rem;
        line-height: 1.5;
    }

    .lukk {
        position: absolute;
        top: 1.2rem;
        right: 1.2rem;
        display: grid;
        place-items: center;
        width: 4.4rem;
        height: 4.4rem;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: 50%;
        background: #333;
        color: #fff;
        cursor: pointer;
    }

    .lukk:hover {
        background: #000;
    }

    h2 {
        font-size: 2.4rem;
        font-weight: 400;
        margin-bottom: 2rem;
    }
</style>
