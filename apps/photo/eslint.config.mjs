import next from "@oscarolg/config/eslint/next";
import { defineConfig, globalIgnores } from "eslint/config";

// Generated output from the Cloudflare build (OpenNext/wrangler) and Lighthouse CI isn't our code.
export default defineConfig([...next, globalIgnores([".open-next/**", ".wrangler/**", ".lighthouseci/**"])]);
