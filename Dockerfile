# Lokalt utviklingsmiljø: netlify dev kjører frontend, funksjoner, database (PGlite) og Blobs lokalt.
FROM denoland/deno:bin-2.5.6@sha256:2f5f9d651af33c337767c423a340f76df35e35ff8ff4734210237b9c6fed94c7 AS deno

FROM node:22.24.0-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070
# ipv4first: den lokale databasen lytter på "localhost", som ellers kan bli ::1 mens klienten kobler til 127.0.0.1.
ENV NETLIFY_TELEMETRY_DISABLED=1 CHOKIDAR_USEPOLLING=true NODE_OPTIONS=--dns-result-order=ipv4first
RUN npm install -g netlify-cli@27.29.0 && npm cache clean --force
# netlify dev krever Deno selv uten Edge Functions.
COPY --from=deno /deno /usr/local/bin/deno
USER node
WORKDIR /home/node/app
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci && npm cache clean --force && mkdir .netlify
COPY --chown=node:node . .
EXPOSE 8888 35729
CMD ["sh", "-c", "netlify db migrations apply && exec netlify dev --offline --no-open"]
