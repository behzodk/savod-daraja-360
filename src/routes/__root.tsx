import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Button } from "@/components/ui/button";
import { LangProvider, useT } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { UNSUPPORTED_BROWSER_SCRIPT } from "@/lib/unsupported";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: () => ({ lang: getLang() }),
  head: ({ match }) => {
    const en = match.context.lang === "en";
    const title = en
      ? "Savod360: find out why a child struggles to read"
      : "Savod360: bola nega qiynalib o‘qiyotganini bilish uchun";
    const description = en
      ? "With Savod360 a teacher listens to a child for a few minutes, marks the errors, and sees what to work on now: reading the words, reading smoothly, or understanding."
      : "Savod360 bilan bolani bir necha daqiqa tinglaysiz, xatolarini belgilaysiz va hozir nima ustida ishlash kerakligini ko‘rasiz: so‘zlarni o‘qish, ravonlik yoki tushunish.";
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
      ],
      links: [{ rel: "stylesheet", href: appCss }],
      // Inline and first in line: the app bundle itself fails in the browsers it is for.
      scripts: [{ children: UNSUPPORTED_BROWSER_SCRIPT }],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorPage,
});

// The provider sits in the shell so the 404 and error pages are translated too.
function RootShell({ children }: { children: ReactNode }) {
  const lang = useRouterState({ select: (s) => s.matches[0]?.context.lang }) ?? getLang();
  return (
    <html lang={lang}>
      <head>
        <HeadContent />
      </head>
      <body>
        <LangProvider lang={lang}>{children}</LangProvider>
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
    </QueryClientProvider>
  );
}

function PlainPage({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-sheet px-4 py-6 sm:px-6">
      <p className="wordmark">Savod360</p>
      <h1 className="type-title mt-12">{title}</h1>
      <p className="mt-3 max-w-[62ch]">{text}</p>
      <div className="mt-6">{action}</div>
    </main>
  );
}

function NotFoundPage() {
  const t = useT();
  return (
    <PlainPage
      title={t("Bunday sahifa yo‘q", "There is no such page")}
      text={t(
        "Havola eskirgan yoki noto‘g‘ri yozilgan bo‘lishi mumkin.",
        "The link may be old or mistyped.",
      )}
      action={
        <Button asChild>
          <a href="/">{t("Bosh sahifaga qaytish", "Go to the home page")}</a>
        </Button>
      }
    />
  );
}

function ErrorPage({ error, reset }: ErrorComponentProps) {
  const t = useT();
  const router = useRouter();
  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <PlainPage
      title={t("Sahifa ochilmadi", "The page did not open")}
      text={t(
        "Nosozlik biz tomonda. Tugallanmagan tinglash shu brauzer oynasida saqlangan.",
        "The fault is on our side. An unfinished session is kept in this browser tab.",
      )}
      action={
        <Button
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          {t("Qayta ochish", "Open again")}
        </Button>
      }
    />
  );
}
