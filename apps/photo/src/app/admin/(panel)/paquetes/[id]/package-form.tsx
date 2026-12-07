"use client";
import type { Package } from "@oscarolg/db";
import { useActionState } from "react";
import { savePackage } from "../actions";

const input = "min-h-12 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base";
const area = "w-full rounded-lg border border-neutral-300 bg-white p-3 text-base";

export function PackageForm({ pkg }: { pkg: Package }) {
  const [state, action, pending] = useActionState(savePackage, null);
  const errors = state?.errors ?? {};
  const isCollection = pkg.kind === "collection";

  return (
    // key: after a save the page re-renders with the saved row (new updatedAt), so the form is rebuilt
    // with the saved values. Without it, React resets the fields to the values first loaded, and
    // drop-downs would show (and could re-save) the old choice.
    <form key={new Date(pkg.updatedAt).getTime()} action={action} className="flex flex-col gap-5">
      <input type="hidden" name="id" value={pkg.id} />

      <Field label="Nombre (español)" error={errors.nameEs}>
        <input name="nameEs" defaultValue={pkg.nameEs} required className={input} />
      </Field>
      <Field label="Nombre (inglés)" hint="Si lo dejas vacío, se usa el español.">
        <input name="nameEn" defaultValue={pkg.nameEn ?? ""} className={input} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Precio (MXN)" hint="Vacío = «Inversión a consultar»." error={errors.priceMxn}>
          <input name="priceMxn" inputMode="numeric" defaultValue={pkg.priceMxn ?? ""} placeholder="12900" className={input} />
        </Field>
        {isCollection && (
          <Field label="Horas" error={errors.hours}>
            <input name="hours" inputMode="numeric" defaultValue={pkg.hours ?? ""} className={input} />
          </Field>
        )}
      </div>

      {isCollection ? (
        <>
          <Field label="Frase corta (español)">
            <input name="taglineEs" defaultValue={pkg.taglineEs ?? ""} className={input} />
          </Field>
          <Field label="Frase corta (inglés)">
            <input name="taglineEn" defaultValue={pkg.taglineEn ?? ""} className={input} />
          </Field>
          <Field label="Qué incluye (español)" hint="Una cosa por línea.">
            <textarea name="featuresEs" rows={6} defaultValue={pkg.featuresEs.join("\n")} className={area} />
          </Field>
          <Field label="Qué incluye (inglés)" hint="Una cosa por línea.">
            <textarea name="featuresEn" rows={6} defaultValue={pkg.featuresEn.join("\n")} className={area} />
          </Field>
          <Check name="highlighted" label="Marcar como «La más elegida»" defaultChecked={pkg.highlighted} />
          <Check name="engagementIncluded" label="Incluye sesión de compromiso" defaultChecked={pkg.engagementIncluded} />
        </>
      ) : (
        <>
          <Field label="Nota (español)">
            <input name="noteEs" defaultValue={pkg.noteEs ?? ""} className={input} />
          </Field>
          <Field label="Nota (inglés)">
            <input name="noteEn" defaultValue={pkg.noteEn ?? ""} className={input} />
          </Field>
        </>
      )}

      <Check name="visible" label="Mostrar en el sitio" defaultChecked={pkg.visible} />

      <details className="text-sm">
        <summary className="min-h-10 cursor-pointer text-neutral-600">Avanzado</summary>
        <Field label="Identificador" hint="Se usa en el código; normalmente no se cambia." error={errors.slug}>
          <input name="slug" defaultValue={pkg.slug} className={input} />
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

function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5" />
      <span>{label}</span>
    </label>
  );
}
