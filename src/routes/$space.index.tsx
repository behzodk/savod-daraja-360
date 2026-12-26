import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { ClassPage } from "@/components/class/ClassPage";
import { FirstRun } from "@/components/class/FirstRun";
import { FOCUSES } from "@/components/class/focus";
import { LoadError, Loading, PAGE, QueryStates } from "@/components/class/States";
import { useClasses } from "@/lib/queries";
import type { Class, Focus } from "@/lib/types";

const search = z.object({
  class: z.string().optional().catch(undefined),
  focus: z
    .enum(FOCUSES as [Focus, ...Focus[]])
    .optional()
    .catch(undefined),
  new: z.boolean().optional().catch(undefined),
});

export const Route = createFileRoute("/$space/")({
  validateSearch: (value: Record<string, unknown>) => search.parse(value),
  component: ClassRoute,
});

function ClassRoute() {
  const classes = useClasses();
  return (
    <QueryStates queries={[classes]}>
      {() => (
        <Classes
          classes={classes.data!}
          retry={classes.isError ? () => void classes.refetch() : undefined}
        />
      )}
    </QueryStates>
  );
}

function Classes({
  classes,
  retry,
}: {
  classes: Class[];
  /** Set when reading the list again failed. */
  retry?: () => void;
}) {
  const { class: classId, focus, new: adding } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  // Held until the class and its names are both saved, not until the class list has a row.
  const [firstRun, setFirstRun] = useState(classes.length === 0);
  const [created, setCreated] = useState<string>();
  // The list is read again after saving; until then it does not hold the new class.
  const waiting = created !== undefined && !classes.some((c) => c.id === created);
  if (!firstRun && !waiting && classes.length === 0) setFirstRun(true);

  if (waiting) {
    return <main className={PAGE}>{retry ? <LoadError onRetry={retry} /> : <Loading />}</main>;
  }
  if (firstRun || adding) {
    return (
      <FirstRun
        onDone={(id) => {
          setCreated(id);
          setFirstRun(false);
          // Saved: the form's guard must not ask.
          void navigate({ search: { class: id }, replace: true, ignoreBlocker: true });
        }}
        onCancel={
          adding && classes.length ? () => void navigate({ search: {}, replace: true }) : undefined
        }
      />
    );
  }

  const current = classes.find((c) => c.id === classId) ?? classes[0];
  if (!current) return <main className={PAGE} />;
  return <ClassPage key={current.id} cls={current} classes={classes} focus={focus} />;
}
