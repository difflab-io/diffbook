import { defineConfig } from "astro/config";
import diffbook from "astro-diffbook";

// diffbook's OWN docs site — the canonical config is these typed options
// (diffbook.yaml is retained as fallback documentation only).
//
// Served at root (`/`) locally. On GitHub Pages this repo is a *project* page
// (cloudvoyant.github.io/diffbook), so the deploy workflow sets DIFFBOOK_BASE to
// the repo name and the build picks it up here. diffbook threads Astro's resolved
// `base` into its link/asset resolution (src/integration.ts), so links/assets
// follow whatever base is set.
export default defineConfig({
  site: "https://cloudvoyant.github.io",
  base: process.env.DIFFBOOK_BASE ?? "/",
  integrations: [
    diffbook({
      title: "diffbook",
      description: "An Astro integration for themable documentation sites.",
      favicon: "public/favicon.svg",
      docs: "docs",
      github: "https://github.com/cloudvoyant/diffbook",
      theme: "anthropic",
      themePicker: true,
      home: {
        title: "diffbook",
        tagline:
          "⚠️ Experimental / WIP — an Astro integration for themable docs (11 OKLCH themes).",
        toc: true,
        actions: [
          { text: "Get Started", link: "/getting-started" },
          { text: "User Guide", link: "/user-guide" },
        ],
      },
      nav: [
        { text: "Guide", link: "/getting-started" },
        { text: "Changelog", link: "/changelog" },
      ],
      sidebar: "auto",
    }),
  ],
});
