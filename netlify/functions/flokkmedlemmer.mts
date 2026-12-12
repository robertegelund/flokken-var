import type { Config, Context } from "@netlify/functions";
import { timingSafeEqual } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { flokkmedlemmer } from "../../db/schema.js";

// Skriving krever headeren x-admin-nokkel lik miljøvariabelen FLOKK_ADMIN_NOKKEL.
// Uten variabelen er skriving stengt for alle.
const erAdmin = (req: Request) => {
  const forventet = process.env.FLOKK_ADMIN_NOKKEL;
  const oppgitt = req.headers.get("x-admin-nokkel");
  if (!forventet || !oppgitt) return false;
  const a = Buffer.from(oppgitt);
  const b = Buffer.from(forventet);
  return a.length === b.length && timingSafeEqual(a, b);
};

// Admin-curated content, not user-submitted like stories - no delete
// endpoint here on purpose, and creation is gated behind the admin key above.
export default async (req: Request, context: Context) => {
  const id = context.params.id;
  // Ugyldig id (ikke et heltall i serial-området) ville gitt databasefeil og
  // 500; svar heller 404 slik som for en id som ikke finnes.
  if (id && !/^\d{1,9}$/.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  if (req.method === "GET") {
    if (id) {
      const [medlem] = await db.select().from(flokkmedlemmer).where(eq(flokkmedlemmer.id, Number(id)));
      if (!medlem) {
        return new Response("Not found", { status: 404 });
      }
      return Response.json(medlem);
    }

    const kategori = new URL(req.url).searchParams.get("kategori");
    const alleMedlemmer = kategori
      ? await db.select().from(flokkmedlemmer).where(eq(flokkmedlemmer.kategori, kategori)).orderBy(asc(flokkmedlemmer.id))
      : await db.select().from(flokkmedlemmer).orderBy(asc(flokkmedlemmer.id));

    return Response.json(alleMedlemmer);
  }

  if (req.method === "POST") {
    if (!req.headers.get("x-admin-nokkel")) {
      return new Response("Missing admin key", { status: 401 });
    }
    if (!erAdmin(req)) {
      return new Response("Forbidden", { status: 403 });
    }
    let body;
    try {
      body = await req.json();
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
    const { fornavn, etternavn, tittel, beskrivelse, bildeUrl, kategori } = body ?? {};

    if (!fornavn || !tittel || !beskrivelse || !kategori) {
      return new Response("fornavn, tittel, beskrivelse and kategori are required", { status: 400 });
    }
    if (kategori !== "fagfolk" && kategori !== "influensere") {
      return new Response("kategori must be 'fagfolk' or 'influensere'", { status: 400 });
    }

    const [medlem] = await db
      .insert(flokkmedlemmer)
      .values({
        fornavn,
        etternavn: etternavn || "",
        tittel,
        beskrivelse,
        bildeUrl: bildeUrl || null,
        kategori,
      })
      .returning();

    return Response.json(medlem, { status: 201 });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: ["/api/flokkmedlemmer", "/api/flokkmedlemmer/:id"],
};
