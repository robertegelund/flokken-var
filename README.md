# Flokken vår

Flokken vår er en webapp der folk kan lese og dele historier om livet og psykisk helse, og finne informasjon om fagfolk som jobber med temaet.

Live: <https://flokken-var.netlify.app/>

> **Testversjon under arbeid.** Alle historier og fagfolk i appen er fiktive.

## Funksjoner

- **Historiene** (`/historier`): les andres historier og søk i listen. Under `/historier/del-din-historie` publiserer du din egen med kategorier og valgfritt bilde (JPG, PNG eller WEBP, maks 5 MB).
- **Fagfolk** (`/fagfolk`): oversikt over fagfolk fra databasen, med fritekstsøk.
- **Tall om psykisk helse** (`/tall`): 22 indikatorer fra FHI og SSB, ti for voksne, elleve for barn og unge og selvmord for alle aldre (blant annet ensomhet, psykiske plager, depressive symptomer, tilfredshet, søvn, mobbing, trivsel på skolen og bruk av fastlege, legevakt og spesialisthelsetjeneste), med fylkesvelger og nedtrekksliste for aldersgruppe. Velges et fylke, vises bare grafene som har tall for det fylket. Grafene er lukket til brukeren velger overskriften (eller «Åpne alle»), og det som er åpnet, forblir åpent når fylke eller aldersgruppe endres. Hver graf har tekstoppsummering, datatabell, kilde og lisens (FHI: NLOD 2.0, SSB: CC BY 4.0). Siden viser hjelpetelefoner.
- **Hovedmeny**: Forside, Historiene, Fagfolk og Tall. Undersider ligger under sitt hovedpunkt (feltet `undersider` i `src/sider.js`) og felles ut ved hover og tastaturfokus. Escape skjuler undermenyen.
- **Slette egen historie**: når du publiserer, lager serveren en hemmelig slettenøkkel som lagres i nettleserens `localStorage`. Du kan derfor bare slette historien fra samme nettleser. Det finnes ingen innlogging.
- **Tilgjengelighet**: hopp-til-innhold-lenke, fokus flyttes til innholdet ved sidebytte, og sidetittelen leses opp av skjermleser.

## Teknologi

| Del | Teknologi |
|---|---|
| Frontend | Svelte 5, bygget med Rollup 4, egen enkel klientruter (`src/utils/router.js`) |
| API | Netlify Functions (`netlify/functions/`) |
| Database | Netlify Database (PostgreSQL) med Drizzle ORM og drizzle-kit-migrasjoner |
| Bildelagring | Netlify Blobs |
| Hosting | Netlify (alle stier sendes til `index.html`, se `netlify.toml`) |

## API

| Endepunkt | Metoder | Beskrivelse |
|---|---|---|
| `/api/stories[/:id]` | GET, POST, DELETE | Historier. DELETE krever headeren `x-slettenokkel` og sletter også bildet. |
| `/api/flokkmedlemmer[/:id]` | GET, POST | Fagfolk. POST krever headeren `x-admin-nokkel` lik miljøvariabelen `FLOKK_ADMIN_NOKKEL`. Uten variabelen er POST stengt. |
| `/api/helsedata` | GET | Tallene til `/tall`. Lagres i Netlify Blobs og hentes på nytt fra FHI Statistikk og SSB PxWebApi når de er eldre enn 30 dager. Feiler hentingen, brukes de lagrede tallene. Svaret caches i CDN i et døgn. |
| `/api/pictures[/:key]` | GET, POST | Bildeopplasting til Netlify Blobs. Ingen liste og ingen sletting: bildet slettes sammen med historien. |

## Kom i gang

### Med Docker (anbefalt)

Krever Docker Desktop. Kjører hele appen lokalt (frontend, API, database og bildelagring) uten Netlify-konto:

```bash
docker compose up --build
```

Åpne <http://localhost:8888>. Endringer i `src/` bygges på nytt, og nettleseren oppdateres av seg selv. Ved oppstart installeres pakkene (bare når `package-lock.json` er endret), og migrasjonene i `netlify/database/migrations/` kjøres.

Pakker, lokal database (PGlite) og bilder ligger i Docker-volumene `flokken-var_node-modules` og `flokken-var_netlify-data` og overlever omstart. `docker compose down -v` sletter dem. Portene er bare tilgjengelige fra din egen maskin (`127.0.0.1`).

