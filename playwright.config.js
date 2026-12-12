import { defineConfig } from "@playwright/test"

// UU-tester (WCAG 2.1 AA) mot en kjørende app, som standard dev-miljøet i Docker.
export default defineConfig({
    testDir: "uu",
    reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
    use: {
        baseURL: process.env.BASE_URL ?? "http://localhost:8888",
        locale: "nb-NO",
        launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
        trace: "retain-on-failure",
    },
})
