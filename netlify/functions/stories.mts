import type { Config, Context } from "@netlify/functions";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { stories } from "../../db/schema.js";

// Public projection: excludes createdBy, which holds a server-generated
// delete secret (see below) and must never be exposed to readers.
const offentligeFelter = {
  id: stories.id,
  title: stories.title,
  content: stories.content,
  categories: stories.categories,
  imageUrl: stories.imageUrl,
  imageDescription: stories.imageDescription,
  publishedAt: stories.publishedAt,
};

// Bare bilder lastet opp til /api/pictures. En ekstern adresse ville latt avsenderen se
// IP-adressen til alle som leser historien.
const bildePrefix = "/api/pictures/";
const egetBilde = /^\/api\/pictures\/[\w.-]+$/;

export default async (req: Request, context: Context) => {
  const id = context.params.id;
  // Ugyldig id (ikke et heltall i serial-området) ville gitt databasefeil og
  // 500; svar heller 404 slik som for en id som ikke finnes.
  if (id && !/^\d{1,9}$/.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  if (req.method === "GET") {
    if (id) {
      const [story] = await db.select(offentligeFelter).from(stories).where(eq(stories.id, Number(id)));
      if (!story) {
        return new Response("Not found", { status: 404 });
      }
      return Response.json(story);
    }

    const allStories = await db.select(offentligeFelter).from(stories).orderBy(desc(stories.publishedAt));
    return Response.json(allStories);
  }

  if (req.method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
    // Tekstfelt som ikke er strenger, behandles som tomme, og alt trimmes,
    // slik at feil type gir 400 i stedet for databasefeil (500).
    const tekst = (verdi: unknown) => (typeof verdi === "string" ? verdi.trim() : "");
    const title = tekst(body?.title);
    const content = tekst(body?.content);
    const categories = Array.isArray(body?.categories) ? body.categories.map(tekst).filter(Boolean) : [];
    const imageUrl = tekst(body?.imageUrl);
    const imageDescription = tekst(body?.imageDescription);

    if (!title || !content || categories.length === 0) {
      return new Response("title, content and categories are required", { status: 400 });
    }
    if (imageUrl && !egetBilde.test(imageUrl)) {
      return new Response("imageUrl must be an uploaded picture", { status: 400 });
    }

    // Generated server-side, never trusted from the client: this is the only
    // credential that authorizes deleting the story later (see DELETE below).
    const slettenokkel = randomUUID();

    const [story] = await db
      .insert(stories)
      .values({
        title,
        content,
        categories,
        imageUrl: imageUrl || null,
        imageDescription: imageDescription || null,
        createdBy: slettenokkel,
      })
      .returning(offentligeFelter);

    return Response.json({ ...story, slettenokkel }, { status: 201 });
  }

  if (req.method === "DELETE") {
    if (!id) {
      return new Response("Story id is required", { status: 400 });
    }

    const slettenokkel = req.headers.get("x-slettenokkel");
    if (!slettenokkel) {
      return new Response("Missing delete key", { status: 401 });
    }

    const [story] = await db
      .select({ createdBy: stories.createdBy, imageUrl: stories.imageUrl })
      .from(stories)
      .where(eq(stories.id, Number(id)));
    if (!story) {
      return new Response("Not found", { status: 404 });
    }
    const a = Buffer.from(slettenokkel);
    const b = Buffer.from(story.createdBy ?? "");
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return new Response("Forbidden", { status: 403 });
    }

    await db.delete(stories).where(eq(stories.id, Number(id)));

    // Slett også bildet, ellers blir det liggende igjen i Blobs. Feiler det,
    // er historien likevel slettet.
    if (story.imageUrl?.startsWith(bildePrefix)) {
      try {
        await getStore("pictures").delete(story.imageUrl.slice(bildePrefix.length));
      } catch (error) {
        console.error(error);
      }
    }
    return new Response(null, { status: 204 });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: ["/api/stories", "/api/stories/:id"],
};
