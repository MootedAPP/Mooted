// App-wide UI translation for the signed-in Mooted app (not the marketing pages).
//
// The UI is written in British English. Instead of threading t() through ~20k lines of JSX,
// this module watches the app's DOM and swaps known UI strings for their translation:
// - src/locales/<code>.json map the exact English UI string to the translation.
//   Keys with {0}, {1}… are patterns for strings built from pieces ("Showing {0} of {1}…").
// - English (US) only changes British spellings (colour → color, customise → customize…).
// User content is never touched: message bodies, names, channel names, inputs and anything
// marked translate="no" / data-no-translate are skipped.
// Run `node scripts/extract-ui-strings.mjs` after adding UI text, then translate new entries.

import { localisedDateString, setDateLocale } from "./date-format.js";

// Mooted is only offered in English (UK) for now: the picker is hidden and everyone sees English, whatever they chose
// before. Set this to true to bring the language choice back; saved choices are kept.
export const LANGUAGE_CHOICE = false;

// Language setting value → [language code, flag file in /public/flags, optional label]. English first, then by native name.
export const LANGUAGES = [
  ["English (UK)", "en-GB", "gb", "English, UK"],
  ["English (US)", "en-US", "us", "English, US"],
  ["Čeština", "cs", "cz"],
  ["Dansk", "da", "dk"],
  ["Deutsch", "de", "de"],
  ["Español", "es", "es"],
  ["Français", "fr", "fr"],
  ["Italiano", "it", "it"],
  ["Nederlands", "nl", "nl"],
  ["Norsk", "nb", "no"],
  ["Polski", "pl", "pl"],
  ["Português (Portugal)", "pt-PT", "pt"],
  ["Português (Brasil)", "pt-BR", "br"],
  ["Română", "ro", "ro"],
  ["Svenska", "sv", "se"],
  ["Ελληνικά", "el", "gr"],
  ["Русский", "ru", "ru"],
  ["Українська", "uk", "ua"],
  ["العربية", "ar", "ae"],
  ["हिन्दी", "hi", "in"],
  ["中文（简体）", "zh-CN", "cn"],
  ["日本語", "ja", "jp"],
];
const LANGUAGE_CODES = Object.fromEntries(LANGUAGES.map(([name, code]) => [name, code]));
const RTL = new Set(["ar"]);
const locales = import.meta.glob("./locales/*.json");
const loaders = Object.fromEntries(
  LANGUAGES.map(([, code]) => code).filter((code) => locales[`./locales/${code}.json`]).map((code) => [code, locales[`./locales/${code}.json`]]),
);

// Containers whose text belongs to users, not to Mooted.
const SKIP = [
  "[translate=no]", "[data-no-translate]", "script", "style", "code", "pre", "textarea", "input", "select", "[contenteditable=true]",
  ".message-markdown", ".md-code-block", ".community-channel-row", ".community-channel-header>b", ".community-channel-header-name",
  ".community-name", ".community-rail-button .server-rail-row-copy>b", ".member-table-name", ".dm-name-trigger", ".community-message-author",
  ".dm-conversation-list b", ".dm-header-profile-name", ".status-text", ".profile-status-bubble", ".reply-preview",
  ".community-message-reply-reference", ".emoji-rename-name", ".member-table-role-chip", ".role-name", ".twemoji",
].join(",");
// Form fields keep their typed value, but their placeholder/title/label are UI text.
const FIELD = "input,textarea,select";
const SKIP_ATTRIBUTES = SKIP.split(",").filter((item) => !["textarea", "input", "select"].includes(item)).join(",");
const ATTRIBUTES = ["placeholder", "title", "aria-label"];
// Translations only apply inside the app shell and the dialogs/menus it portals into <body>.
const APP_ROOT = ".mooted-app";

const US_WORDS = {
  colour: "color", colours: "colors", coloured: "colored", favourite: "favorite", favourites: "favorites", favourited: "favorited",
  behaviour: "behavior", behaviours: "behaviors", honour: "honor", neighbour: "neighbor", centre: "center", centred: "centered",
  licence: "license", catalogue: "catalog", grey: "gray", greyed: "grayed", cancelled: "canceled", cancelling: "canceling",
  travelled: "traveled", labelled: "labeled", labelling: "labeling", modelled: "modeled", programme: "program", analyse: "analyze",
  analysed: "analyzed", analysing: "analyzing", defence: "defense", offence: "offense", enrolment: "enrollment", jewellery: "jewelry",
  judgement: "judgment", acknowledgement: "acknowledgment", artefact: "artifact", whilst: "while", towards: "toward", mum: "mom",
};
const US_ISE = /\b(custom|organ|personal|recogn|apolog|author|optim|minim|maxim|priorit|synchron|summar|emphas|real|final|initial|normal|categor|memor|special|util|visual|standard|central|capital|familiar|critic|stabil|monet|sanit|serial|local|anonym|harmon|symbol|character|legal|neutral|penal|vandal)is(e|ed|es|ing|ation|ations|er|ers|able)\b/gi;

