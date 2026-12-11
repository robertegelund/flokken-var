# Flokken vår

Flokken vår er en webapp der folk kan lese og dele historier om livet og psykisk helse, og finne informasjon om fagfolk og influensere som jobber med temaet.

Live: <https://flokken-var.netlify.app/>

> Prototype. Historiene og personene er fiktive.

## Funksjoner

- **Historier** (`/historier`): les andres historier, publiser din egen med kategorier og valgfritt bilde (JPG, PNG eller WEBP, maks 5 MB), og søk i listen.
- **Fagfolk og influensere** (`/fagfolk`): oversikt over personer fra databasen, med kategorifilter og fritekstsøk.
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
| `/api/flokkmedlemmer[/:id]` | GET, POST | Fagfolk og influensere. `?kategori=fagfolk` eller `?kategori=influensere` filtrerer. |
| `/api/pictures[/:key]` | GET, POST, DELETE | Bildeopplasting til Netlify Blobs. |

## Kom i gang

Krever Node.js 22.12 eller nyere.

```bash
npm install
npm run dev      # bygger med Rollup i watch-modus
npm run start    # serverer public/ med sirv
```

**Usikkert:** `npm run dev` og `npm run start` serverer bare frontenden. API-et og databasen er Netlify-funksjoner, så for å kjøre hele appen lokalt trengs trolig [Netlify CLI](https://docs.netlify.com/cli/get-started/) (`netlify dev`) koblet til et Netlify-prosjekt. Dette er ikke testet.

Databaseskjemaet ligger i `db/schema.ts`. Nye migrasjoner lages med `npx drizzle-kit generate` og havner i `netlify/database/migrations/`.

## Prosjektstruktur

```
src/
  pages/        Velkommen, Historier, Flokken (fagfolk), SidenFinnesIkke
  components/   Hovedmeny, historie- og medlemskomponenter, HistorieSkjema
  utils/        ruter, API-kall og håndtering av slettenøkler
netlify/
  functions/    API (stories, flokkmedlemmer, pictures)
  database/     SQL-migrasjoner
db/             Drizzle-skjema og databaseklient
public/         index.html og global.css
```

## Kjente begrensninger

- Det finnes ingen brukerkontoer. Eierskap til en historie avgjøres bare av slettenøkkelen i nettleseren.
- Hvis bildet lastes opp, men lagringen av historien feiler, blir bildet liggende igjen i Netlify Blobs.
