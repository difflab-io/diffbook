import { defineConfig } from "astro/config";
import diffbook from "astro-diffbook";

// diffbook is configured HERE, via typed options (the canonical surface).
// A diffbook.yaml is read only as a fallback when no options are passed.
export default defineConfig({
  integrations: [
    diffbook({
      title: "__TITLE__",
      docs: "docs",
      theme: "__THEME__",
      // themePicker: true, // uncomment to show the navbar theme switcher (off by default)
      home: {
        title: "__TITLE__",
        tagline: "Docs that ship.",
        toc: true,
      },
    }),
  ],
});