let mode = "en-GB";
let dict = null;
let patterns = [];
let observer = null;
let generation = 0;
// Dev only: strings seen in the UI with no translation (window.__mootedMissingStrings).
const missing = import.meta.env?.DEV && typeof window !== "undefined" ? (window.__mootedMissingStrings = new Set()) : null;
const original = new WeakMap(); // Text node → English text React rendered.
const written = new WeakMap(); // Text node → text we last wrote.
const attrOriginal = new WeakMap(); // Element → {attr: English value}.
const attrWritten = new WeakMap();

const matchCase = (source, target) =>
  source === source.toUpperCase() ? target.toUpperCase() : source[0] === source[0].toUpperCase() ? target[0].toUpperCase() + target.slice(1) : target;
const americanise = (text) =>
  text
    .replace(/\b[A-Za-z]+\b/g, (word) => {
      const us = US_WORDS[word.toLowerCase()];
      return us ? matchCase(word, us) : word;
    })
    .replace(US_ISE, (word) => word.replace(/is(?=(e|ed|es|ing|ation|ations|er|ers|able)$)/i, (s) => (s[0] === "I" ? "IZ" : "iz")));

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function buildPatterns(table) {
  return Object.keys(table)
    .filter((key) => /\{\d+\}/.test(key))
    .map((key) => {
      const slots = [];
      const source = key
        .split(/(\{\d+\})/)
        .map((part) => {
          const slot = part.match(/^\{(\d+)\}$/);
          if (slot) { slots.push(Number(slot[1])); return "(.*?)"; }
          return escape(part).replace(/\s+/g, "\\s*");
        })
        .join("");
      // Slots glued to the end of a word ("channel{1}") carry an English plural "s"; translations drop it.
      const suffixes = new Set([...key.matchAll(/[A-Za-z]\{(\d+)\}/g)].map((match) => Number(match[1])));
      return { key, slots, suffixes, regex: new RegExp(`^${source}$`, "s"), weight: key.replace(/\{\d+\}/g, "").length };
    })
    .filter((item) => /[A-Za-z]{3}/.test(item.key.replace(/\{\d+\}/g, "")))
    .sort((a, b) => b.weight - a.weight);
}

function lookup(text) {
  const direct = dict[text];
  if (direct) return direct;
  if (text.endsWith(":") || text.endsWith("…") || text.endsWith(".")) {
    const stem = text.slice(0, -1), hit = dict[stem];
    if (hit) return hit + text.slice(-1);
  }
  return null;
}

export function translateText(value) {
  if (mode === "en-GB" || typeof value !== "string" || !/[A-Za-z]/.test(value)) return null;
  const lead = value.match(/^\s*/)[0], trail = value.match(/\s*$/)[0];
  const core = value.slice(lead.length, value.length - trail.length).replace(/\s+/g, " ");
  if (!core) return null;
  if (mode === "en-US") {
    const us = americanise(core);
    return us === core ? null : lead + us + trail;
  }
  if (!dict) return null;
  const hit = lookup(core);
  if (hit) return lead + hit + trail;
  for (const pattern of patterns) {
    const match = core.match(pattern.regex);
    if (!match) continue;
    let out = dict[pattern.key];
    pattern.slots.forEach((slot, index) => {
      let piece = match[index + 1] ?? "";
      if (pattern.suffixes.has(slot) && /^(s|es)$/.test(piece)) piece = "";
      out = out.split(`{${slot}}`).join(lookup(piece.trim()) || piece);
    });
    return lead + out + trail;
  }
  if (missing && /[A-Za-z]{3}/.test(core)) missing.add(core);
  return null;
}

const inApp = (element) => Boolean(element && !element.closest(SKIP));

function setText(node, text) {
  written.set(node, text);
  if (node.data !== text) node.data = text;
}
function englishOf(node) {
  // React replaced our text with new English text if it differs from what we wrote.
  if (written.has(node) && node.data === written.get(node)) return original.get(node) ?? node.data;
  original.set(node, node.data);
  written.delete(node);
  return node.data;
}

// Elements whose children are only text nodes are matched as one string, so patterns can
// cover JSX like `Showing {count} of {total}` (React renders that as several text nodes).
function translateElementText(element) {
  if (!element || element.nodeType !== 1 || !inApp(element)) return;
  const nodes = [...element.childNodes];
  if (!nodes.length || nodes.some((node) => node.nodeType !== 3)) {
    for (const node of nodes) if (node.nodeType === 3) translateNode(node);
    return;
  }
  const english = nodes.map(englishOf);
  const joined = english.join("");
  const result = translateText(joined);
  if (nodes.length === 1) {
    if (result) setText(nodes[0], result);
    else if (written.has(nodes[0])) setText(nodes[0], english[0]);
    return;
  }
  if (result) {
    nodes.forEach((node, index) => setText(node, index === 0 ? result : ""));
    return;
  }
  nodes.forEach((node, index) => {
    const single = translateText(english[index]);
    if (single) setText(node, single);
    else if (written.has(node)) setText(node, english[index]);
  });
}
function translateNode(node) {
  const english = englishOf(node);
  const result = translateText(english);
  if (result) setText(node, result);
  else if (written.has(node)) setText(node, english);
}

