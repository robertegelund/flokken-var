<script>
    import FlokkHistorie from "./FlokkHistorie.svelte"
    export let valgteFlokkHistorier
    export let oppdaterHistorier
</script>

<section class="flokkhistorier-container">
    {#each valgteFlokkHistorier as historie (historie.id)}
        <FlokkHistorie
            historieID={historie.id}
            historieData={historie}
            {oppdaterHistorier}
        />
    {/each}
</section>

<style>
    .flokkhistorier-container {
        width: 100%; display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(25rem, 100%), 1fr) );
        gap: 3rem 10rem; margin-bottom: 8rem;
    }
</style>
