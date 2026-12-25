import { Link } from "@tanstack/react-router";
import { students } from "@/lib/savod/data";
import { needIds, needOf, needs } from "@/lib/savod/labels";

/** The class sorted into support groups: one square per pupil, each row opens that group. */
export function ClassGroups() {
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {needIds.map((id) => {
        const group = students.filter((s) => needOf(s.profile) === id);
        return (
          <li key={id}>
            <Link
              to="/students"
              search={{ need: id }}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-muted sm:grid-cols-[11rem_1fr_auto] sm:px-5"
            >
              <span className="font-medium">{needs[id].label}</span>
              <span
                aria-hidden
                className="order-last col-span-2 flex flex-wrap gap-1.5 sm:order-none sm:col-span-1"
              >
                {group.map((s) => (
                  <span
                    key={s.id}
                    className={
                      id === "independent"
                        ? "size-5 rounded-sm bg-feruza"
                        : id === "retest"
                          ? "size-5 rounded-sm border-2 border-dashed border-input"
                          : "size-5 rounded-sm bg-watch-soft"
                    }
                  />
                ))}
              </span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {group.length} o‘quvchi
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
