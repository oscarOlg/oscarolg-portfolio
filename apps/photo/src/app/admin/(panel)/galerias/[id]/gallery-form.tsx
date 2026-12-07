"use client";
import type { Gallery } from "@oscarolg/db";
import { useActionState } from "react";
import { saveGallery } from "../actions";
import { TYPE_LABELS, TYPE_OPTIONS } from "../labels";

const input = "min-h-12 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base";

export function GalleryForm({ gallery: g }: { gallery: Gallery }) {
  const [state, action, pending] = useActionState(saveGallery, null);
  const errors = state?.errors ?? {};
  return (
    // key: after a save the page re-renders with the saved row (new updatedAt), so the form is rebuilt
    // with the saved values. Without it, React resets the fields to the values first loaded, and
    // drop-downs would show (and could re-save) the old choice.
    <form key={new Date(g.updatedAt).getTime()} action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={g.id} />
      <Field label="Título" error={errors.titleEs}>
        <input name="titleEs" defaultValue={g.titleEs} required className={input} />
      </Field>
      <Field label="Título en inglés" hint="Si lo dejas vacío, se usa el español.">
        <input name="titleEn" defaultValue={g.titleEn ?? ""} className={input} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tipo">
          <select name="type" defaultValue={g.type} className={input}>
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Fecha" error={errors.date}>
          <input type="date" name="date" defaultValue={g.date ?? ""} className={input} />
        </Field>
      </div>
      <Field label="Lugar">
        <input name="venue" defaultValue={g.venue ?? ""} placeholder="Quinta, salón o ciudad" className={input} />
      </Field>
      <Field label="Texto (español)">
        <textarea name="descriptionEs" rows={3} defaultValue={g.descriptionEs ?? ""} className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-base" />
      </Field>
      <Field label="Texto (inglés)">
        <textarea name="descriptionEn" rows={3} defaultValue={g.descriptionEn ?? ""} className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-base" />
      </Field>
      <details className="text-sm">
        <summary className="min-h-10 cursor-pointer text-neutral-600">Avanzado</summary>
        <Field
          label="Dirección (slug)"
          hint="Parte del enlace público. Cambiarla no mueve las fotos ya subidas."
          error={errors.slug}
        >
          <input name="slug" defaultValue={g.slug} className={input} />
        </Field>
      </details>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="published" defaultChecked={g.published} className="size-5" />
        <span>Publicada (visible en el sitio)</span>
      </label>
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
