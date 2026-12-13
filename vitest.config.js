import { defineConfig } from "vitest/config"
import { svelte } from "@sveltejs/vite-plugin-svelte"
import { svelteTesting } from "@testing-library/svelte/vite"

// Komponenttester i jsdom. Enhets- og API-testene kjøres av node --test (npm run test:dekning),
// nettlesertestene av Playwright (playwright.config.js).
export default defineConfig({
    plugins: [svelte(), svelteTesting()],
    test: {
        include: ["test/komponenter/**/*.test.js"],
        environment: "jsdom",
        coverage: {
            provider: "v8",
            // Bare filene som har komponenttester. Sidene og de andre komponentene dekkes av
            // ende-til-ende-testene i Playwright.
            include: ["src/components/FlokkHistorie.svelte", "src/components/HistorieSkjema.svelte", "src/components/Indikator.svelte"],
            reporter: ["text"],
            thresholds: { lines: 90, branches: 75, functions: 90 },
        },
    },
})
