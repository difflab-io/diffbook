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
      description: "An Astro integration for writing git-based books, notes and docs.",
      favicon: "public/favicon.svg",
      docs: "docs",
      github: "https://github.com/cloudvoyant/diffbook",
      theme: "default",
      themePicker: true,
      home: {
        title: "diffbook",
        tagline: "An Astro integration for writing git-based books, notes and docs.",
        toc: true,
        mode: "book",
        bookTocDepth: 2,
        notice: {
          variant: "warning",
          title: "Experimental — work in progress",
          body: "diffbook is pre-1.0 and under active development. The API, themes, and package layout may change without notice; it isn't recommended for production yet.",
        },
        actions: [
          { text: "Get Started", link: "/getting-started" },
          { text: "Features", link: "/features" },
        ],
      },
      nav: [
        { text: "Getting Started", link: "/getting-started" },
        { text: "Features", link: "/features" },
        { text: "API", link: "/api" },
        { text: "FAQ", link: "/faq" },
        { text: "Changelog", link: "/changelog" },
      ],
      sidebar: "auto",
    }),
  ],
});
