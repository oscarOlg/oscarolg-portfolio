import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, buttonClasses } from "./button";

describe("Button", () => {
  it("renders its label and defaults to type=button", () => {
    render(<Button>Book a session</Button>);
    const button = screen.getByRole("button", { name: "Book a session" });
    expect(button.getAttribute("type")).toBe("button");
  });
});

describe("buttonClasses", () => {
  it("keeps a 48px minimum height for touch targets", () => {
    expect(buttonClasses("accent")).toContain("min-h-12");
  });
});
