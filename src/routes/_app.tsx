import { Outlet, createFileRoute } from "@tanstack/react-router";
import { AppHeader } from "@/components/savod/AppHeader";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </>
  );
}
