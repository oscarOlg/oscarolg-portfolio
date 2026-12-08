import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

/**
 * Cloudflare Workers adapter config (ADR 0007, free plan).
 * - R2 incremental cache: pages rendered once are stored and served from R2 (ISR, revalidate = 60).
 * - D1 tag cache: makes revalidatePath() from /admin work (prices, photos, locations show right away).
 * - Memory queue: background revalidation inside the worker (fine for this site's traffic).
 * - Cache interception: cached pages are served before Next.js loads, which keeps CPU per request low
 *   (the free plan allows 10 ms CPU per request).
 */
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  tagCache: d1NextTagCache,
  queue: memoryQueue,
  enableCacheInterception: true,
});
