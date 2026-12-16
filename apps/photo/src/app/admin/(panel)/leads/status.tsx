import type { LeadStatus } from "@oscarolg/db";

// Same names as Oscar's WhatsApp labels (docs/marketing/results-dashboard.md).
export const STATUS_LABELS: Record<LeadStatus, string> = {
  nuevo: "Nuevo",
  felicitado: "Felicitado",
  llamada_agendada: "Llamada agendada",
  sesion_agendada: "Sesión agendada",
  sesion_hecha: "Sesión hecha",
  fotos_entregadas: "Fotos entregadas",
  apartado: "Apartado",
  perdido: "Perdido",
  no_seleccionado: "No seleccionado",
};

export const STATUS_STYLES: Record<LeadStatus, string> = {
  nuevo: "bg-blue-100 text-blue-900",
  felicitado: "bg-sky-100 text-sky-900",
  llamada_agendada: "bg-amber-100 text-amber-900",
  sesion_agendada: "bg-orange-100 text-orange-900",
  sesion_hecha: "bg-violet-100 text-violet-900",
  fotos_entregadas: "bg-fuchsia-100 text-fuchsia-900",
  apartado: "bg-green-100 text-green-900",
  perdido: "bg-neutral-200 text-neutral-700",
  no_seleccionado: "bg-neutral-100 text-neutral-600",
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
