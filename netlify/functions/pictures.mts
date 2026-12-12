import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

const tillatteFiltyper: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Samme grense som klienten (HistorieSkjema.svelte), som kan omgås.
const maksFilstorrelse = 5 * 1024 * 1024;

// Kalles kun etter at contentType er validert mot tillatteFiltyper.
const lagNokkel = (contentType: string) =>
  `${Date.now()}-${Math.random().toString(36).slice(2)}.${tillatteFiltyper[contentType]}`;

export default async (req: Request, context: Context) => {
  const store = getStore("pictures");
  const key = context.params.key;

  if (req.method === "POST") {
    const contentType = req.headers.get("content-type") || "";
    if (!tillatteFiltyper[contentType]) {
      return new Response("Only JPG, PNG or WEBP images are supported", { status: 400 });
    }

    const body = await req.arrayBuffer();
    if (body.byteLength > maksFilstorrelse) {
      return new Response("Image must be smaller than 5 MB", { status: 413 });
    }
    const nyNokkel = lagNokkel(contentType);
    await store.set(nyNokkel, body, { metadata: { contentType } });

    return Response.json({ key: nyNokkel, url: `/api/pictures/${nyNokkel}` }, { status: 201 });
  }

  // Ingen liste over alle bilder og ingen offentlig sletting: et bilde slettes bare
  // sammen med historien sin, som krever slettenøkkel (se stories.mts).
  if (req.method === "GET") {
    if (!key) {
      return new Response("Not found", { status: 404 });
    }

    const result = await store.getWithMetadata(key, { type: "arrayBuffer" });
    if (!result) {
      return new Response("Not found", { status: 404 });
    }

    const contentType = (result.metadata?.contentType as string) || "application/octet-stream";
    return new Response(result.data, { headers: { "content-type": contentType } });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: ["/api/pictures", "/api/pictures/:key"],
};
