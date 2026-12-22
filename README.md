# Flokken vår

Flokken vår er en webapp der folk kan lese og dele historier om livet og psykisk helse, og finne informasjon om fagfolk som jobber med temaet.

Live: <https://flokken-var.netlify.app/>

> **Testversjon under arbeid.** Alle historier og fagfolk i appen er fiktive.

## Funksjoner

- **Historiene** (`/historier`): les andres historier og søk i listen. Under `/historier/del-din-historie` publiserer du din egen med kategorier og valgfritt bilde (JPG, PNG eller WEBP, maks 5 MB).
- **Fagfolkene** (`/fagfolk`): oversikt over fagfolk fra databasen, med fritekstsøk.
- **Tall om psykisk helse** (`/tall`): 22 indikatorer fra FHI og SSB for voksne, barn og unge, med valg av fylke og aldersgruppe. Hver graf har tekstoppsummering, datatabell, kilde og lisens. Siden viser hjelpetelefoner.
- **Hovedmeny**: Forsiden, Historiene, Fagfolkene og Tallene. Undersider ligger under sitt hovedpunkt (feltet `undersider` i `src/sider.js`) og felles ut ved hover og tastaturfokus. Escape skjuler undermenyen.
- **Slette egen historie**: når du publiserer, lager serveren en hemmelig slettenøkkel som lagres i nettleserens `localStorage`. Du kan derfor bare slette historien fra samme nettleser. Det finnes ingen innlogging.
- **Tilgjengelighet**: hopp-til-innhold-lenke, fokus flyttes til innholdet ved sidebytte, og sidetittelen leses opp av skjermleser.

## Kom i gang

### Med Docker (anbefalt)

Krever Docker Desktop. Kjører hele appen lokalt (frontend, API, database og bildelagring) uten Netlify-konto:

```bash
docker compose up --build
```

Åpne <http://localhost:8888>. Endringer i `src/` bygges på nytt, og nettleseren oppdateres av seg selv. Ved oppstart installeres pakkene (bare når `package-lock.json` er endret), og migrasjonene i `netlify/database/migrations/` kjøres.

Pakker, lokal database (PGlite) og bilder ligger i Docker-volumene `flokken-var_node-modules` og `flokken-var_netlify-data` og overlever omstart. `docker compose down -v` sletter dem. Portene er bare tilgjengelige fra din egen maskin (`127.0.0.1`). Portene er faste, 8888 (appen) og 35729 (livereload), og kolliderer ikke med de andre lokale prosjektene (psych-finder 5173, 8000 og 5432, foreign-aid-kit 5174).

Bruker du VS Code, kan du åpne prosjektet i samme container med «Reopen in Container» (`.devcontainer/devcontainer.json`).

### Uten Docker

