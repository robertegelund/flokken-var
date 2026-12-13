import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

// Tall om psykisk helse fra FHI og SSB. Tallene lagres i Netlify Blobs og hentes
// på nytt fra kildene først når de er eldre enn 30 dager. Kildene oppdateres
// stort sett årlig. Feiler hentingen, brukes de lagrede tallene videre.
// Bare faste adresser kalles, og klienten sender ingen parametere.

const FHI = "https://statistikk-data.fhi.no/api/open/v1";
const SSB = "https://data.ssb.no/api/pxwebapi/v2";
const MAKS_ALDER_MS = 30 * 24 * 60 * 60 * 1000;
const TIDSAVBRUDD_MS = 8000;
// Ny nøkkel når formatet på svaret endres, så gamle lagrede tall ikke brukes.
const LAGRINGSNOKKEL = "siste-v2";

export const FYLKER = [
  ["0", "Hele landet"], ["03", "Oslo"], ["31", "Østfold"], ["32", "Akershus"], ["33", "Buskerud"],
  ["34", "Innlandet"], ["39", "Vestfold"], ["40", "Telemark"], ["42", "Agder"], ["11", "Rogaland"],
  ["46", "Vestland"], ["15", "Møre og Romsdal"], ["50", "Trøndelag"], ["18", "Nordland"],
  ["55", "Troms"], ["56", "Finnmark"],
].map(([kode, navn]) => ({ kode, navn }));

const NLOD = { navn: "NLOD 2.0", url: "https://data.norge.no/nlod/no/2.0" };
const CC_BY = { navn: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/deed.no" };
const UNGDATA = "Folkehelsestatistikk fra Helsedirektoratet, med data fra Ungdata (NOVA, OsloMet), via FHI Statistikk";
const UNGDATA_FORBEHOLD = "Spørreundersøkelse blant elever på 8.–10. trinn. Ikke alle kommuner deltar hvert år. Andelen er standardisert.";

type Rad = { geo: string; periode: string; serie: string; verdi: number };
type JsonStat = {
  class: string;
  id: string[];
  size: number[];
  dimension: Record<string, { category: { index: string[] | Record<string, number> } }>;
  value: (number | string | null)[] | Record<string, number | string | null>;
};

// Gjør om et JSON-stat2-datasett til rader med én kategorikode per dimensjon.
export const lesJsonStat = (ds: JsonStat) => {
  if (ds?.class !== "dataset" || !Array.isArray(ds.id)) throw new Error("Ikke et JSON-stat2-datasett");
  const koder = ds.id.map((d) => {
    const index = ds.dimension[d].category.index;
    return Array.isArray(index) ? index : Object.keys(index).sort((a, b) => index[a] - index[b]);
  });
  const rader: Record<string, string | number>[] = [];
  for (const [i, verdi] of Object.entries(ds.value)) {
    // Manglende tall er null eller et symbol som "..", og hoppes over.
    if (typeof verdi !== "number") continue;
    if (!Number.isFinite(verdi)) throw new Error("Ugyldig tallverdi");
    const rad: Record<string, string | number> = { verdi };
    let rest = Number(i);
    for (let d = ds.id.length - 1; d >= 0; d--) {
      rad[ds.id[d]] = koder[d][rest % ds.size[d]];
      rest = Math.floor(rest / ds.size[d]);
    }
    rader.push(rad);
  }
  return rader;
};

const hentJson = async (url: string, body?: object) => {
  const svar = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : {},
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(TIDSAVBRUDD_MS),
  });
  if (!svar.ok) throw new Error(`${url} svarte ${svar.status}`);
  return lesJsonStat(await svar.json());
};

// Spørring mot FHI: faste kategorier per dimensjon, alle perioder.
const fhi = (kilde: string, tabell: number, faste: Record<string, string[]>) =>
  hentJson(`${FHI}/${kilde}/Table/${tabell}/data`, {
    dimensions: [
      { code: "AAR", filter: "all", values: ["*"] },
      ...Object.entries(faste).map(([code, values]) => ({ code, filter: "item", values })),
    ],
    response: { format: "json-stat2" },
  });

