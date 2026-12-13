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
const LAGRINGSNOKKEL = "siste-v3";

export const FYLKER = [
  ["0", "Hele landet"], ["03", "Oslo"], ["31", "Østfold"], ["32", "Akershus"], ["33", "Buskerud"],
  ["34", "Innlandet"], ["39", "Vestfold"], ["40", "Telemark"], ["42", "Agder"], ["11", "Rogaland"],
  ["46", "Vestland"], ["15", "Møre og Romsdal"], ["50", "Trøndelag"], ["18", "Nordland"],
  ["55", "Troms"], ["56", "Finnmark"],
].map(([kode, navn]) => ({ kode, navn }));

const NLOD = { navn: "NLOD 2.0", url: "https://data.norge.no/nlod/no/2.0" };
const CC_BY = { navn: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/deed.no" };
const UNGDATA_FORBEHOLD = "Spørreundersøkelse blant elever på 8.–10. trinn. Ikke alle kommuner deltar hvert år. Lands- og fylkestallene er som regel gjennomsnitt for tre år. Andelen er standardisert for kjønn og klassetrinn.";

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

// En serie per kategori i én dimensjon, for eksempel kjønn eller alder: [dimensjon, { kode: navn }].
type Serier = [string, Record<string, string>];
const KJONN_VOKSNE: Serier = ["KJONN", { 0: "Alle", 1: "Menn", 2: "Kvinner" }];
const KJONN_UNGDOM: Serier = ["KJONN", { 0: "Alle", 1: "Gutter", 2: "Jenter" }];

// Lager rader i seriene sin rekkefølge, så samme serie får samme farge i alle diagrammene.
const tilRader = (rader: Record<string, string | number>[], [dim, navn]: Serier, geo: string, periode: string) => {
  const rekkefolge = Object.keys(navn);
  return rader
    .sort((a, b) => rekkefolge.indexOf(String(a[dim])) - rekkefolge.indexOf(String(b[dim])))
    .map((r) => ({ geo: String(r[geo] ?? "0"), periode: String(r[periode]), serie: navn[String(r[dim])], verdi: Number(r.verdi) }));
};
const alder = (...grupper: string[]): Serier =>
  ["ALDER", Object.fromEntries(grupper.map((g) => [g, `${g.replace("_", "–")} år`]))];

// Standardiserte tall (MEIS) per fylke fra FHI sine folkehelsetabeller.
const fhiFylker = async (tabell: number, faste: Record<string, string[]>, serier: Serier) =>
  tilRader(await fhi("nokkel", tabell, {
    GEO: FYLKER.map((f) => f.kode), KJONN: ["0"], MEASURE_TYPE: ["MEIS"], ...faste, [serier[0]]: Object.keys(serier[1]),
  }), serier, "GEO", "AAR");

const ungdom = { ALDER: ["1_6"], SOES: ["0"] };

const npr = async (tabell: number, tjeneste: string, serie: string) =>
  (await fhi("npr", tabell, { PERIODE: ["3"], TJENESTEOMRADE: [tjeneste], AKTOR: ["3"], BOSTED: ["9000"], MEASURE_TYPE: ["ANT_PAS"] }))
    .map((r) => ({ geo: "0", periode: String(r.AAR), serie, verdi: Number(r.verdi) }));

// Spørring mot SSB: faste koder per dimensjon, alle år. Region gir tall per fylke, ellers bare hele landet.
const ssb = async (tabell: string, faste: Record<string, string>, serier: Serier) => {
  const koder = { ...faste, [serier[0]]: Object.keys(serier[1]).join(","), Tid: "*" };
  const sporring = new URLSearchParams({ lang: "no", outputFormat: "json-stat2" });
  for (const [d, k] of Object.entries(koder)) sporring.set(`valueCodes[${d}]`, k);
  return tilRader(await hentJson(`${SSB}/tables/${tabell}/data?${sporring}`), serier, "Region", "Tid");
};
const SSB_KJONN: Serier = ["Kjonn", KJONN_VOKSNE[1]];

const SSB_LIVSKVALITET = "Livskvalitetsundersøkelsen, Statistisk sentralbyrå";
const SSB_LEVEKAR = "Levekårsundersøkelsen om helse, Statistisk sentralbyrå (tabell 04432)";
const BARE_LANDET = "Finnes bare for hele landet.";
const fhiKilde = (data: string) => ({
  kilde: `Folkehelsestatistikk fra Helsedirektoratet, med data fra ${data}, via FHI Statistikk`,
  kildeUrl: "https://statistikk.fhi.no/", lisens: NLOD,
});
const ungdata = { ...fhiKilde("Ungdata (NOVA, OsloMet)"), enhet: "prosent", forbehold: UNGDATA_FORBEHOLD };
const elevundersokelsen = {
  ...fhiKilde("Elevundersøkelsen (Utdanningsdirektoratet)"), enhet: "prosent",
  forbehold: "Spørreundersøkelse. Årstallet er året skoleåret startet: 2025 betyr skoleåret 2025/26. Andelen er standardisert for kjønn.",
};
const ssbKilde = (navn: string, tabell: string) => ({
  kilde: `${navn} (tabell ${tabell})`, kildeUrl: `https://www.ssb.no/statbank/table/${tabell}`, lisens: CC_BY,
});
const primaer = {
  enhet: "per 1 000", ...fhiKilde("Kommunalt pasient- og brukerregister (KPR)"),
  forbehold: "Viser kontakt med helsetjenesten, ikke hvor mange som har plager. Hver person telles én gang per år. Standardisert for alderssammensetning.",
};
const spesialist = {
  enhet: "per 1 000", ...fhiKilde("Norsk pasientregister (NPR)"),
  forbehold: "Viser bruk av helsetjenesten, ikke hvor mange som har lidelser. Hver person telles én gang per år. Standardisert for alder og kjønn.",
};
const selvmord = {
  enhet: "per 100 000", ...fhiKilde("Dødsårsaksregisteret"),
  forbehold: "Gjennomsnitt for femårsperioder, standardisert for alderssammensetning. Små fylker kan ha store tilfeldige svingninger, og noen tall er skjult.",
};
const helsevern = {
  beskrivelse: "Antall pasienter i psykisk helsevern i spesialisthelsetjenesten per år.",
  enhet: "pasienter",
  kilde: "Norsk pasientregister, Folkehelseinstituttet",
  kildeUrl: "https://statistikk.fhi.no/", lisens: NLOD,
  forbehold: `Antall, ikke andel av befolkningen. Flere pasienter kan bety bedre tilgang like gjerne som mer sykdom. ${BARE_LANDET}`,
};
const PSYKISKE_PLAGER = { KODEGRUPPE: ["P01_P29ogP70_P99"] };
const PSYKISKE_LIDELSER = { KODEGRUPPE: ["F00_F99"] };

const INDIKATORER = [
  // Voksne
  {
    id: "tilfredshet-voksne", aldersgruppe: "voksne",
    tittel: "Tilfredshet med livet blant voksne",
    beskrivelse: "Gjennomsnittlig svar på «Alt i alt, hvor fornøyd er du med livet ditt for tiden?» på en skala fra 0 til 10, personer 18 år og eldre.",
    enhet: "skår (0–10)", ...ssbKilde(SSB_LIVSKVALITET, "13762"),
    forbehold: `Spørreundersøkelse. ${BARE_LANDET}`,
    hent: () => ssb("13762", { Tilfredshet: "01", Alder: "18+", ContentsCode: "Gjsn" }, SSB_KJONN),
  },
  {
    id: "tilfredshet-psykisk-helse", aldersgruppe: "voksne",
    tittel: "Tilfredshet med egen psykisk helse blant voksne",
    beskrivelse: "Gjennomsnittlig svar på hvor fornøyd man er med sin egen psykiske helse, på en skala fra 0 til 10, personer 18 år og eldre.",
    enhet: "skår (0–10)", ...ssbKilde(SSB_LIVSKVALITET, "13762"),
    forbehold: `Spørreundersøkelse. ${BARE_LANDET}`,
    hent: () => ssb("13762", { Tilfredshet: "03", Alder: "18+", ContentsCode: "Gjsn" }, SSB_KJONN),
  },
  {
    id: "ensomhet-voksne", aldersgruppe: "voksne",
    tittel: "Ensomhet blant voksne",
    beskrivelse: "Andel personer 18 år og eldre som er ganske eller veldig mye plaget av ensomhet.",
    enhet: "prosent", ...ssbKilde(SSB_LIVSKVALITET, "14621"),
    forbehold: "Spørreundersøkelse. Fylkene ble endret i 2024, så Østfold, Akershus, Buskerud, Vestfold, Telemark, Troms og Finnmark har bare tall fra 2024.",
    hent: () => ssb("14621", { Region: FYLKER.map((f) => f.kode).join(",") }, ["ContentsCode", { Ensomhet01: "Alle" }]),
  },
  {
    id: "negative-folelser", aldersgruppe: "voksne",
    tittel: "Overvekt av negative følelser blant voksne",
    beskrivelse: "Andel personer 18 år og eldre som oftere har hatt negative enn positive følelser, ut fra spørsmål om hvor ofte de har hatt ulike følelser.",
    enhet: "prosent", ...ssbKilde(SSB_LIVSKVALITET, "13800"),
    forbehold: `Spørreundersøkelse. ${BARE_LANDET}`,
    hent: () => ssb("13800", { Alder: "18+", ContentsCode: "AndelNeg" }, SSB_KJONN),
  },
  {
    id: "psykiske-plager-voksne", aldersgruppe: "voksne",
    tittel: "Psykiske plager blant voksne",
    beskrivelse: "Andel personer 16 år og eldre med gjennomsnittsskår på 2,0 eller mer på HSCL-5, fem spørsmål om symptomer på angst og depresjon.",
    enhet: "prosent", kilde: SSB_LEVEKAR, kildeUrl: "https://www.ssb.no/statbank/table/04432", lisens: CC_BY,
    forbehold: `Spørreundersøkelse med bare tre målinger: 2015, 2019 og 2025. ${BARE_LANDET}`,
    hent: () => ssb("04432", { Symptomer2: "36", Alder: "999", ContentsCode: "Symptomer" }, SSB_KJONN),
  },
  {
    id: "depressive-symptomer-voksne", aldersgruppe: "voksne",
    tittel: "Depressive symptomer blant voksne",
    beskrivelse: "Andel personer 16 år og eldre med moderate til omfattende depressive symptomer de siste 14 dagene.",
    enhet: "prosent", kilde: SSB_LEVEKAR, kildeUrl: "https://www.ssb.no/statbank/table/04432", lisens: CC_BY,
    forbehold: `Spørreundersøkelse med bare tre målinger: 2015, 2019 og 2025. ${BARE_LANDET}`,
    hent: () => ssb("04432", { Symptomer2: "27", Alder: "999", ContentsCode: "Symptomer" }, SSB_KJONN),
  },
  {
    id: "primaerhelse-voksne", aldersgruppe: "voksne",
    tittel: "Psykiske plager hos fastlege og legevakt, voksne",
    beskrivelse: "Antall personer per 1 000 innbyggere som har vært i kontakt med fastlege, legevakt, fysioterapeut eller kiropraktor for psykiske symptomer eller lidelser i løpet av året.",
    ...primaer,
    hent: () => fhiFylker(370, PSYKISKE_PLAGER, alder("25_44", "45_74")),
  },
  {
    id: "spesialist-voksne", aldersgruppe: "voksne",
    tittel: "Psykiske lidelser i spesialisthelsetjenesten, voksne",
    beskrivelse: "Antall pasienter per 1 000 innbyggere med dag- eller døgnopphold i spesialisthelsetjenesten for en psykisk lidelse (ICD-10 F00–F99) i løpet av året.",
    ...spesialist,
    hent: () => fhiFylker(699, PSYKISKE_LIDELSER, alder("25_44", "45_74")),
  },
  { id: "psykisk-helsevern-voksne", aldersgruppe: "voksne", tittel: "Pasienter i psykisk helsevern for voksne", ...helsevern, hent: () => npr(518, "2", "Pasienter") },
  {
    id: "selvmord-voksne", aldersgruppe: "voksne",
    tittel: "Selvmord blant voksne etter alder",
    beskrivelse: "Antall selvmord per 100 000 innbyggere per år, i femårsperioder.",
    ...selvmord,
    hent: () => fhiFylker(344, { AARSAK: ["SELVMORD"] }, alder("25_44", "45_74")),
  },
  // Barn og unge
  {
    id: "depressive-symptomer", aldersgruppe: "barn",
    tittel: "Depressive symptomer blant ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som er plaget av depressive symptomer.",
    ...ungdata,
    hent: () => fhiFylker(339, { ...ungdom, DEPRESJON: ["Ja"] }, KJONN_UNGDOM),
  },
  {
    id: "ensomhet", aldersgruppe: "barn",
    tittel: "Ensomhet blant ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som er ganske eller veldig mye plaget av ensomhet.",
    ...ungdata,
    hent: () => fhiFylker(348, { ...ungdom, NIVA_PLAGET: ["ganske_veldigmyeplaget"] }, KJONN_UNGDOM),
  },
  {
    id: "sovnproblemer", aldersgruppe: "barn",
    tittel: "Søvnproblemer blant ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som er ganske eller veldig mye plaget av søvnproblemer.",
    ...ungdata,
    hent: () => fhiFylker(391, { ...ungdom, NIVA_PLAGET: ["ganske_veldigmyeplaget"] }, KJONN_UNGDOM),
  },
  {
    id: "livskvalitet-ungdom", aldersgruppe: "barn",
    tittel: "Høy livskvalitet blant ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som svarer 8–10 på en skala fra 0 til 10 om hvor fornøyde de er med livet.",
    ...ungdata,
    hent: () => fhiFylker(373, { ...ungdom, LIVSKVALITET: ["8_10"] }, KJONN_UNGDOM),
  },
  {
    id: "fornoyd-med-helsa", aldersgruppe: "barn",
    tittel: "Fornøyd med egen helse, ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som er litt eller svært fornøyd med helsa si.",
    ...ungdata,
    hent: () => fhiFylker(349, { ...ungdom, FORNOYDHET: ["LittellerSvaertFornoyd"] }, KJONN_UNGDOM),
  },
  {
    id: "fortrolig-venn", aldersgruppe: "barn",
    tittel: "Har en fortrolig venn, ungdom",
    beskrivelse: "Andel elever på 8.–10. trinn som svarer ja på om de har minst én venn de kan stole fullstendig på og betro seg til om alt mulig.",
    ...ungdata,
    hent: () => fhiFylker(354, { ...ungdom, HARVENN: ["Jatrorellerheltsikker"] }, KJONN_UNGDOM),
  },
  {
    id: "mobbing", aldersgruppe: "barn",
    tittel: "Mobbing på skolen",
    beskrivelse: "Andel elever på 7. og 10. trinn som er blitt mobbet av andre elever på skolen 2–3 ganger i måneden eller oftere de siste månedene.",
    ...elevundersokelsen,
    hent: () => fhiFylker(378, { SPM_ID: ["479"] }, ["TRINN", { 7: "7. trinn", 10: "10. trinn" }]),
  },
  {
    id: "trivsel-skole", aldersgruppe: "barn",
    tittel: "Trivsel på skolen",
    beskrivelse: "Andel elever på 7. og 10. trinn som svarer at de trives godt eller svært godt på skolen.",
    ...elevundersokelsen,
    // Før 2013 er årstallet året skoleåret sluttet, så de årene utelates for å unngå forveksling.
    hent: async () => (await fhiFylker(397, { SPM_ID: ["307"] }, ["TRINN", { 7: "7. trinn", 10: "10. trinn" }]))
      .filter((r) => r.periode >= "2013"),
  },
  {
    id: "primaerhelse-barn", aldersgruppe: "barn",
    tittel: "Psykiske plager hos fastlege og legevakt, barn og unge",
    beskrivelse: "Antall barn og unge per 1 000 innbyggere i aldersgruppen som har vært i kontakt med fastlege, legevakt, fysioterapeut eller kiropraktor for psykiske symptomer eller lidelser i løpet av året.",
    ...primaer,
    hent: () => fhiFylker(370, PSYKISKE_PLAGER, alder("0_14", "15_24")),
  },
  {
    id: "spesialist-barn", aldersgruppe: "barn",
    tittel: "Psykiske lidelser i spesialisthelsetjenesten, barn og unge",
    beskrivelse: "Antall pasienter per 1 000 innbyggere i aldersgruppen med dag- eller døgnopphold i spesialisthelsetjenesten for en psykisk lidelse (ICD-10 F00–F99) i løpet av året.",
    ...spesialist,
    hent: () => fhiFylker(699, PSYKISKE_LIDELSER, alder("0_14", "15_24")),
  },
  { id: "psykisk-helsevern-barn", aldersgruppe: "barn", tittel: "Pasienter i psykisk helsevern for barn og unge", ...helsevern, hent: () => npr(464, "3", "Pasienter") },
  // Alle aldre
  {
    id: "selvmord", aldersgruppe: "alle",
    tittel: "Selvmord",
    beskrivelse: "Antall selvmord per 100 000 innbyggere per år, i femårsperioder.",
    ...selvmord,
    hent: () => fhiFylker(344, { ALDER: ["0_120"], AARSAK: ["SELVMORD"] }, KJONN_VOKSNE),
  },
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