Bruker du VS Code, kan du åpne prosjektet i samme container med «Reopen in Container» (`.devcontainer/devcontainer.json`).

### Tester og CI

| Hva | Hvor | Kommando |
|---|---|---|
| Enhetstester og API-tester (`test/`). API-testene kaller funksjonene direkte med PGlite og Blobs i minnet, også feilkoder og tilgangskontroll | CI og lokalt | `npm test`, `npm run test:dekning` (minst 85 % linjer) |
| Komponenttester i jsdom (`test/komponenter/`, Vitest): historiekortet, historieskjemaet og ruteren | CI og lokalt | `npm run test:komponenter`, `npm run test:komponenter:dekning` (minst 90 % linjer i de testede komponentene) |
| Lint (ESLint) og typesjekk (tsc, svelte-check) | CI og lokalt | `npm run lint`, `npm run check` |
| Migrasjonene stemmer med `db/schema.ts` | CI og lokalt | `npm run check:migrasjoner` |
| Sårbarhetssjekk, produksjonsbygg og actionlint | CI | `npm audit`, `npm run build` |
| Røyktest av API-et mot dev-miljøet i Docker | CI | se `.github/workflows/ci.yml` |
| Universell utforming: axe (WCAG 2.1 A og AA), reflow i 320 px og tastatur (`uu/`) | CI og lokalt mot localhost:8888 | `npm run test:uu` |
| Ende-til-ende: del, finn, søk og slett historie, navigasjon (`e2e/`) | CI og lokalt mot localhost:8888 | `npm run test:e2e` |
| CodeQL (sikkerhetsanalyse) | GitHub (standardoppsett i repoinnstillingene) | |
| Visuell og manuell UU-vurdering (kontrast i bilder, skjermleser, forståelig tekst) | Lokalt eller i Deploy Preview | |

GitHub Actions kjører CI på pull requests mot master før merge, og kan startes for hånd på en gren under Actions (Run workflow). Når det finnes en PR, får den også en Netlify Deploy Preview med egen lenke. Previewen har sin egen databasegren, kopiert fra produksjon, så endringer der påvirker ikke produksjonsdatabasen.

### Uten Docker

Krever Node.js 22.13 eller nyere og [Netlify CLI](https://docs.netlify.com/cli/get-started/).

```bash
npm install
netlify db migrations apply
netlify dev --offline   # hele appen på http://localhost:8888
```

`npm run dev` og `npm run start` alene serverer bare frontenden, uten API og database.

Databaseskjemaet ligger i `db/schema.ts`. Nye migrasjoner lages med `npx drizzle-kit generate` og havner i `netlify/database/migrations/`.

## Prosjektstruktur

```
src/
  pages/        Velkommen, Historier, Flokken (fagfolk), Tall, SidenFinnesIkke
  components/   Hovedmeny, historie- og medlemskomponenter, HistorieSkjema
  utils/        ruter, API-kall og håndtering av slettenøkler
test/           enhets- og API-tester (node --test), komponenter/ med Vitest-tester
netlify/
  functions/    API (stories, flokkmedlemmer, pictures, helsedata)
  database/     SQL-migrasjoner
db/             Drizzle-skjema og databaseklient
public/         index.html og global.css
```

## Kjente begrensninger

- Det finnes ingen brukerkontoer. Eierskap til en historie avgjøres bare av slettenøkkelen i nettleseren.
- Hvis bildet lastes opp, men lagringen av historien feiler, blir bildet liggende igjen i Netlify Blobs.
- Lokalt (`netlify dev`, CLI 27.29.0) blir 403- og 404-svar fra API-et ikke riktige: CLI-en prøver da stier som `/api/stories/5.html` og kaller funksjonen på nytt. I produksjon og Deploy Previews virker feilkodene som de skal.
- UU- og E2E-testene for `/tall` bruker faste testtall (`test/fixtures/helsedata.json`). Ekte tall fra FHI og SSB sjekkes bare av workflowen «Ekte helsetall» (`.github/workflows/helsedata.yml`) den 1. hver måned, eller når den startes for hånd. Endrer kildene en tabell mellom to slike kjøringer, viser siden de sist lagrede tallene til feilen er rettet. Tabellnumre og dimensjoner står i `netlify/functions/helsedata.mts`.
