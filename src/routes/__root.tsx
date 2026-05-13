import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";
import { SuperAdminProvider } from "@/lib/superAdmin";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "JoinAI — Hub de Aplicativos e Gestão de Equipe" },
      { name: "description", content: "JoinAI é o hub corporativo da sua equipe: agenda compartilhada, tarefas, mural de comunicados, chat interno e launcher de aplicativos em um só lugar." },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "JoinAI — Hub de Aplicativos e Gestão de Equipe" },
      { property: "og:description", content: "Hub corporativo com agenda, tarefas, mural, chat e launcher de aplicativos para sua equipe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@Lovable" },
      { name: "twitter:title", content: "JoinAI — Hub de Aplicativos e Gestão de Equipe" },
      { name: "twitter:description", content: "Hub corporativo com agenda, tarefas, mural, chat e launcher de aplicativos para sua equipe." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/7e98eb55-3e6c-423e-8547-b2a48d7f7cb8/id-preview-80bd6411--d383a2f6-6d70-48f6-857a-427d00a71c2e.lovable.app-1777922317824.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/7e98eb55-3e6c-423e-8547-b2a48d7f7cb8/id-preview-80bd6411--d383a2f6-6d70-48f6-857a-427d00a71c2e.lovable.app-1777922317824.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SuperAdminProvider>
          <main>
            <Outlet />
          </main>
          <Toaster />
        </SuperAdminProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
