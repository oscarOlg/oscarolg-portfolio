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
    expect(screen.getByLabelText(/Tu WhatsApp/).getAttribute("autocomplete")).toBe("tel");
    expect(screen.getByLabelText(/Nombre de tu pareja/).closest("div")!.textContent).toContain("(opcional)");
    expect(screen.getByLabelText("¿Qué inversión tienen contemplada para su fotografía de boda?").tagName).toBe("SELECT");
    expect(screen.getByLabelText("Mes")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enviar y abrir WhatsApp" })).toBeTruthy();
  });

  it("links the privacy notice next to the submit button", () => {
    renderForm();
    expect(screen.getByRole("link", { name: "aviso de privacidad" })).toBeTruthy();
  });
});
