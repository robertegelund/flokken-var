# Utviklingsmiljø: netlify dev kjører frontend, funksjoner, database (PGlite) og Blobs lokalt.
# Kildekode og node_modules monteres inn av compose.yaml, så imaget inneholder bare verktøyene.
FROM denoland/deno:bin-2.5.6@sha256:2f5f9d651af33c337767c423a340f76df35e35ff8ff4734210237b9c6fed94c7 AS deno

FROM node:22.24.0-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070
# Polling: filendringer fra Windows-mapper når ikke fram til containeren ellers.
# ipv4first: den lokale databasen lytter på "localhost", som ellers kan bli ::1 mens klienten kobler til 127.0.0.1.
ENV CHOKIDAR_USEPOLLING=true NODE_OPTIONS=--dns-result-order=ipv4first
RUN npm install -g netlify-cli@27.29.0 && npm cache clean --force
# netlify dev krever Deno selv uten Edge Functions.
COPY --from=deno /deno /usr/local/bin/deno
USER node
WORKDIR /home/node/app
# Mappene finnes på forhånd slik at volumene eies av node-brukeren, ikke root.
RUN mkdir node_modules .netlify
EXPOSE 8888 35729
# npm ci bare når package-lock.json er nyere enn installasjonen i volumet.
CMD ["sh", "-c", "[ node_modules/.package-lock.json -nt package-lock.json ] || npm ci --no-audit --no-fund && netlify db migrations apply && exec netlify dev --offline --no-open"]
