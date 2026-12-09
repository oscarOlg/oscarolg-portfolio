import type { LeadStatus } from "@oscarolg/db";

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "Nuevo",
  session_offered: "Sesión ofrecida",
  session_done: "Sesión hecha",
  booked: "Contrató",
  lost: "Perdido",
};

export const STATUS_STYLES: Record<LeadStatus, string> = {
  new: "bg-blue-100 text-blue-900",
  session_offered: "bg-amber-100 text-amber-900",
  session_done: "bg-violet-100 text-violet-900",
  booked: "bg-green-100 text-green-900",
  lost: "bg-neutral-200 text-neutral-700",
};

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Ciudad_Juarez",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function StatusBadge({ status }: { status: LeadStatus }) {
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}>{STATUS_LABELS[status]}</span>;
}
