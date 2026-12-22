<script>
	import { rute, naviger, settSokIUrl } from "./utils/router.js"
	import { finnSide, dokumenttittel } from "./sider.js"
	import { tick } from "svelte"
	import Hovedmeny from "./components/Hovedmeny.svelte"
	import Velkommen from "./pages/Velkommen.svelte"
	import Historier from "./pages/Historier.svelte"
	import Flokken from "./pages/Flokken.svelte"
	import Tall from "./pages/Tall.svelte"
	import SidenFinnesIkke from "./pages/SidenFinnesIkke.svelte"

	// Hovedsidens sti -> komponent. Undersider bruker komponenten til hovedsiden.
	const komponenter = { "/": Velkommen, "/historier": Historier, "/fagfolk": Flokken, "/tall": Tall }

	$: ({ side, tittel } = finnSide($rute.path))
	$: document.title = dokumenttittel(tittel)

	// Delingsknappen i mobilnettlesere kan bruke canonical, så den må følge med ved sidebytte.
	/** @type {HTMLLinkElement} */
	const canonical = document.querySelector("link[rel=canonical]")
	$: canonical.href = new URL($rute.path, canonical.href).href

	// Søket gjelder hele listen, så vi bytter til den når brukeren skriver, ikke når feltet
	// får fokus. Kontekstbytte ved fokus bryter WCAG 3.2.1 Ved fokus.
	const oppdaterSok = (event) => {
		if ($rute.path !== side.sti) naviger(side.sti, { erstatt: true, fokuser: false })
		settSokIUrl(event.currentTarget.value)
	}

	// Hamburgermenyen på små skjermer. Lukkes ved sidebytte og med Escape (fokus tilbake til knappen).
	let menyApen = false
	let menyknapp
	$: if ($rute.path) menyApen = false

	const lukkMedEscape = async (event) => {
		if (event.key !== "Escape" || !menyApen) return
		menyApen = false
		await tick()
		menyknapp.focus()
	}
</script>

<a href="#hovedinnhold" class="hopp-til-innhold">Hopp til hovedinnhold</a>

<div class="sr-only" role="status" aria-live="polite">{tittel}</div>

<!-- Forsiden har lenkene i selve innholdet og ingen meny. -->
{#if $rute.path !== "/"}
	<header>
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<nav aria-label="Hovedmeny" class:apen={menyApen} on:keydown={lukkMedEscape}>
			<button type="button" class="menyknapp" aria-expanded={menyApen} aria-controls="hovedmeny" bind:this={menyknapp} on:click={() => menyApen = !menyApen}>
				<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false">
					<path d={menyApen ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
				</svg>
				Meny
			</button>
			<ul id="hovedmeny">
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
	<svelte:component this={komponenter[side?.sti] ?? SidenFinnesIkke} />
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

	.menyknapp {
		display: none;
	}

	@media (max-width: 640px) {
		.menyknapp {
			display: flex;
			align-items: center;
			gap: 0.8rem;
			min-height: 4.4rem;
			margin: 1.2rem 1.2rem 0 auto;
			padding: 0 1.2rem;
			border: none;
			background: transparent;
			font-size: 2rem;
			cursor: pointer;
		}

		nav {
			align-self: stretch;
			align-items: stretch;
		}

		nav:not(.apen) ul {
			display: none;
		}

		/* Større tekst og trykkflater på minst 44 px når menyen er åpen. */
		nav ul {
			margin: 1rem 0 2rem;
			font-size: 2.6rem;
			row-gap: 0;
		}
	}
</style>