function translateAttributes(element) {
  if (!element || element.closest(SKIP_ATTRIBUTES)) return;
  for (const name of ATTRIBUTES) {
    if (!element.hasAttribute(name)) continue;
    const current = element.getAttribute(name);
    const store = attrOriginal.get(element) || {}, mine = attrWritten.get(element) || {};
    const english = mine[name] !== undefined && current === mine[name] ? store[name] : current;
    store[name] = english;
    attrOriginal.set(element, store);
    const result = translateText(english);
    const next = result || english;
    mine[name] = next;
    attrWritten.set(element, mine);
    if (current !== next) element.setAttribute(name, next);
  }
}

function translateTree(root) {
  if (!root) return;
  if (root.nodeType === 3) { translateElementText(root.parentElement); return; }
  if (root.nodeType !== 1) return;
  if (root.matches?.(FIELD)) { translateAttributes(root); return; }
  if (root.closest?.(SKIP)) return;
  translateAttributes(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (element) => {
      if (!element.matches(SKIP)) return NodeFilter.FILTER_ACCEPT;
      if (element.matches(FIELD)) translateAttributes(element);
      return NodeFilter.FILTER_REJECT;
    },
  });
  const parents = new Set([root]);
  for (let element = walker.nextNode(); element; element = walker.nextNode()) {
    translateAttributes(element);
    parents.add(element);
  }
  for (const element of parents) if ([...element.childNodes].some((node) => node.nodeType === 3 && /[A-Za-z]/.test(node.data))) translateElementText(element);
}

function start() {
  if (observer) return;
  let queue = new Set(), scheduled = false;
  const flush = () => {
    scheduled = false;
    for (const record of observer.takeRecords()) collect(record);
    const items = queue;
    queue = new Set();
    if (!document.querySelector(APP_ROOT)) return;
    observer.disconnect();
    try { for (const item of items) if (item.isConnected) translateTree(item); }
    finally { observer.observe(document.body, OPTIONS); }
  };
  const collect = (record) => {
    if (record.type === "characterData") queue.add(record.target.parentElement || record.target);
    else if (record.type === "attributes") queue.add(record.target);
    else for (const node of record.addedNodes) queue.add(node.nodeType === 3 ? node.parentElement || node : node);
  };
  observer = new MutationObserver((records) => {
    for (const record of records) collect(record);
    if (!scheduled) { scheduled = true; queueMicrotask(flush); }
  });
  observer.observe(document.body, OPTIONS);
  if (document.querySelector(APP_ROOT)) translateTree(document.body);
}
const OPTIONS = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES };

function restoreAll() {
  // Put English back (used when switching languages or back to English).
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (written.has(node) && node.data === written.get(node)) { const english = original.get(node); written.delete(node); if (english !== undefined) node.data = english; }
  }
  for (const element of document.body.querySelectorAll(ATTRIBUTES.map((name) => `[${name}]`).join(","))) {
    const store = attrOriginal.get(element), mine = attrWritten.get(element);
    if (!store || !mine) continue;
    for (const name of ATTRIBUTES) if (mine[name] !== undefined && element.getAttribute(name) === mine[name] && store[name] !== undefined) element.setAttribute(name, store[name]);
    attrWritten.delete(element);
  }
}

// Dates, times and numbers formatted with the browser's default locale follow the chosen language,
// and dates follow the "Date format" setting (date-format.js) unless that is Auto.
const dateMethods = ['toLocaleDateString', 'toLocaleTimeString', 'toLocaleString'];
const nativeDate = globalThis.__mootedNativeDate ||= Object.fromEntries(dateMethods.map((name) => [name, Date.prototype[name]]));
const nativeNumber = globalThis.__mootedNativeNumber ||= Number.prototype.toLocaleString;
function localiseDates(code) {
  setDateLocale(code);
  for (const name of dateMethods) {
    Date.prototype[name] = function (locales, options) {
      if (locales === undefined) { const formatted = localisedDateString(this, name, options); if (formatted !== null) return formatted; }
      return nativeDate[name].call(this, locales ?? code, options);
    };
  }
  Number.prototype.toLocaleString = function (locales, options) { return nativeNumber.call(this, locales ?? code, options); };
}
localiseDates(mode);

export function languageCode(setting) {
  return LANGUAGE_CHOICE && LANGUAGE_CODES[setting] || "en-GB";
}

export async function setAppLanguage(setting) {
  const next = languageCode(setting);
  if (next === mode && (observer || next === "en-GB")) return;
  const id = ++generation;
  let table = null;
  if (loaders[next]) {
    try { table = (await loaders[next]()).default; } catch (error) { console.warn("Could not load translations", error); return; }
  }
  if (id !== generation) return;
  if (observer) { observer.disconnect(); observer = null; }
  restoreAll();
  mode = next;
  dict = table;
  patterns = table ? buildPatterns(table) : [];
  document.documentElement.lang = next;
  document.documentElement.dir = RTL.has(next) ? "rtl" : "ltr";
  localiseDates(next);
  if (next !== "en-GB") start();
}
