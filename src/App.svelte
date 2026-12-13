<script>
	import { rute, naviger, settSokIUrl } from "./utils/router.js"
	import { finnSide } from "./sider.js"
	import Hovedmeny from "./components/Hovedmeny.svelte"

	$: ({ side, tittel, komponent } = finnSide($rute.path))
	$: document.title = `${tittel} – Flokken vår.`

	// Søket gjelder hele listen, så vi bytter til den når brukeren skriver, ikke når feltet
	// får fokus. Kontekstbytte ved fokus bryter WCAG 3.2.1 Ved fokus.
	const oppdaterSok = (event) => {
		if ($rute.path !== side.sti) naviger(side.sti, { erstatt: true, fokuser: false })
		settSokIUrl(event.currentTarget.value)
	}
</script>

<a href="#hovedinnhold" class="hopp-til-innhold">Hopp til hovedinnhold</a>

<div class="sr-only" role="status" aria-live="polite">{tittel}</div>

<!-- Forsiden har lenkene i selve innholdet og ingen meny. -->
{#if $rute.path !== "/"}
	<header>
		<nav aria-label="Hovedmeny">
			<ul>
				<Hovedmeny />
			</ul>
		</nav>
		{#if side?.sok}
			<search>
				<input value={$rute.sok} on:input={oppdaterSok} placeholder={side.sok} aria-label={side.sok}>
			</search>
		{/if}
	</header>
{/if}

<main>
	<svelte:component this={komponent} />
</main>

<style>
	.hopp-til-innhold {
		position: absolute;
		left: -9999px;
		top: 0;
		background: #fff;
		color: #000;
		padding: 1rem 1.5rem;
		z-index: 1000;
	}

	.hopp-til-innhold:focus {
		left: 1rem;
		top: 1rem;
	}
</style>
