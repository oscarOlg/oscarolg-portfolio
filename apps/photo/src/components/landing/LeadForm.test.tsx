import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../../messages/es.json";
import { getCampaign } from "@/lib/campaigns";
import { LeadForm } from "./LeadForm";

vi.mock("@/app/actions/submit-lead", () => ({ submitLead: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

afterEach(cleanup);

describe("LeadForm (engagement giveaway)", async () => {
  const campaign = (await getCampaign("engagement-giveaway", "es"))!;
  const renderForm = () =>
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <LeadForm source={campaign.slug} coreFields={campaign.coreFields} required={campaign.required} fields={campaign.fields} />
      </NextIntlClientProvider>,
    );

  it("labels every field and marks optional ones", () => {
    renderForm();
    expect(screen.getByLabelText("Tu nombre")).toBeTruthy();
    // No phone field: WhatsApp gives Oscar the number (data minimization, 2026-12-10).
    expect(screen.queryByRole("textbox", { name: /WhatsApp|teléfono/i })).toBeNull();
    expect(screen.getByLabelText(/Nombre de tu pareja/).closest("div")!.textContent).toContain("(opcional)");
    // Short option lists are tappable radio buttons, grouped under their question.
    const budget = screen.getByRole("group", { name: "¿Qué inversión tienen contemplada para su fotografía de boda?" });
    expect(budget.querySelectorAll('input[type="radio"]').length).toBe(5);
    expect(screen.getByLabelText("Mes")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enviar y abrir WhatsApp" })).toBeTruthy();
  });

  it("links the privacy notice next to the submit button", () => {
    renderForm();
    expect(screen.getByRole("link", { name: "aviso de privacidad" })).toBeTruthy();
  });
});
