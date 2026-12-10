"use client";
import { useActionState } from "react";
import { type ManualLeadState, createManualLeadAction } from "../actions";

type Option = { value: string; label: string };
const field = "min-h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base";

/** Only where it came from and where it is: no names (ADR 0011). The lead gets a code to note in WhatsApp. */
export function ManualLeadForm({ sources, statuses }: { sources: Option[]; statuses: Option[] }) {
  const [state, action, pending] = useActionState<ManualLeadState, FormData>(createManualLeadAction, {});
  return (
    <form action={action} className="flex flex-col gap-4 rounded-lg bg-white p-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm">¿De dónde llegó?</legend>
        <div className="flex flex-wrap gap-2">
          {sources.map((s) => (
            <label
              key={s.value}
              className="flex min-h-12 items-center gap-2 rounded-lg border border-neutral-300 px-3 has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2"
            >
              <input type="radio" name="source" value={s.value} required className="sr-only" />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1 text-sm">
        Estado
        <select name="status" defaultValue="nuevo" className={field}>
          {statuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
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