const kjonn = (alle: string, kvinner: string, menn: string): Record<string, string> => ({ 0: alle, 2: kvinner, 1: menn });

const fhiFylker = async (tabell: number, faste: Record<string, string[]>, navn: Record<string, string>) =>
  (await fhi("nokkel", tabell, { GEO: FYLKER.map((f) => f.kode), KJONN: ["0", "2", "1"], MEASURE_TYPE: ["MEIS"], ...faste }))
    .map((r) => ({ geo: String(r.GEO), periode: String(r.AAR), serie: navn[String(r.KJONN)], verdi: Number(r.verdi) }));

const ungdom = { ALDER: ["1_6"], SOES: ["0"] };

const npr = async (tabell: number, tjeneste: string, serie: string) =>
  (await fhi("npr", tabell, { PERIODE: ["3"], TJENESTEOMRADE: [tjeneste], AKTOR: ["3"], BOSTED: ["9000"], MEASURE_TYPE: ["ANT_PAS"] }))
    .map((r) => ({ geo: "0", periode: String(r.AAR), serie, verdi: Number(r.verdi) }));

const ssbTilfredshet = async () => {
  const sporring = new URLSearchParams({
    lang: "no",
    outputFormat: "json-stat2",
    "valueCodes[Tilfredshet]": "01",
    "valueCodes[Kjonn]": "0,2,1",
    "valueCodes[Alder]": "18+",
    "valueCodes[ContentsCode]": "Gjsn",
    "valueCodes[Tid]": "*",
  });
  const navn = kjonn("Alle", "Kvinner", "Menn");
  return (await hentJson(`${SSB}/tables/13762/data?${sporring}`))
    .map((r) => ({ geo: "0", periode: String(r.Tid), serie: navn[String(r.Kjonn)], verdi: Number(r.verdi) }));
};

const INDIKATORER = [
  {
    id: "depressive-symptomer",
    aldersgruppe: "barn",
    tittel: "Depressive symptomer blant ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som er plaget av depressive symptomer.",
    enhet: "prosent",
    kilde: UNGDATA, kildeUrl: "https://statistikk.fhi.no/", lisens: NLOD,
    forbehold: UNGDATA_FORBEHOLD,
    hent: () => fhiFylker(339, { ...ungdom, DEPRESJON: ["Ja"] }, kjonn("Alle", "Jenter", "Gutter")),
  },
  {
    id: "ensomhet",
    aldersgruppe: "barn",
    tittel: "Ensomhet blant ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som er ganske eller veldig mye plaget av ensomhet.",
    enhet: "prosent",
    kilde: UNGDATA, kildeUrl: "https://statistikk.fhi.no/", lisens: NLOD,
    forbehold: UNGDATA_FORBEHOLD,
    hent: () => fhiFylker(348, { ...ungdom, NIVA_PLAGET: ["ganske_veldigmyeplaget"] }, kjonn("Alle", "Jenter", "Gutter")),
  },
  {
    id: "livskvalitet-ungdom",
    aldersgruppe: "barn",
    tittel: "Høy livskvalitet blant ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som svarer 8–10 på en skala fra 0 til 10 om hvor fornøyde de er med livet.",
    enhet: "prosent",
    kilde: UNGDATA, kildeUrl: "https://statistikk.fhi.no/", lisens: NLOD,
    forbehold: UNGDATA_FORBEHOLD,
    hent: () => fhiFylker(373, { ...ungdom, LIVSKVALITET: ["8_10"] }, kjonn("Alle", "Jenter", "Gutter")),
  },
  {
    id: "tilfredshet-voksne",
    aldersgruppe: "voksne",
    tittel: "Tilfredshet med livet blant voksne",
    beskrivelse: "Gjennomsnittlig svar på «Alt i alt, hvor fornøyd er du med livet ditt for tiden?» på en skala fra 0 til 10, personer 18 år og eldre.",
    enhet: "skår (0–10)",
    kilde: "Livskvalitetsundersøkelsen, Statistisk sentralbyrå (tabell 13762)",
    kildeUrl: "https://www.ssb.no/statbank/table/13762", lisens: CC_BY,
    forbehold: "Spørreundersøkelse. Finnes bare for hele landet.",
    hent: ssbTilfredshet,
  },
  {
    id: "selvmord",
    aldersgruppe: "alle",
    tittel: "Selvmord",
    beskrivelse: "Antall selvmord per 100 000 innbyggere per år, i femårsperioder.",
    enhet: "per 100 000",
    kilde: "Folkehelsestatistikk fra Helsedirektoratet, med data fra Dødsårsaksregisteret, via FHI Statistikk",
    kildeUrl: "https://statistikk.fhi.no/", lisens: NLOD,
    forbehold: "Gjennomsnitt for femårsperioder, standardisert for alderssammensetning. Små fylker kan ha store tilfeldige svingninger.",
    hent: () => fhiFylker(344, { ALDER: ["0_120"], AARSAK: ["SELVMORD"] }, kjonn("Alle", "Kvinner", "Menn")),
  },
  ...[
    { id: "psykisk-helsevern-voksne", aldersgruppe: "voksne", tittel: "Pasienter i psykisk helsevern for voksne", tabell: 518, tjeneste: "2" },
    { id: "psykisk-helsevern-barn", aldersgruppe: "barn", tittel: "Pasienter i psykisk helsevern for barn og unge", tabell: 464, tjeneste: "3" },
  ].map(({ tabell, tjeneste, ...indikator }) => ({
    ...indikator,
    beskrivelse: "Antall pasienter i psykisk helsevern i spesialisthelsetjenesten per år.",
    enhet: "pasienter",
    kilde: "Norsk pasientregister, Folkehelseinstituttet",
    kildeUrl: "https://statistikk.fhi.no/", lisens: NLOD,
    forbehold: "Antall, ikke andel av befolkningen. Flere pasienter kan bety bedre tilgang like gjerne som mer sykdom. Finnes bare for hele landet.",
    hent: () => npr(tabell, tjeneste, "Pasienter"),
  })),
];

