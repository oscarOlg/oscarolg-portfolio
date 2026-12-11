"use client";
import { useActionState, useState } from "react";
import { type SetupState, generateSetupValues } from "./setup-actions";

const ERRORS = {
  too_short: "Usa al menos 12 caracteres (unas palabras al azar funcionan bien).",
  mismatch: "Las contraseñas no coinciden.",
  already_configured: "El admin ya está configurado. Recarga la página.",
} as const;

export function SetupForm() {
  const [state, action, pending] = useActionState<SetupState, FormData>(generateSetupValues, null);

  if (state && "values" in state) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm">
          Copia cada valor a <strong>Cloudflare → Workers &amp; Pages → oscarolg-photo → Settings → Variables and Secrets</strong> (tipo <em>Secret</em>), luego
          vuelve a desplegar. Esta pantalla desaparece cuando estén puestos.
        </p>
        {state.values.map((v) => (
          <CopyField key={v.name} name={v.name} value={v.value} />
        ))}
        <p className="text-xs text-neutral-600">
          Guarda tu contraseña en tu gestor de contraseñas. Aquí no se guarda nada.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-sm">
        Primera vez: elige la contraseña del admin. Te daremos los valores para pegar en Cloudflare.
      </p>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Nueva contraseña</span>
        <input type="password" name="password" required minLength={12} autoComplete="new-password" className="min-h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base" />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Repítela</span>
        <input type="password" name="confirm" required minLength={12} autoComplete="new-password" className="min-h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base" />
      </label>
      {state && "error" in state && (
        <p role="alert" className="text-sm text-red-700">
          {ERRORS[state.error]}
        </p>
      )}
      <button type="submit" disabled={pending} className="min-h-12 rounded-lg bg-ink px-4 font-medium text-paper disabled:opacity-60">
        {pending ? "Generando…" : "Generar valores"}
      </button>
    </form>
  );
}

function CopyField({ name, value }: { name: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <span className="font-mono text-sm font-medium">{name}</span>
      <div className="flex gap-2">
        <input readOnly value={value} aria-label={name} className="min-h-11 min-w-0 flex-1 rounded border border-neutral-300 bg-white px-2 font-mono text-xs" onFocus={(e) => e.target.select()} />
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            setCopied(true);
          }}
          className="min-h-11 shrink-0 rounded bg-neutral-200 px-3 text-sm"
        >
          {copied ? "Copiado ✓" : "Copiar"}
        </button>
      </div>
    </div>
  );
}
