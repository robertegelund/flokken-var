<script>
	import Modal from "./Modal.svelte"
	export let flokkMedlemData

	let erSynlig = false
	$: navn = `${flokkMedlemData.fornavn} ${flokkMedlemData.etternavn}`
</script>

<article class="flokkmedlem">
	<button
		type="button"
		class="flokkmedlem-trigger"
		aria-haspopup="dialog"
		on:click={() => erSynlig = true}
	>
		<div class="flokkmedlem-container">
			{#if flokkMedlemData.bildeUrl}
				<img class="flokkmedlem-bilde" src={flokkMedlemData.bildeUrl} alt="Portrettbilde av {navn}">
			{:else}
				<!-- bildeUrl er valgfri i databasen: vis en tom sirkel i stedet for et brutt bilde -->
				<span class="flokkmedlem-bilde uten-bilde" aria-hidden="true"></span>
			{/if}
			<div class="flokkmedlem-info">
				<p class="flokkmedlem-navn">{navn}</p>
				<p class="flokkmedlem-tittel"><em>{flokkMedlemData.tittel}</em></p>
			</div>
		</div>
	</button>

	{#if erSynlig}
		<Modal tittel={navn} lukk={() => erSynlig = false}>
			<p><em>{flokkMedlemData.tittel}</em></p>
			<p>{flokkMedlemData.beskrivelse}</p>
		</Modal>
	{/if}
</article>

<style>
	.flokkmedlem-trigger {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: center;
		font-size: 2rem;
		border: none;
		background: transparent;
		margin: 0;
		padding: 0;
		color: inherit;
		text-align: inherit;
		font-family: inherit;
		cursor: pointer;
	}

	.flokkmedlem-container, .flokkmedlem-info {
		display: flex; flex-direction: column;
		align-items: center;
	}

	.flokkmedlem-navn {
		margin-bottom: 0.5rem;
	}

	.flokkmedlem-tittel {
		font-size: 1.5rem;
	}

    .flokkmedlem-bilde {
		width: clamp(14rem, 10rem + 10vw, 20rem);
		height: clamp(14rem, 10rem + 10vw, 20rem);
		object-fit: cover;
		border-radius: 50%;
		margin-bottom: 0.3rem;
	}

	.uten-bilde {
		display: block;
		background-color: #d9d9d9;
	}

</style>