// "2012_2012" blir "2012", "2021_2025" blir "2021–2025".
export const periodeNavn = (kode: string) => {
  const [fra, til] = kode.split("_");
  return !til || fra === til ? fra : `${fra}–${til}`;
};

// Samler radene til perioder og serier per geografi, med null der tall mangler.
export const tilSerier = (rader: Rad[]) => {
  if (rader.length === 0) throw new Error("Ingen tall");
  const perioder = [...new Set(rader.map((r) => r.periode))].sort();
  const plass = new Map(perioder.map((p, i) => [p, i]));
  const serier: Record<string, { navn: string; verdier: (number | null)[] }[]> = {};
  for (const { geo, periode, serie, verdi } of rader) {
    serier[geo] ??= [];
    let s = serier[geo].find((x) => x.navn === serie);
    if (!s) serier[geo].push((s = { navn: serie, verdier: perioder.map(() => null) }));
    s.verdier[plass.get(periode)!] = verdi;
  }
  return { perioder: perioder.map(periodeNavn), serier };
};

const hentFraKildene = async () => ({
  hentet: new Date().toISOString(),
  fylker: FYLKER,
  indikatorer: await Promise.all(
    INDIKATORER.map(async ({ hent, ...indikator }) => ({ ...indikator, ...tilSerier(await hent()) })),
  ),
});

const svar = (data: object) =>
  Response.json(data, {
    headers: {
      "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control": "public, durable, s-maxage=86400, stale-while-revalidate=86400",
    },
  });

export default async (req: Request) => {
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });

  const store = getStore("helsedata");
  const lagret = await store.get(LAGRINGSNOKKEL, { type: "json" });
  if (lagret && Date.now() - Date.parse(lagret.hentet) < MAKS_ALDER_MS) return svar(lagret);

  try {
    const nye = await hentFraKildene();
    await store.setJSON(LAGRINGSNOKKEL, nye);
    return svar(nye);
  } catch (feil) {
    console.error("Kunne ikke hente helsedata:", feil);
    if (lagret) return svar(lagret);
    return new Response("Tallene er ikke tilgjengelige akkurat nå", { status: 502 });
  }
};

export const config: Config = {
  path: "/api/helsedata",
};
