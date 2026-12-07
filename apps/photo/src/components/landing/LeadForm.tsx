"use client";
import { Button } from "@oscarolg/ui";
import { useLocale, useTranslations } from "next-intl";
import { startTransition, useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { submitLead } from "@/app/actions/submit-lead";
import { Link } from "@/i18n/navigation";
import { trackLead } from "@/lib/analytics";
import type { Campaign, CoreLeadField } from "@/lib/campaigns";
import { UTM_FIELDS, type LeadErrorCode, type LeadResult } from "@/lib/leads/schema";

type Props = Pick<Campaign, "coreFields" | "required" | "fields"> & {
  source: string;
  /** Campaign type (e.g. "giveaway"), sent with the Lead event. */
  campaignType?: string;
  /** Override a core field's label/placeholder for this form (e.g. the contact form's message question). */
  labels?: Partial<Record<CoreLeadField, { label?: string; placeholder?: string }>>;
};

/** Plain chat link, for when something fails and they should just write directly. */
const WHATSAPP_CHAT = `https://wa.me/${(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "")}`;

const inputClass =
  "w-full rounded-none border border-line bg-white px-4 py-3 text-base text-ink placeholder:text-muted " +
  "focus-visible:border-accent-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent-ink " +
  "aria-[invalid=true]:border-error";

export function LeadForm({ source, campaignType = "campaign", coreFields, required, fields, labels = {} }: Props) {
  const t = useTranslations("form");
  const locale = useLocale();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, dispatch, pending] = useActionState<LeadResult | null, FormData>(submitLead, null);
  const errors = state && !state.ok ? state.fieldErrors : {};

  // After a failed submit, move focus to the first field with an error.
  useEffect(() => {
    if (state && !state.ok) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
    if (state?.ok) {
      // Browser Lead shares eventId with the server-side CAPI Lead (dedup). Give the Pixel/GA
      // requests a moment to leave before the page changes to WhatsApp.
      trackLead(state.eventId, source, campaignType);
      const url = state.whatsappUrl;
      const t = setTimeout(() => window.location.assign(url), 400);
      return () => clearTimeout(t);
    }
  }, [state, source, campaignType]);

  if (state?.ok) {
    return (
      <div role="status" className="border border-line bg-white p-6 text-center">
        <p className="font-serif text-2xl">{t("successTitle")}</p>
        <p className="mt-2 text-muted">{t("successBody")}</p>
        <a href={state.whatsappUrl} className="mt-6 inline-flex min-h-12 items-center justify-center bg-ink px-6 py-3 font-bold text-paper">
          {t("successButton")}
        </a>
      </div>
    );
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); // keeps what they typed if the server returns errors
    const data = new FormData(event.currentTarget);
    data.set("eventId", crypto.randomUUID());
    const params = new URLSearchParams(window.location.search);
    for (const key of UTM_FIELDS) {
      const value = params.get(key);
      if (value) data.set(key, value);
    }
    startTransition(() => dispatch(data));
  }

  const isRequired = (f: CoreLeadField) => required.includes(f);
  const shown = new Set<CoreLeadField>(coreFields);
  const errorFor = (name: string) => errors[name]?.[0];
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="locale" value={locale} />
      {/* Honeypot: people never see or fill this; bots do. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div aria-live="polite">
        {state && !state.ok && (state.formError || hasErrors) && (
          <p role="alert" className="border-l-4 border-error bg-white px-4 py-3 text-error">
            {state.formError ? t(`errors.${state.formError}`) : t("errorSummary")}
            {state.formError === "server" && (
              <>
                {" "}
                <a href={WHATSAPP_CHAT} className="font-bold underline">
                  WhatsApp
                </a>
              </>
            )}
          </p>
        )}
      </div>

      <Field name="name" label={t("name")} required error={errorFor("name")}>
        {(p) => <input {...p} type="text" autoComplete="name" className={inputClass} />}
      </Field>
      {shown.has("partnerName") && (
        <Field name="partnerName" label={t("partnerName")} required={isRequired("partnerName")} error={errorFor("partnerName")}>
          {(p) => <input {...p} type="text" autoComplete="off" className={inputClass} />}
        </Field>
      )}
      {shown.has("phone") && (
        <Field name="phone" label={t("phone")} hint={t("phoneHint")} required={isRequired("phone")} error={errorFor("phone")}>
          {(p) => <input {...p} type="tel" inputMode="tel" autoComplete="tel" className={inputClass} />}
        </Field>
      )}
      {shown.has("weddingDate") && (
        <WeddingDate required={isRequired("weddingDate")} error={errorFor("weddingDate")} />
      )}
      {shown.has("venue") && (
        <Field name="venue" label={t("venue")} required={isRequired("venue")} error={errorFor("venue")}>
          {(p) => <input {...p} type="text" autoComplete="off" placeholder={t("venuePlaceholder")} className={inputClass} />}
        </Field>
      )}

      {fields.map((field) => {
        const name = `answers.${field.id}`;
        if (field.kind === "select" && field.options && field.options.length <= MAX_CHOICE_BUTTONS) {
          return (
            <ChoiceField key={field.id} name={name} label={field.label} options={field.options} required={field.required} error={errorFor(name)} />
          );
        }
        return (
          <Field key={field.id} name={name} label={field.label} required={field.required} error={errorFor(name)}>
            {(p) =>
              field.kind === "select" ? (
                <select {...p} defaultValue="" className={`${inputClass} appearance-none`}>
                  <option value="" disabled>
                    {t("select")}
                  </option>
                  {field.options?.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : field.kind === "textarea" ? (
                <textarea {...p} rows={4} className={inputClass} />
              ) : (
                <input {...p} type={field.kind === "tel" ? "tel" : "text"} autoComplete="off" className={inputClass} />
              )
            }
          </Field>
        );
      })}

      {shown.has("message") && (
        <Field name="message" label={labels.message?.label ?? t("message")} required={isRequired("message")} error={errorFor("message")}>
          {(p) => (
            <textarea {...p} rows={5} placeholder={labels.message?.placeholder ?? t("messagePlaceholder")} className={inputClass} />
          )}
        </Field>
      )}

      <div className="space-y-3">
        <Button type="submit" variant="primary" disabled={pending} className="w-full">
          {pending ? t("submitting") : t("submit")}
        </Button>
        <p className="text-center text-sm text-muted">
          {t.rich("privacyNote", {
            link: (chunks) => (
              <Link href="/aviso-de-privacidad" className="underline underline-offset-2 hover:text-ink">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </div>
    </form>
  );
}

type FieldProps = {
  name: string;
  label: string;
  required: boolean;
  error?: LeadErrorCode;
  hint?: string;
  children: (props: {
    id: string;
    name: string;
    required: boolean;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
};

function Field({ name, label, required, error, hint, children }: FieldProps) {
  const t = useTranslations("form");
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-bold">
        {label} {!required && <span className="font-normal text-muted">({t("optional")})</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {children({ id, name, required, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {error && (
        <p id={`${id}-error`} className="text-sm text-error">
          {t(`errors.${error}`)}
        </p>
      )}
    </div>
  );
}

/** Short lists show as tappable buttons (radios) instead of a dropdown: one tap on a phone. */
const MAX_CHOICE_BUTTONS = 6;

function ChoiceField({ name, label, options, required, error }: { name: string; label: string; options: string[]; required: boolean; error?: LeadErrorCode }) {
  const t = useTranslations("form");
  const id = useId();
  return (
    <fieldset className="space-y-2" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2 block font-bold">
        {label} {!required && <span className="font-normal text-muted">({t("optional")})</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option, i) => (
          <label
            key={option}
            className="inline-flex min-h-11 cursor-pointer items-center border border-line bg-white px-4 py-2 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-ink"
          >
            <input
              type="radio"
              name={name}
              value={option}
              required={required && i === 0}
              data-invalid={error && i === 0 ? "true" : undefined}
              className="sr-only"
            />
            {option}
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-error">
          {t(`errors.${error}`)}
        </p>
      )}
    </fieldset>
  );
}

