import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

/**
 * Cloudflare Workers adapter config (ADR 0007, free plan).
 * - KV incremental cache: pages rendered once are stored in Workers KV and served from there (ISR).
 *   KV, not R2: no payment method needed (Oscar, 2026-12-09, ADR 0007). Free plan: 1,000 writes/day,
 *   1 GB. Each production deploy writes ~24 entries (~4 MB); runtime refreshes write one per page.
 * - D1 tag cache: makes revalidatePath() from /admin work (prices, photos, locations show right away).
 * - Memory queue: background revalidation inside the worker (fine for this site's traffic).
 * - Cache interception: cached pages are served before Next.js loads, which keeps CPU per request low
 *   (the free plan allows 10 ms CPU per request).
 */
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: d1NextTagCache,
  queue: memoryQueue,
  enableCacheInterception: true,
});
