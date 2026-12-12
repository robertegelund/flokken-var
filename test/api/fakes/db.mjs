import { readdirSync, readFileSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"
import * as schema from "../../../db/schema.ts"

// Samme migrasjoner som produksjonen, kjørt i en database i minnet.
const klient = new PGlite()
const mappe = new URL("../../../netlify/database/migrations/", import.meta.url)
for (const migrasjon of readdirSync(mappe).sort()) {
    await klient.exec(readFileSync(new URL(`${migrasjon}/migration.sql`, mappe), "utf8"))
}

export const db = drizzle({ client: klient, schema })
