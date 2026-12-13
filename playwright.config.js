import { defineConfig } from "@playwright/test"

// Nettlesertester mot en kjørende app, som standard dev-miljøet i Docker.
//   uu:  universell utforming (WCAG 2.1 AA)
//   e2e: hovedflytene fra start til slutt
export default defineConfig({
    projects: [
        { name: "uu", testDir: "uu" },
        { name: "e2e", testDir: "e2e" },
    ],
    reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
    use: {
        baseURL: process.env.BASE_URL ?? "http://localhost:8888",
        locale: "nb-NO",
        launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
        trace: "retain-on-failure",
        // Et steg som henger, feiler med navnet sitt i stedet for som tidsavbrudd for hele testen.
        actionTimeout: 10_000,
    },
})
