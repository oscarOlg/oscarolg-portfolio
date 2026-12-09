import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "accent";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 px-6 py-3 text-base font-bold tracking-wide " +
  "transition-[background-color,color,opacity] duration-200 touch-manipulation " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-paper hover:bg-ink/85",
  secondary: "border border-ink text-ink hover:bg-ink hover:text-paper",
  accent: "bg-accent text-ink hover:bg-accent/80",
};

/** Class names for a button look. Use it on links (`<a>`, `<Link>`) that should look like buttons. */
export function buttonClasses(variant: ButtonVariant = "primary", className = ""): string {
  return `${base} ${variants[variant]} ${className}`.trim();
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}
