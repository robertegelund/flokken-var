import js from "@eslint/js"
import svelte from "eslint-plugin-svelte"
import tseslint from "typescript-eslint"
import globals from "globals"

export default tseslint.config(
    { ignores: ["public/build/", "playwright-report/", "test-results/", ".netlify/"] },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    ...svelte.configs.recommended,
    {
        languageOptions: { globals: { ...globals.browser, ...globals.node } },
    },
    {
        files: ["**/*.svelte"],
        languageOptions: { parserOptions: { parser: tseslint.parser } },
    },
)
