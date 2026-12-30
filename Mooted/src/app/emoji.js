// Emoji data and the :shortcodes: typed in messages.
import fullEmojiData from '../../node_modules/emoji-picker-react/src/data/emojis.json' with {type:"json"};

const standardEmojiCategories = [
  { category: "smileys_people", name: "People" },
  { category: "animals_nature", name: "Nature" },
  { category: "food_drink", name: "Food & drink" },
  { category: "activities", name: "Activities" },
  { category: "travel_places", name: "Travel" },
  { category: "objects", name: "Objects" },
  { category: "symbols", name: "Symbols" },
  { category: "flags", name: "Flags" },
];
const emojiFromUnified = (unified) =>
  unified
    .split("-")
    .map((value) => String.fromCodePoint(Number.parseInt(value, 16)))
    .join("");
const emojiSlug = (value) =>
  String(value || "emoji")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "emoji";
const emojiCategoryMeta = {
  smileys_people: ["people", "People", "☺"],
  animals_nature: ["nature", "Nature", "❧"],
  food_drink: ["food", "Food & drink", "♨"],
  activities: ["activities", "Activities", "★"],
  travel_places: ["travel", "Travel", "◷"],
  objects: ["objects", "Objects", "◆"],
  symbols: ["symbols", "Symbols", "✦"],
  flags: ["flags", "Flags", "⚑"],
};
const usedEmojiShortcodes = new Map(),
  standardEmojiShortcodes = new Map(),
  emojiSkinVariants = new Map();
export const mootedEmojiSections = Object.entries(emojiCategoryMeta).map(
  ([source, [id, name, icon]]) => [
    id,
    name,
    icon,
    (fullEmojiData.emojis[source] || []).map((item) => {
      const names = item.n || [],
        displayName = item.u.toLowerCase()==="1f525"?"fire":names[names.length - 1] || "emoji",
        base = emojiSlug(displayName),
        seen = (usedEmojiShortcodes.get(base) || 0) + 1;
      usedEmojiShortcodes.set(base, seen);
      const shortcode = seen === 1 ? base : `${base}_${seen}`,
        emoji = emojiFromUnified(item.u),
        variations = (item.v || []).map((unified) => ({
          unified,
          emoji: emojiFromUnified(unified),
        }));
      const entry = {
        emoji,
        name: displayName,
        shortcode,
        aliases: names.map(emojiSlug),
        variations,
      };
      standardEmojiShortcodes.set(shortcode, emoji);
      if (variations.length) emojiSkinVariants.set(emoji, variations);
      for (const alias of entry.aliases)
        if (!standardEmojiShortcodes.has(alias))
          standardEmojiShortcodes.set(alias, emoji);
      return entry;
    }),
  ],
);
standardEmojiShortcodes.set("smile", "🙂");
export const emojiSkinTones = ["", "1f3fb", "1f3fc", "1f3fd", "1f3fe", "1f3ff"];
export const applyEmojiSkinTone = (emoji, tone) => {
  if (!tone) return emoji;
  return (
    emojiSkinVariants
      .get(emoji)
      ?.find((item) => item.unified.split("-").includes(tone))?.emoji || emoji
  );
};
export const savedEmojiSkinTone = () =>
  typeof window === "undefined"
    ? ""
    : localStorage.getItem("mooted-emoji-skin-tone") || "";
export const replaceEmojiShortcodes = (value) =>
  String(value).replace(/:([a-z0-9_+-]+):/gi, (match, name) => {
    const emoji = standardEmojiShortcodes.get(name.toLowerCase());
    return emoji ? applyEmojiSkinTone(emoji, savedEmojiSkinTone()) : match;
  });
export const encodeCustomEmojiShortcodes = (value, emojis = []) =>
  String(value).replace(/:([a-z0-9_]+):/gi, (match, name) => {
    const emoji = emojis.find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    );
    return emoji ? `:${emoji.communityId}_${emoji.name}:` : match;
  });
const customEmojiSvg = (symbol, color) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${color}"/><text x="32" y="43" text-anchor="middle" font-size="34">${symbol}</text></svg>`)}`;
const mootedCustomEmojis = [
  ["mooted_wave", "👋", "#655cf3"],
  ["mooted_love", "♥", "#e55173"],
  ["mooted_party", "★", "#8c5be8"],
  ["mooted_fire", "🔥", "#d96a42"],
  ["mooted_yes", "✓", "#26a875"],
  ["mooted_no", "×", "#d95765"],
  ["mooted_note", "♪", "#3f83cf"],
  ["mooted_spark", "✦", "#b68139"],
].map(([id, symbol, color]) => ({
  id,
  names: [id],
  imgUrl: customEmojiSvg(symbol, color),
}));
const customEmojiByName = Object.fromEntries(
  mootedCustomEmojis.map((emoji) => [`:${emoji.id}:`, emoji.imgUrl]),
);
