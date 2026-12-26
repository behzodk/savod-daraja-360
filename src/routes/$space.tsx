import { useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  notFound,
  Outlet,
  redirect,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect } from "react";

import { DemoBanner } from "@/components/DemoBanner";
import { ProductHeader } from "@/components/ProductHeader";
import { clearDrafts, signedOutOnPurpose } from "@/components/settings/account";
import { mustLogIn, userIdOf } from "@/lib/session";
import { SpaceProvider } from "@/lib/space";
import { getSupabase } from "@/lib/supabase/browser";
import type { Space } from "@/lib/types";

export const Route = createFileRoute("/$space")({
  // The product is private and lives in the browser; children inherit this.
  ssr: false,
  params: {
    parse: ({ space }) => {
      if (space !== "app" && space !== "demo") throw notFound();
      return { space: space as Space };
    },
  },
  beforeLoad: async ({ params, location }) => {
    if (params.space !== "app") return;
    // Local and works offline. It only decides what to render: row level security guards data.
    const session = await getSupabase()?.auth.getSession();
    userIdOf(session); // remembered for when the session is hidden offline
    if (mustLogIn(session)) {
      // Typed as `string`: the login route belongs to another work package.
      const login: string = "/login";
      throw redirect({ to: login, search: { next: location.href } as never });
    }
  },
  component: SpaceLayout,
});

function SpaceLayout() {
  const { space } = Route.useParams();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const queryClient = useQueryClient();
  const section = path.split("/")[2] ?? "";

  useEffect(() => {
    if (space !== "app") return;
    const listener = getSupabase()?.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_OUT") return;
      // An expired session keeps the drafts and what is on screen: clearing the cache would
      // unmount a half-written form. The teacher logs in and carries on.
      if (!signedOutOnPurpose()) return;
      queryClient.clear();
      clearDrafts();
      window.location.assign("/");
    });
    return () => listener?.data.subscription.unsubscribe();
  }, [space, queryClient]);

  return (
    <SpaceProvider space={space}>
      {/* The listening session has no header: its step line says "sample" instead. */}
      {space === "demo" && section !== "listen" && <DemoBanner />}
      {section !== "listen" && (
        <ProductHeader
          space={space}
          current={section === "texts" || section === "settings" ? section : "class"}
        />
      )}
      <Outlet />
    </SpaceProvider>
  );
}
