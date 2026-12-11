import { getDb } from "@oscarolg/db";
import { type NextRequest } from "next/server";
import { loadResults } from "@/app/admin/(panel)/resultados/data";

// Read-only results for the monthly report session (docs/marketing/results-dashboard.md).
// GET /api/admin/resultados?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
// Header: Authorization: Bearer <RESULTS_API_TOKEN>. Off (404) while the token isn't set.
// Only totals per campaign/source: no names, phones or other personal data.

/** Compares two strings in constant time (same length check leaks only the length). */
function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}

export async function GET(request: NextRequest) {
  const token = process.env.RESULTS_API_TOKEN;
  if (!token || token.length < 32) return new Response("Not found", { status: 404 });
  const auth = request.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ") || !sameSecret(auth.slice(7), token)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const desde = request.nextUrl.searchParams.get("desde");
  const hasta = request.nextUrl.searchParams.get("hasta");
  const { rows } = await loadResults(getDb(), desde, hasta);
  return Response.json(
    { desde: desde ?? null, hasta: hasta ?? null, generatedAt: new Date().toISOString(), rows },
    { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } },
  );
}
