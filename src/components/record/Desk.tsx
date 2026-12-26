import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A page lying on the cover of the exercise book, hanging 48px over its lower edge. `aside`
 * sits on the cover beside the page on a wide screen and below the edge on a phone.
 */
export function Desk({
  head,
  children,
  aside,
}: {
  head: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[0px_minmax(0,1fr)_0px] sm:grid-cols-[1.5rem_minmax(0,1fr)_1.5rem] lg:grid-cols-[minmax(2rem,1fr)_minmax(0,50rem)_minmax(16rem,23rem)_minmax(2rem,1fr)]">
      <div
        aria-hidden
        className="col-span-full row-start-1 row-end-3 mb-12 bg-cover print:hidden"
      />
      <div className="col-start-2 row-start-1 min-w-0 px-4 pt-2 pb-5 sm:px-0 lg:col-end-4">
        {head}
      </div>
      <div className={cn("col-start-2 row-start-2 min-w-0 self-start", !aside && "lg:col-end-4")}>
        {children}
      </div>
      {aside && (
        <div className="col-start-2 row-start-3 min-w-0 self-start px-4 pt-6 sm:px-0 lg:col-start-3 lg:sticky lg:top-4 lg:row-start-2 lg:pt-0 lg:pl-6">
          {aside}
        </div>
      )}
    </div>
  );
}
