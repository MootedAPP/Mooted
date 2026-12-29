// Blocks slurs and strong swear words in usernames and display names, including common disguises
// (leetspeak, repeated letters, separators). Slur roots match anywhere in the name; short swear words only match as
// whole words so ordinary names (e.g. "Scunthorpe", "Dickens", "spicy") are not rejected.

const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g', '+': 't' };

// Real words that contain a blocked root once letters are collapsed.
const ALLOWED = ['nigeria', 'nigerian', 'snigger', 'sniggering', 'scunthorpe', 'cockburn', 'shitake', 'shiitake'];

// Matched anywhere (after normalising and collapsing repeated letters).
const SLUR_ROOTS = [
  'nigger', 'nigga', 'niggr', 'nigguh', 'niga', 'nigr', 'negroid',
  'faggot', 'fagot', 'faggit',
  'kike', 'chink', 'wetback', 'beaner', 'raghead', 'towelhead', 'sandnig', 'porchmonkey', 'junglebunny',
  'tranny', 'shemale', 'retard',
  'fuck', 'motherf', 'cunt', 'bitch', 'whore', 'slut', 'asshole', 'bastard', 'shit', 'porn', 'rapist',
];

// Matched only as whole words (tokens split on spaces, underscores, dots and digits).
const WORDS = ['fag', 'fags', 'dyke', 'spic', 'spick', 'gook', 'coon', 'paki', 'jap', 'cock', 'dick', 'pussy', 'twat', 'wank', 'wanker', 'rape', 'nazi', 'hitler', 'ass', 'arse', 'tits', 'cum', 'jizz', 'kys'];

const collapse = (value) => value.replace(/(.)\1+/g, '$1');
const normalise = (value) => String(value || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[0-9!|@$+]/g, (char) => LEET[char] || char);
const SLURS = SLUR_ROOTS.map(collapse);
const ALLOWED_COLLAPSED = ALLOWED.map(collapse);

export function offensiveName(value) {
  const text = normalise(value);
  let letters = collapse(text.replace(/[^a-z]/g, ''));
  for (const word of ALLOWED_COLLAPSED) letters = letters.split(word).join('-');
  if (SLURS.some((root) => letters.includes(root))) return true;
  const tokens = text.split(/[^a-z]+/).filter(Boolean).map(collapse);
  return tokens.some((token) => WORDS.some((word) => collapse(word) === token));
}

export const offensiveNameMessage = 'That name is not allowed. Please choose one without slurs or swear words.';
