import svelte from 'rollup-plugin-svelte';
import css from 'rollup-plugin-css-only';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import livereload from 'rollup-plugin-livereload';
import terser from '@rollup/plugin-terser';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { ruter, dokumenttittel } from './src/sider.js';

const production = !process.env.ROLLUP_WATCH;

export default {
	input: 'src/main.js',
	output: {
		sourcemap: true,
		format: 'iife',
		file: 'public/build/bundle.js'
	},
	plugins: [
		svelte({
			compilerOptions: {
				// Kjøretidssjekker i utvikling
				dev: !production
			}
		}),
		// CSS-en fra komponentene samles i public/build/bundle.css.
		css({ output: 'bundle.css' }),
		resolve({
			browser: true,
			dedupe: ['svelte'],
			exportConditions: ['browser']
		}),
		commonjs(),
		htmlSider(),
		// I utvikling: start sirv (npm run start) når første bygg er ferdig, og last siden på nytt ved endringer.
		!production && serve(),
		!production && livereload('public'),
		production && terser()
	],
	watch: {
		clearScreen: false
	}
};

// Lager en HTML-fil per side med egen tittel og beskrivelse, så de også når roboter som ikke kjører
// JavaScript (som forhåndsvisning av delte lenker), og sitemap.xml.
function htmlSider() {
	const nettsted = 'https://flokken-var.netlify.app';

	return {
		name: 'html-sider',
		writeBundle() {
			const mal = readFileSync('src/index.html', 'utf8');
			for (const [sti, { tittel, beskrivelse, api }] of ruter) {
				// crossorigin må være med for at fetch() skal bruke det forhåndslastede svaret.
				const preload = api ? `<link rel='preload' as='fetch' href='${api}' crossorigin>` : '';
				const verdier = { tittel: dokumenttittel(tittel), beskrivelse, url: nettsted + sti, preload };
				const fil = sti === '/' ? 'index' : `build/${sti.slice(1).replaceAll('/', '-')}`;
				writeFileSync(`public/${fil}.html`, mal.replace(/%(\w+)%/g, (_, navn) => verdier[navn]));
			}
			const urler = [...ruter.keys()].map((sti) => `<url><loc>${nettsted}${sti}</loc></url>`).join('');
			writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urler}</urlset>`);
		}
	};
}

function serve() {
	let started = false;

	return {
		writeBundle() {
			if (!started) {
				started = true;

				spawn('npm', ['run', 'start', '--', '--dev'], {
					stdio: ['ignore', 'inherit', 'inherit'],
					shell: true
				});
			}
		}
	};
}
