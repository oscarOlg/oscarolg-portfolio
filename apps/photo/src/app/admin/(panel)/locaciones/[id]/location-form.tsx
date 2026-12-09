"use client";
import type { Location } from "@oscarolg/db";
import { useActionState } from "react";
import { saveLocation } from "../actions";

const input = "min-h-12 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base";

export function LocationForm({ location: l, categories }: { location: Location; categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveLocation, null);
  const errors = state?.errors ?? {};
  return (
    // key: after a save the page re-renders with the saved row (new updatedAt), so the form is rebuilt
    // with the saved values. Without it, React resets the fields to the values first loaded, and
    // drop-downs would show (and could re-save) the old choice.
    <form key={new Date(l.updatedAt).getTime()} action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={l.id} />
      <Field label="Nombre" error={errors.name}>
        <input name="name" defaultValue={l.name} required className={input} />
      </Field>
      <Field label="Categoría">
        <select name="category" defaultValue={l.category} className={input}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Enlace de Google Maps" error={errors.mapsUrl}>
        <input name="mapsUrl" type="url" inputMode="url" defaultValue={l.mapsUrl} className={input} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Costo">
          <select name="cost" defaultValue={l.cost ?? ""} className={input}>
            <option value="">Sin indicar</option>
            <option value="free">Gratis</option>
            <option value="paid_or_permit">Con costo o permiso</option>
          </select>
        </Field>
        <Field label="Mejor hora">
          <select name="bestTime" defaultValue={l.bestTime ?? ""} className={input}>
            <option value="">Sin indicar</option>
            <option value="morning">Mañana</option>
            <option value="midday">Mediodía</option>
            <option value="sunset">Atardecer</option>
            <option value="any">Cualquier hora</option>
          </select>
        </Field>
      </div>
      <Field label="Nota (español)">
        <textarea name="noteEs" rows={2} defaultValue={l.noteEs ?? ""} className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-base" />
      </Field>
      <Field label="Nota (inglés)">
        <textarea name="noteEn" rows={2} defaultValue={l.noteEn ?? ""} className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-base" />
      </Field>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="visible" defaultChecked={l.visible} className="size-5" />
        <span>Mostrar en el sitio</span>
      </label>
      <details className="text-sm">
        <summary className="min-h-10 cursor-pointer text-neutral-600">Avanzado</summary>
        <Field label="Identificador" hint="Se usa en el código; normalmente no se cambia." error={errors.slug}>
          <input name="slug" defaultValue={l.slug} className={input} />
        </Field>
      </details>
      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-neutral-200 bg-neutral-100 px-4 py-3">
        <button type="submit" disabled={pending} className="min-h-12 rounded-lg bg-ink px-6 font-medium text-paper disabled:opacity-60">
          {pending ? "Guardando…" : "Guardar"}
        </button>
        <p role="status" className="text-sm">
          {state?.saved && !pending && "Guardado ✓"}
          {state?.errors && !pending && <span className="text-red-700">Revisa los campos marcados.</span>}
        </p>
      </div>
    </form>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error ? <span className="text-sm text-red-700">{error}</span> : hint && <span className="text-xs text-neutral-600">{hint}</span>}
    </label>
  );
}
