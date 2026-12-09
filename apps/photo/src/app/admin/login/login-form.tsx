"use client";
import { useActionState } from "react";
import { type LoginState, login } from "./actions";

const MESSAGES: Record<NonNullable<LoginState>["error"], string> = {
  wrong_password: "Contraseña incorrecta.",
  too_many_attempts: "Demasiados intentos. Espera 15 minutos.",
  not_configured: "Falta configurar ADMIN_PASSWORD_HASH y AUTH_SECRET.",
};

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Contraseña</span>
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          autoFocus
          className="min-h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base"
        />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-red-700">
          {MESSAGES[state.error]}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-lg bg-ink px-4 font-medium text-paper disabled:opacity-60"
      >
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
