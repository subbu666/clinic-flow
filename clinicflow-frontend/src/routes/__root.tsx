import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-card neon-border max-w-md p-8 text-center">
        <h1 className="text-7xl font-bold gradient-text-neon">404</h1>
        <p className="mt-4 text-muted-foreground">This page wandered off.</p>
        <a href="/" className="mt-6 inline-block rounded-xl bg-neon px-4 py-2 text-sm font-semibold text-neon-foreground">Go home</a>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-card max-w-md p-8 text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-6 rounded-xl bg-neon px-4 py-2 text-sm font-semibold text-neon-foreground"
        >Try again</button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ClinicFlow — Premium healthcare OS" },
      { name: "description", content: "ClinicFlow is a premium SaaS for clinics: appointments, EMR, prescriptions, billing — built for doctors and patients." },
      { property: "og:title", content: "ClinicFlow — Premium healthcare OS" },
      { property: "og:description", content: "Appointments, EMR, prescriptions and billing in one premium clinic platform." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body>
        {children}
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
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          style: {
            background: "oklch(0.18 0.018 265 / 80%)",
            backdropFilter: "blur(16px)",
            border: "1px solid oklch(1 0 0 / 10%)",
            color: "oklch(0.97 0.005 240)",
          },
        }}
      />
    </QueryClientProvider>
  );
}
