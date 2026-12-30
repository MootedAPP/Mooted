// Extracts user-facing English strings from the Mooted client so they can be
// translated. Output: src/locales/source-strings.json (sorted list of strings
// and {n} placeholder patterns). Re-run after adding UI text, then add the new
// entries to src/locales/{de,es,fr}.json.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseAst } from "rolldown/parseAst";

const root = decodeURIComponent(new URL("..", import.meta.url).pathname).replace(/^\/(\w:)/, "$1");
const src = join(root, "src");
const serverOnly = new Set([
  ...[...readFileSync(join(root, "server.js"), "utf8").matchAll(/from ['"]\.\/src\/([^'"]+)['"]/g)].map((m) => m[1]),
  ...readdirSync(join(src, "server")).flatMap((f) => [...readFileSync(join(src, "server", f), "utf8").matchAll(/from ['"]\.\.\/([^'"]+)['"]/g)].map((m) => m[1])),
]);
// Marketing pages / docs are not part of the app UI.
// Server-only bot API modules (imported through bot-api.js): their text is for bot developers, not the app UI.
// Support and bug board pages are website pages too.
const skip = /^(bug-parts|bugs-|support-|case-|bot-events|bot-moderation|bot-command-options|landing-|download-|help-|safety-content|safety-library|public-sections|staff-|page-content|generated|locales|i18n)/;
// UI sub-folders (activities: only the React views, not the engine or word lists).
// Shared with the server but shown in the UI: the decoration catalogue (names and descriptions).
const extraFiles = ["activities/ActivityViews.jsx", "decorations.js"];
const files = [
  ...readdirSync(src).filter((f) => /\.(jsx|js)$/.test(f) && !serverOnly.has(f) && !skip.test(f)),
  ...readdirSync(join(src, "app")).filter((f) => !/^(website|staff-panels)\./.test(f)).map((f) => "app/" + f),
  ...extraFiles,
];

const textAttrs = new Set([
  "placeholder", "title", "aria-label", "ariaLabel", "label", "alt", "description",
  "hint", "emptyText", "confirmLabel", "cancelLabel", "heading", "subtitle", "tooltip", "text", "message",
]);
const nonTextAttrs = new Set([
  "className", "class", "id", "key", "type", "name", "value", "href", "src", "role", "rel", "target",
  "htmlFor", "style", "variant", "size", "autoComplete", "inputMode", "pattern", "accept", "method",
  "data-testid", "icon", "kind", "mode", "tab", "to", "route", "lang", "dir", "form", "sizes", "srcSet",
  "download", "enterKeyHint", "spellCheck", "align", "position", "side", "placement", "transform",
]);
const out = new Set();

