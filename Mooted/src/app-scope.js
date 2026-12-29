// Ref callback for <main class="mooted-app">. Stylesheets' `:root/html/body/#root:has(.mooted-app)` guards
// are rewritten at build time to `.has-mooted-app` (scripts/vite-app-scope-css.mjs), because a document-level
// :has() re-styles the whole page on every DOM insertion. This keeps the class in sync with the app shell.
export function markAppScope(element) {
  const mounted = Boolean(element);
  for (const node of [document.documentElement, document.body, document.getElementById('root')])
    node?.classList.toggle('has-mooted-app', mounted);
}
