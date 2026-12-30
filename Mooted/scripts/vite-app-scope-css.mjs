// Performance: rewrite `:root:has(.mooted-app)`, `html:has(.mooted-app)`, `body:has(.mooted-app)` and
// `#root:has(.mooted-app)` to `.has-mooted-app` class selectors on those same elements. src/app/mooted-app.jsx toggles
// the class on <html>, <body> and #root while the app shell (<main class="mooted-app">) is mounted, so the rules match exactly as before,
// with identical specificity (`:has(.x)` and `.x` both count as one class).
//
// Why: the stylesheets use ~960 of these "app is mounted" guards. A `:has()` on the document root makes
// Chrome re-check and re-style the whole document whenever an element is inserted or removed anywhere
// (every keystroke in the rich composer, every message, menu or hover card), about 3x the style
// recalculation cost per DOM change. Mid-range Android phones felt this as typing lag and a sluggish app.
const appScopeHas = /(?<![\w.#-])(:root|html|body|#root)(?![\w-])((?:\.[\w-]+|\[[^\]]*\]|:not\((?:[^()]|\([^()]*\))*\))*):has\(\s*\.mooted-app\s*\)/g;

export function rewriteAppScopeHas(css) {
  return css.includes('.mooted-app') ? css.replace(appScopeHas, '$1$2.has-mooted-app') : css;
}

export function appScopeCssPlugin() {
  return {
    name: 'mooted-app-scope-css',
    enforce: 'pre',
    transform(code, id) {
      if (!/\.css(?:$|\?)/.test(id) || id.includes('/node_modules/')) return null;
      const next = rewriteAppScopeHas(code);
      return next === code ? null : { code: next, map: null };
    },
  };
}
