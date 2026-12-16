"use client";
import { useActionState } from "react";
import { findLeadByCode } from "./actions";

/** Search box for the code at the end of the couple's WhatsApp message ("Código: #K7M2"). */
export function CodeSearch() {
  const [state, action, pending] = useActionState(findLeadByCode, {});
  return (
    <form action={action} className="mb-4 flex flex-col gap-1">
      <div className="flex gap-2">
        <label htmlFor="lead-code" className="sr-only">
          Código del lead
        </label>
        <input
          id="lead-code"
          name="code"
          placeholder="Código de WhatsApp, ej. K7M2"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="min-h-12 min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-base uppercase"
        />
        <button type="submit" disabled={pending} className="min-h-12 rounded-lg bg-ink px-4 font-medium text-paper disabled:opacity-60">
          Buscar
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
