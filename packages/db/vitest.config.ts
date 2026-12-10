import { defineConfig } from "vitest/config";

// Each test file boots its own in-process Postgres (PGlite) and runs every migration in `beforeAll`.
// That takes ~2 s locally but over 10 s (Vitest's default hook limit) on GitHub's smaller runners
// when several files start at once, which turned CI red after PR #23. Allow a minute.
export default defineConfig({
  test: {
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
