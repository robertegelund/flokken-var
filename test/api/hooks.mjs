import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"

const falsk = (navn) => new URL(`./fakes/${navn}`, import.meta.url).href

export async function resolve(specifier, context, nextResolve) {
    if (specifier === "@netlify/blobs") return { url: falsk("blobs.mjs"), shortCircuit: true }
    if (specifier.endsWith("/db/index.js") && context.parentURL?.includes("/netlify/functions/")) {
        return { url: falsk("db.mjs"), shortCircuit: true }
    }
    // TypeScript-importer skrives med .js, men filen heter .ts.
    if (specifier.startsWith(".") && specifier.endsWith(".js") && context.parentURL) {
        const js = new URL(specifier, context.parentURL)
        const ts = new URL(specifier.replace(/\.js$/, ".ts"), context.parentURL)
        if (!existsSync(fileURLToPath(js)) && existsSync(fileURLToPath(ts))) {
            return nextResolve(ts.href, context)
        }
    }
    return nextResolve(specifier, context)
}
