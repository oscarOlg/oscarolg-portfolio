"use client";
import { useActionState } from "react";
import { type FollowUpState, saveLeadFollowUp } from "../actions";

type Props = {
  id: string;
  replied: boolean;
  showLost: boolean;
  showBooked: boolean;
  lostReason: string | null;
  lostNote: string | null;
  bookedPackageId: string | null;
  bookedValueMxn: number | null;
  lostReasons: { value: string; label: string }[];
  packages: { id: string; name: string; priceMxn: number | null }[];
};

const field = "min-h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base";

/** "Respondió" + lost reason (when Perdido) + booked package and value (when Apartado). */
export function FollowUpForm(props: Props) {
  const [state, action, pending] = useActionState<FollowUpState, FormData>(saveLeadFollowUp, {});
  return (
    <form action={action} className="flex flex-col gap-3 rounded-lg bg-white p-4">
      <input type="hidden" name="id" value={props.id} />
      <label className="flex min-h-12 items-center gap-3">
        <input type="checkbox" name="replied" defaultChecked={props.replied} className="size-5" />
        <span>Respondió (aunque no haya llamada)</span>
      </label>

      {props.showLost ? (
        <>
          <label className="flex flex-col gap-1 text-sm">
            ¿Por qué se perdió?
            <select name="lostReason" defaultValue={props.lostReason ?? ""} className={field}>
              <option value="">Sin elegir</option>
              {props.lostReasons.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Nota (opcional)
            <input name="lostNote" defaultValue={props.lostNote ?? ""} maxLength={1000} className={field} />
          </label>
        </>
      ) : (
        <>
          <input type="hidden" name="lostReason" value={props.lostReason ?? ""} />
          <input type="hidden" name="lostNote" value={props.lostNote ?? ""} />
        </>
      )}

      {props.showBooked ? (
        <>
          <label className="flex flex-col gap-1 text-sm">
            Paquete que apartaron
            <select name="bookedPackageId" defaultValue={props.bookedPackageId ?? ""} className={field}>
              <option value="">Sin elegir</option>
              {props.packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.priceMxn !== null ? ` · $${p.priceMxn.toLocaleString("es-MX")}` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Monto total del contrato (MXN)
            <input
              name="bookedValueMxn"
              inputMode="numeric"
              placeholder="10000"
              defaultValue={props.bookedValueMxn ?? ""}
              className={field}
            />
          </label>
        </>
      ) : (
        <>
          <input type="hidden" name="bookedPackageId" value={props.bookedPackageId ?? ""} />
          <input type="hidden" name="bookedValueMxn" value={props.bookedValueMxn ?? ""} />
        </>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="min-h-12 rounded-lg bg-ink px-4 font-medium text-paper disabled:opacity-60">
          {pending ? "Guardando…" : "Guardar"}
        </button>
        <p role="status" className="text-sm">
          {state.error ? <span className="text-red-700">{state.error}</span> : state.ok ? "Guardado." : ""}
        </p>
      </div>
    </form>
  );
}