const clean = (s) => s.replace(/\s+/g, " ").trim();
function looksLikeText(s) {
  s = clean(s);
  if (s.length < 2 || s.length > 400) return false;
  if (!/[A-Za-z]{2}/.test(s)) return false;
  if (/^(SELECT |INSERT |UPDATE \w+ SET|DELETE FROM|CREATE (TABLE|INDEX|UNIQUE)|ALTER TABLE|DROP |PRAGMA )/.test(s)) return false;
  if (/^(https?:|\/|\.\/|#|data:|mailto:|blob:|wss?:)/.test(s)) return false;
  if (/^[a-z0-9_.:\-\/]+$/.test(s)) return false; // ids, keys, css classes, routes
  if (/^[A-Z0-9_]+$/.test(s) && s.length > 3 && s.includes("_")) return false; // CONSTANTS
  if (/^[a-z]+[A-Z][A-Za-z0-9]*$/.test(s)) return false; // camelCase
  if (/[{};]|=>|\$\{|::|\(\)/.test(s)) return false;
  if (/^[\w-]+(\s[\w-]+)*$/.test(s) && /^[a-z]/.test(s) && !/\s/.test(s)) return false;
  if (/^(var|calc|rgba?|hsla?|linear-gradient|translate|scale|cubic-bezier)\(/.test(s)) return false;
  if (/^\d+(px|rem|em|%|ms|s|vh|vw)\b/.test(s)) return false;
  if (/^[a-z-]+( [a-z-]+)+$/.test(s) && s.split(" ").every((w) => w.includes("-"))) return false; // class lists
  if (/^(image|video|audio|application|text)\/[\w.+*-]+/.test(s)) return false;
  if (/^[A-Z][a-z]+[A-Z]\w*$/.test(s)) return false; // PascalCase identifiers
  return true;
}
const add = (s) => {
  if (typeof s !== "string") return;
  const c = clean(s);
  const slot = /\{\d+\}/g;
  if (!looksLikeText(c.replace(slot, "1"))) return;
  if (/\{\d+\}/.test(c) && !/[A-Za-z]{3}/.test(c.replace(slot, ""))) return;
  out.add(c);
};

function walk(node, parent, parentKey) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const n of node) walk(n, parent, parentKey);
    return;
  }
  switch (node.type) {
    case "ImportDeclaration":
    case "ExportAllDeclaration":
      return;
    case "JSXElement":
    case "JSXFragment": {
      // Join children (text + simple expressions) into a pattern, matching how
      // the translator joins sibling text nodes in the DOM.
      const kids = node.children || [];
      const parts = [];
      let simple = true, slot = 0, textual = false;
      for (const k of kids) {
        if (k.type === "JSXText") { parts.push(k.value); if (/[A-Za-z]/.test(k.value)) textual = true; }
        else if (k.type === "JSXExpressionContainer" && k.expression.type !== "JSXEmptyExpression") {
          const e = k.expression;
          if (e.type === "Literal" && typeof e.value === "string") { parts.push(e.value); textual = true; }
          else if (["Identifier", "MemberExpression", "CallExpression", "ConditionalExpression", "TemplateLiteral", "BinaryExpression", "LogicalExpression", "ChainExpression"].includes(e.type) && !containsJsx(e)) parts.push(`{${slot++}}`);
          else simple = false;
        } else simple = false;
      }
      if (textual && simple && slot > 0) add(parts.join(""));
      break;
    }
    case "JSXText":
      add(node.value);
      return;
    case "JSXAttribute": {
      const name = node.name?.name?.name ? `${node.name.namespace?.name}:${node.name.name.name}` : node.name?.name;
      if (nonTextAttrs.has(name) || /^on[A-Z]/.test(name) || /^data-/.test(name)) return;
      const v = node.value;
      if (v?.type === "Literal") { if (textAttrs.has(name) || /[A-Z\s]/.test(v.value)) add(v.value); return; }
      break;
    }
    case "Literal":
      if (typeof node.value === "string") {
        if (parent?.type === "Property" && parentKey === "key") return;
        if (parent?.type === "BinaryExpression" && /[=!]==?/.test(parent.operator)) return;
        if (parent?.type === "SwitchCase") return;
        if (parent?.type === "MemberExpression" && parentKey === "property") return;
        if (parent?.type === "CallExpression" && isNonTextCall(parent.callee)) return;
        if (parent?.type === "NewExpression") return;
        add(node.value);
      }
      return;
    case "TemplateLiteral": {
      if (parent?.type === "CallExpression" && isNonTextCall(parent.callee)) return;
      if (parent?.type === "TaggedTemplateExpression") return;
      const q = node.quasis.map((x) => x.value.cooked ?? x.value.raw);
      if (node.expressions.length === 0) { add(q[0]); return; }
      const pat = q.map((s, i) => (i < node.expressions.length ? `${s}{${i}}` : s)).join("");
      const literal = q.join(" ");
      if (/[A-Za-z]{3}/.test(literal) && /\s/.test(literal.trim()) && !/[<>]|--|\b(px|rem|var|calc|translate|rgba?)\b|\/api\/|\?\w+=/.test(pat)) add(pat);
      for (const e of node.expressions) walk(e, node, "expressions");
      return;
    }
  }
  for (const key of Object.keys(node)) {
    if (key === "type" || key === "start" || key === "end" || key === "range" || key === "loc") continue;
    const v = node[key];
    if (v && typeof v === "object") {
      if (Array.isArray(v)) for (const c of v) walk(c, node, key);
      else walk(v, node, key);
    }
  }
}
function containsJsx(n) {
  if (!n || typeof n !== "object") return false;
  if (n.type === "JSXElement" || n.type === "JSXFragment") return true;
  return Object.keys(n).some((k) => k !== "type" && n[k] && typeof n[k] === "object" && (Array.isArray(n[k]) ? n[k].some(containsJsx) : containsJsx(n[k])));
}
function isNonTextCall(callee) {
  const name = callee?.type === "Identifier" ? callee.name : callee?.property?.name;
  return /^(fetch|api|request|querySelector(All)?|getElementById|addEventListener|removeEventListener|getItem|setItem|removeItem|matchMedia|getPropertyValue|setProperty|createElement|require|import|startsWith|endsWith|includes|indexOf|split|replace|replaceAll|match|test|join|closest|matches|has|get|set|delete|emit|on|off|send|postMessage|classList|toggle|add|remove|contains|setAttribute|getAttribute|removeAttribute|post|put|patch|del|json|query|localStorage|sessionStorage|Error|console|log|warn|error|socketSend|broadcast|track)$/.test(name || "");
}

for (const f of files) {
  const code = readFileSync(join(src, f), "utf8");
  let ast;
  try {
    ast = await parseAst(code, { lang: f.endsWith(".jsx") ? "jsx" : "js", sourceType: "module" }, f);
  } catch (e) {
    console.error("parse failed", f, e.message);
    continue;
  }
  walk(ast, null, null);
}
const list = [...out].sort((a, b) => a.localeCompare(b));
mkdirSync(join(src, "locales"), { recursive: true });
writeFileSync(join(src, "locales", "source-strings.json"), JSON.stringify(list, null, 1) + "\n");
console.log(files.length, "files,", list.length, "strings");