/** Month + year selects (works in every browser, unlike <input type="month">). Sends weddingDate=YYYY-MM. */
function WeddingDate({ required, error }: { required: boolean; error?: LeadErrorCode }) {
  const t = useTranslations("form");
  const locale = useLocale();
  const id = useId();
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const thisYear = new Date().getFullYear();
  const years = [0, 1, 2, 3].map((n) => String(thisYear + n));
  const monthName = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-MX", { month: "long", timeZone: "UTC" });
  const months = Array.from({ length: 12 }, (_, i) => {
    const name = monthName.format(new Date(Date.UTC(2000, i, 1)));
    return { value: String(i + 1).padStart(2, "0"), name: name.charAt(0).toUpperCase() + name.slice(1) };
  });
  // One of the two picked → send something invalid so the server asks for the other.
  const value = month && year ? `${year}-${month}` : month || year ? "incomplete" : "";
  const selectClass = `${inputClass} appearance-none`;

  return (
    <fieldset className="space-y-2" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2 block font-bold">
        {t("weddingDate")} {!required && <span className="font-normal text-muted">({t("optional")})</span>}
      </legend>
      <input type="hidden" name="weddingDate" value={value} />
      <div className="grid grid-cols-2 gap-3">
        <select
          aria-label={t("weddingMonth")}
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          aria-invalid={Boolean(error)}
          className={selectClass}
        >
          <option value="">{t("weddingMonth")}</option>
          {months.map((m) => (
            <option key={m.value} value={m.value}>
              {m.name}
            </option>
          ))}
        </select>
        <select
          aria-label={t("weddingYear")}
          value={year}
          onChange={(e) => setYear(e.target.value)}
          aria-invalid={Boolean(error)}
          className={selectClass}
        >
          <option value="">{t("weddingYear")}</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-error">
          {t(`errors.${error}`)}
        </p>
      )}
    </fieldset>
  );
}
