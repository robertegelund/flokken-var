// Lastes med --import før testene. Lar Netlify-funksjonene kjøre direkte i Node:
// databasen byttes med PGlite i minnet og Blobs med et lager i minnet.
import { register } from "node:module"
register("./hooks.mjs", import.meta.url)
