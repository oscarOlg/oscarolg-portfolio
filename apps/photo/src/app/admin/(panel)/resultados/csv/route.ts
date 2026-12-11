import { getDb } from "@oscarolg/db";
import { type NextRequest } from "next/server";
import { resultsToCsv } from "@/lib/admin/results";
import { isAdmin } from "@/lib/auth/server";
import { loadResults } from "../data";

// GET /admin/resultados/csv?desde=YYYY-MM-DD&hasta=YYYY-MM-DD → the same table as a spreadsheet.
export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return new Response("No autorizado", { status: 401 });
  // Only real dates (YYYY-MM-DD): they also go in the file name, which must be a safe header value.
  const day = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const desde = day(request.nextUrl.searchParams.get("desde"));
  const hasta = day(request.nextUrl.searchParams.get("hasta"));
  const { rows } = await loadResults(getDb(), desde, hasta);
  const name = `resultados${desde ? `-desde-${desde}` : ""}${hasta ? `-hasta-${hasta}` : ""}.csv`;
  return new Response(resultsToCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "no-store",
    },
  });
}
