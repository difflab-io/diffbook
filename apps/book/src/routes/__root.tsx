import { createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router';
import { RouteProgress } from '../components/route-progress';
import { THEME_INIT_SCRIPT } from '../components/theme-script';
import { LiveReload } from '../components/live-reload';
import { getAppMode } from '../server/book';

import appCss from '../styles.css?url';

export const Route = createRootRoute({
  loader: async () => ({ mode: await getAppMode() }),
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'diffbook' },
      { name: 'description', content: 'A registry-backed documentation reader.' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      // Theme fonts (themes set --font-sans/-serif/-mono/-heading; system stacks
      // are the fallback, so this only upgrades rendering).
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Open+Sans:wght@400;600;700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&family=Montserrat:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&family=Lora:wght@400;500;600;700&family=Oxanium:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Fira+Code:wght@400;500&family=Geist+Mono:wght@400;500&family=Source+Code+Pro:wght@400;500&display=swap',
      },
    ],
  }),
  component: RootLayout,
});

function RootLayout() {
  const { mode } = Route.useLoaderData();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <RouteProgress />
        <div className="flex min-h-screen flex-col">
          <Outlet />
        </div>
        {mode === 'project' && <LiveReload />}
        <Scripts />
      </body>
    </html>
  );
}
