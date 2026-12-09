import type { ButtonHTMLAttributes } from "react";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
};

const variants = {
  primary: "bg-ink text-paper hover:opacity-90",
  secondary: "border border-ink text-ink hover:bg-ink hover:text-paper",
} as const;

/** Placeholder shared button. Real design tokens arrive in session 2. */
export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`rounded-full px-6 py-3 text-sm font-medium transition ${variants[variant]} ${className}`.trim()}
      {...props}
    />
  );
}
