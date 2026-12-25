import { Link, Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AssessmentProgress } from "@/components/savod/AssessmentProgress";
import { SavodLogo } from "@/components/savod/SavodLogo";

export const Route = createFileRoute("/assessment")({
  head: () => ({ meta: [{ title: "Baholash · Savod360" }] }),
  component: AssessmentLayout,
});

function AssessmentLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b bg-card print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <SavodLogo />
          <AssessmentProgress current={pathname.split("/")[2] ?? "setup"} />
          <Button asChild variant="ghost" className="-mr-4">
            <Link to="/dashboard">Chiqish</Link>
          </Button>
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}
