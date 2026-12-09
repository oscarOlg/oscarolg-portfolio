/** Chat bubble icon for WhatsApp buttons (decorative). */
export function WhatsAppIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M3.5 20.5l1.3-4.1A8.5 8.5 0 1 1 8 19.6l-4.5.9z" />
      <path d="M9 9.2c.2 1.9 1.9 4.3 4.3 5.3.7.3 1.4-.1 1.7-.7l.3-.6-1.7-1-.8.7c-.8-.4-1.6-1.2-2-2l.7-.8-1-1.7-.6.3c-.6.3-1 .9-.9 1.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}
