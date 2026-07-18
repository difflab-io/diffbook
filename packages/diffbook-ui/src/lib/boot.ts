// Pre-paint boot: the ONE snippet that must run inline in the document <head>
// before first paint to avoid a color-mode/theme flash. DocsLayout inlines the
// exported string via a `<script is:inline>`; centralizing it here keeps the
// authored source in diffbook-ui alongside the components that write these keys.
//
// It reads three persisted keys and reflects them onto <html> synchronously:
//   diffbook:color-mode      → toggles `.dark`
//   diffbook:sidebar-collapsed → toggles `.db-sidebar-collapsed`
//   diffbook:theme           → swaps the active `theme-*` class (navbar theme picker)
//
// Runtime (non-flash-critical) behavior — the scrolled navbar border — lives in a
// mounted island effect (see Navbar), not here.

export const bootScript = `try {
  var root = document.documentElement;
  if (localStorage.getItem("diffbook:color-mode") === "dark") root.classList.add("dark");
  if (localStorage.getItem("diffbook:sidebar-collapsed") === "1") root.classList.add("db-sidebar-collapsed");
  var savedTheme = localStorage.getItem("diffbook:theme");
  if (savedTheme) {
    var toRemove = [];
    root.classList.forEach(function (cls) { if (cls.indexOf("theme-") === 0) toRemove.push(cls); });
    for (var i = 0; i < toRemove.length; i++) root.classList.remove(toRemove[i]);
    if (savedTheme !== "default") root.classList.add("theme-" + savedTheme);
  }
} catch (e) { /* storage unavailable */ }`;
