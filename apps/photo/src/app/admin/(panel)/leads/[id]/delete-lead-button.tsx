"use client";
import { deleteLeadAction } from "../actions";

export function DeleteLeadButton({ id }: { id: string }) {
  return (
    <form
      action={deleteLeadAction}
      onSubmit={(e) => {
        if (!confirm("¿Borrar este lead para siempre? No se puede deshacer.")) e.preventDefault();
      }}
      className="border-t border-neutral-200 pt-4"
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="min-h-11 text-sm text-red-700 underline">
        Borrar lead
      </button>
      <p className="text-xs text-neutral-600">Para entradas de prueba, o si la pareja pide borrar sus datos.</p>
    </form>
  );
}
