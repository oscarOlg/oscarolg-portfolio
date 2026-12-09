// Shared ESLint config for TypeScript packages (packages/*).
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  ...tseslint.configs.recommended,
  globalIgnores(["dist/**", "coverage/**"]),
]);
