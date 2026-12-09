# @oscarolg/config

Shared TypeScript and ESLint presets.

- `tsconfig.json` → `"extends": "@oscarolg/config/typescript/nextjs.json"` (apps) or `.../library.json` (packages)
- `eslint.config.mjs` → `export { default } from "@oscarolg/config/eslint/next";` (apps) or `.../eslint/base` (packages)

Tailwind design tokens live in `@oscarolg/ui` (`@oscarolg/ui/styles.css`), not here.
