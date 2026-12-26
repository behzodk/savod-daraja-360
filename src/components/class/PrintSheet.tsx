import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * A sheet that exists only on paper. While it is mounted, printing the page prints it alone,
 * so no header, dialog or screen layout can leak onto it.
 */
export function PrintSheet({ children, lang }: { children: ReactNode; lang?: string }) {
  return createPortal(
    <div data-print-sheet lang={lang} className="hidden bg-paper text-ink print:block">
      <style>{`@media print {
  @page { margin: 18mm; }
  body > :not([data-print-sheet]) { display: none !important; }
}`}</style>
      {children}
    </div>,
    document.body,
  );
}
