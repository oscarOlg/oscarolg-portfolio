"use client";
import { useActionState } from "react";
import { type ManualLeadState, createManualLeadAction } from "../actions";

type Option = { value: string; label: string };
const field = "min-h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base";

export function ManualLeadForm({ sources, statuses }: { sources: Option[]; statuses: Option[] }) {
  const [state, action, pending] = useActionState<ManualLeadState, FormData>(createManualLeadAction, {});
  const v = state.values ?? {};
  return (
    <form action={action} className="flex flex-col gap-4 rounded-lg bg-white p-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm">¿De dónde llegó?</legend>
        <div className="flex flex-wrap gap-2">
          {sources.map((s) => (
            <label key={s.value} className="flex min-h-12 items-center gap-2 rounded-lg border border-neutral-300 px-3 has-checked:border-ink has-checked:bg-ink has-checked:text-paper">
              <input type="radio" name="source" value={s.value} defaultChecked={v.source === s.value} required className="sr-only" />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1 text-sm">
        Nombre
        <input name="name" required maxLength={120} defaultValue={v.name} autoComplete="off" className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Nombre de su pareja (opcional)
        <input name="partnerName" maxLength={120} defaultValue={v.partnerName} autoComplete="off" className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Teléfono (opcional)
        <input name="phone" type="tel" maxLength={40} defaultValue={v.phone} autoComplete="off" className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Fecha de la boda (opcional)
        <input name="weddingDate" type="date" defaultValue={v.weddingDate} className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Lugar (opcional)
        <input name="venue" maxLength={200} defaultValue={v.venue} className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Estado
        <select name="status" defaultValue={v.status ?? "nuevo"} className={field}>
          {statuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Notas (privadas, opcional)
        <textarea name="notes" rows={3} maxLength={5000} defaultValue={v.notes} className="rounded-lg border border-neutral-300 bg-white p-3 text-base" />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="min-h-12 self-start rounded-lg bg-ink px-4 font-medium text-paper disabled:opacity-60">
        {pending ? "Guardando…" : "Agregar lead"}
      </button>
    </form>
  );
}
