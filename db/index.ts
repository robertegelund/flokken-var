import { drizzle } from "drizzle-orm/netlify-db";

// Fra drizzle-orm 1.0.0-rc er `schema`-valget fjernet (det gjaldt kun det gamle
// relasjons-API-et `db.query`, som ikke brukes her). Tabellene importeres
// direkte fra ./schema.js der de brukes.
export const db = drizzle();
