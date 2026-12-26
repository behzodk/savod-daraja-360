import { useId, type ReactNode } from "react";

/** Heading on the left from 1024px, fields on the right. Each section saves on its own. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <h2 id={id} className="type-heading">
        {title}
      </h2>
      <div className="flex min-w-0 max-w-form flex-col items-start gap-4 [&>form]:w-full">
        {children}
      </div>
    </section>
  );
}