Krever Node.js 22.13 eller nyere (kravet til Netlify CLI) og [Netlify CLI](https://docs.netlify.com/cli/get-started/).

```bash
npm install
netlify db migrations apply
netlify dev --offline   # hele appen på http://localhost:8888
```

`npm run dev` og `npm run start` alene serverer bare frontenden, uten API og database.

Databaseskjemaet ligger i `db/schema.ts`. Nye migrasjoner lages med `npx drizzle-kit generate` og havner i `netlify/database/migrations/`.

## Teknologi

| Del | Teknologi |
|---|---|
| Frontend | Svelte 5, bygget med Rollup 4, egen enkel klientruter (`src/utils/router.js`) |
| API | Netlify Functions (`netlify/functions/`) |
| Database | Netlify Database (PostgreSQL) med Drizzle ORM og drizzle-kit-migrasjoner |
| Bildelagring | Netlify Blobs |
| Hosting | Netlify (hver side har sin HTML-fil fra bygget, se `netlify.toml`) |

## Prosjektstruktur

```
src/
  sider.js      alle sider og menystrukturen (undersider under hovedpunktet)
  pages/        Velkommen, Historier, Flokken (fagfolk), Tall, SidenFinnesIkke
  components/   Hovedmeny, historie- og medlemskomponenter, HistorieSkjema, Indikator (graf)
  utils/        ruter, API-kall og håndtering av slettenøkler
netlify/
  functions/    API (stories, flokkmedlemmer, pictures, helsedata)
  database/     SQL-migrasjoner
db/             Drizzle-skjema og databaseklient
public/         global.css, robots.txt og bilder (index.html, sitemap.xml og build/ lages av bygget)
test/           enhets- og API-tester (node --test), komponenter/ (Vitest), fixtures/ (faste helsetall)
uu/             tester for universell utforming (Playwright og axe)
e2e/            ende-til-ende-tester (Playwright)
.github/        workflows: CI og «Ekte helsetall»
```

## Testing og CI

| Hva | Hvor | Kommando |
|---|---|---|
| Enhetstester og API-tester (`test/`). API-testene kaller funksjonene direkte med PGlite og Blobs i minnet, også feilkoder og tilgangskontroll | CI og lokalt | `npm test`, `npm run test:dekning` (minst 85 % linjer) |
| Komponenttester i jsdom (`test/komponenter/`, Vitest): historiekortet, historieskjemaet, grafene, menyen og ruteren | CI og lokalt | `npm run test:komponenter`, `npm run test:komponenter:dekning` (minst 90 % linjer i de testede komponentene) |
| Lint (ESLint) og typesjekk (tsc, svelte-check) | CI og lokalt | `npm run lint`, `npm run check` |
| Migrasjonene stemmer med `db/schema.ts` | CI og lokalt | `npm run check:migrasjoner` |
| Sårbarhetssjekk, produksjonsbygg og actionlint | CI | `npm audit`, `npm run build` |
| Røyktest av API-et mot dev-miljøet i Docker | CI | se `.github/workflows/ci.yml` |
| Universell utforming: axe (WCAG 2.1 A og AA), reflow i 320 px og tastatur (`uu/`) | CI og lokalt mot localhost:8888 | `npm run test:uu` |
| Ende-til-ende: del, finn, søk og slett historie, navigasjon (`e2e/`) | CI og lokalt mot localhost:8888 | `npm run test:e2e` |
| CodeQL (sikkerhetsanalyse) | GitHub (standardoppsett i repoinnstillingene) | |
| Visuell og manuell UU-vurdering (kontrast i bilder, skjermleser, forståelig tekst) | Lokalt eller i Deploy Preview | |

GitHub Actions kjører CI ved push til master og på pull requests mot master før merge, og kan startes for hånd på en gren under Actions (Run workflow). Når det finnes en PR, får den også en Netlify Deploy Preview med egen lenke. Previewen har sin egen databasegren, kopiert fra produksjon, så endringer der påvirker ikke produksjonsdatabasen.

## API

| Endepunkt | Metoder | Beskrivelse |
|---|---|---|
| `/api/stories[/:id]` | GET, POST, DELETE | Historier. DELETE krever headeren `x-slettenokkel` og sletter også bildet. |
| `/api/flokkmedlemmer[/:id]` | GET, POST | Fagfolk. POST krever headeren `x-admin-nokkel` lik miljøvariabelen `FLOKK_ADMIN_NOKKEL`. Uten variabelen er POST stengt. |
| `/api/helsedata` | GET | Tallene til `/tall`. Lagres i Netlify Blobs og hentes på nytt fra FHI Statistikk og SSB PxWebApi når de er eldre enn 30 dager. Feiler hentingen, brukes de lagrede tallene. Svaret caches i CDN i et døgn. |
| `/api/pictures[/:key]` | GET, POST | Bildeopplasting til Netlify Blobs. Ingen liste og ingen sletting: bildet slettes sammen med historien. |

## Arbeidsflyt

Hver endring får sin egen gren fra `master` og går inn via en pull request, der CI og Deploy Preview kjører (se over). Netlify kjører databasemigrasjonene automatisk ved produksjonsdeploy, så en migrasjon som sletter data, kan ikke angres etter merge.

## Kjente begrensninger

- Det finnes ingen brukerkontoer. Eierskap til en historie avgjøres bare av slettenøkkelen i nettleseren.
- Hvis bildet lastes opp, men lagringen av historien feiler, blir bildet liggende igjen i Netlify Blobs.
- Lokalt (`netlify dev`, sist sett med CLI 27.29.0 i desember 2026) blir 403- og 404-svar fra API-et ikke riktige: CLI-en prøver da stier som `/api/stories/5.html` og kaller funksjonen på nytt. I produksjon og Deploy Previews virker feilkodene som de skal.
- UU- og E2E-testene for `/tall` bruker faste testtall (`test/fixtures/helsedata.json`). Ekte tall fra FHI og SSB sjekkes bare av workflowen «Ekte helsetall» (`.github/workflows/helsedata.yml`) den 1. hver måned, eller når den startes for hånd. Endrer kildene en tabell mellom to slike kjøringer, viser siden de sist lagrede tallene til feilen er rettet. Tabellnumre og dimensjoner står i `netlify/functions/helsedata.mts`.

## Lisens og gjenbruk

Koden er opphavsrettslig beskyttet, og alle rettigheter er forbeholdt (se [LICENSE](LICENSE)). Den kan ikke kopieres, endres eller gjenbrukes uten skriftlig tillatelse. Fordi repoet er offentlig, gir [GitHubs vilkår](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#5-license-grant-to-other-users) andre brukere rett til å se og forke det på GitHub, men ikke til annen bruk.

Tallene på `/tall` er ikke omfattet av dette og følger kildenes lisenser: FHI Statistikk under [NLOD 2.0](https://data.norge.no/nlod/no/2.0) og SSB under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.no).
