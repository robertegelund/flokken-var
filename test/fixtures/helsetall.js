import { fileURLToPath } from "node:url"

// Faste testtall for /api/helsedata, så nettlesertestene ikke henter fra FHI og SSB.
// Verdiene er oppdiktet, men svaret har samme form som det ekte, med tall for hele landet og Oslo.
// Ekte tall sjekkes én gang i måneden av .github/workflows/helsedata.yml.
const fil = fileURLToPath(new URL("./helsedata.json", import.meta.url))

export const brukTesttall = (page) => page.route("**/api/helsedata", (rute) => rute.fulfill({ path: fil }))
