import { localDate } from './local-date.js';
import { matchesSearchMember } from './search-member.js';

const channelFilter = ['in:', 'a channel'];
const filters = [
  ['from:', 'a user'],
  ['has:', 'attachments, links, embeds, replies and more'],
  ['mentions:', 'a user'],
  ['before:', 'YYYY-MM-DD'],
  ['on:', 'YYYY-MM-DD'],
  ['during:', 'YYYY-MM-DD..YYYY-MM-DD'],
  ['after:', 'YYYY-MM-DD'],
  ['pinned:', 'true or false'],
  ['author-type:', 'user, bot or webhook'],
  ['link:', 'a hostname, e.g. example.com'],
  ['filename:', 'part of an attachment filename'],
  ['ext:', 'a file extension, e.g. png'],
  ['sort:', 'timestamp or relevance'],
  ['order:', 'asc or desc'],
];

const visibleFilters=new Set(['from:','has:','mentions:','before:','after:','pinned:']);
export const searchFilters = kind => kind === 'community'
  ? [filters[0],channelFilter,...filters.slice(1).filter(([name])=>visibleFilters.has(name))]
  : filters.filter(([name])=>visibleFilters.has(name));

export const searchChoices = kind => ({
  has: ['image', 'video', 'audio', 'gif', 'link', 'file', 'embed', 'reply', 'edited', 'forward'],
  pinned: ['true', 'false'],
  'author-type': kind === 'community' ? ['user', 'bot', 'webhook'] : ['user', 'bot'],
  sort: ['timestamp', 'relevance'],
  order: ['asc', 'desc'],
});

// The search box in a server: every filter with a short hint, and the values each one offers.
export const serverSearchFilters = [
  ['from:', 'a user'],
  ['in:', 'a channel'],
  ['has:', 'image, video, link, file, embed, sound, poll, GIF, reply or forward'],
  ['mentions:', 'a user'],
  ['before:', 'a date or date range'],
  ['on:', 'a date or date range'],
  ['during:', 'a date or date range'],
  ['after:', 'a date or date range'],
  ['pinned:', 'true or false'],
  ['author-type:', 'user, bot or webhook'],
  ['link:', 'a hostname, e.g. example.com'],
  ['filename:', 'part of an attachment filename'],
  ['ext:', 'a file extension, e.g. png'],
  ['sort:', 'timestamp or relevance'],
  ['order:', 'asc or desc'],
];
export const serverSearchValues = {
  has: [
    ['image', 'an uploaded image file'],
    ['video', 'an uploaded video file'],
    ['link', 'a URL typed in the message text'],
    ['file', 'any uploaded attachment'],
    ['embed', 'a rich embed or link preview (not an uploaded file)'],
    ['sound', 'an uploaded audio file'],
    ['poll', 'a poll'],
    ['gif', 'a GIF'],
    ['reply', 'a reply to another message'],
    ['forward', 'a forwarded message'],
  ],
  pinned: [['true', 'only pinned messages'], ['false', 'only messages that are not pinned']],
  'author-type': [['user', 'sent by a person'], ['bot', 'sent by a bot'], ['webhook', 'sent by a webhook']],
  sort: [['timestamp', 'by when it was sent'], ['relevance', 'best match first']],
  order: [['asc', 'oldest first'], ['desc', 'newest first']],
};

const filterNames = [channelFilter, ...filters].map(([name]) => name.slice(0, -1)).join('|');
export const searchFilterLabels = new RegExp(`((?:${filterNames}):)`, 'gi');
export const searchChoicePattern = /(?:^|\s)(has|pinned|author-type|sort|order):\s*([^\s]*)$/i;
const tokens = new RegExp(`(?:^|\\s)(${filterNames}):[ \\t]*(?:"([^"]+)"|((?![\\w-]+:)\\S+))|"([^"]+)"`, 'gi');

export function parseMessageSearch(query) {
  const values = {}, lists = {};
  const phrases = [];
  const remaining = query.replace(tokens, (_, name, quoted, bare, phrase) => {
    if (name) (lists[name.toLowerCase()] ||= []).push(values[name.toLowerCase()] = (quoted || bare).toLowerCase());
    else phrases.push(phrase.toLowerCase());
    return ' ';
  });
  return { values, lists, text: remaining.trim().toLowerCase().replace(/\s+/g, ' '), phrases };
}

const extensionGroups = {
  image: /^(png|jpe?g|gif|webp|avif|svg|bmp)$/,
  video: /^(mp4|webm|m4v|mov|ogv)$/,
  audio: /^(mp3|wav|ogg|oga|m4a|weba|aac|flac|opus)$/,
};
const getLinks = content => (content.match(/https?:\/\/[^\s<>"']+/gi) || []).flatMap(link => {
  try { return [new URL(link.replace(/[),.!?]+$/, ''))]; } catch { return []; }
});
function filenameFor(message) {
  // A file opened from a private chat keeps its name after the #.
  const address = String(message.imageUrl || ''), name = (address.startsWith('blob:') ? address : address.split(/[?#]/)[0]).split('/').at(-1);
  try { return decodeURIComponent(name).toLowerCase(); } catch { return name.toLowerCase(); }
}
export function searchAttachmentKind(message) {
  if (!message.imageUrl) return null;
  const filename = filenameFor(message);
  const extension = filename.includes('.') ? filename.split('.').at(-1) : '';
  let providerGif = false;
  if (/^https:\/\//i.test(message.imageUrl)) {
    try {
      providerGif = /(^|\.)(?:klipy\.com|giphy\.com|tenor\.com)$/i.test(new URL(message.imageUrl).hostname);
    } catch {}
  }
  if (extension === 'gif' || providerGif && !extensionGroups.video.test(extension)) return 'gif';
  return Object.keys(extensionGroups).find(kind => extensionGroups[kind].test(extension)) || 'file';
}
// The stretch of time a date stands for: a year, month, day or minute, today, yesterday, now, or two of them joined by "..".
function bounds(value) {
  const text = String(value || '');
  if (text.includes('..')) {
    const [start, end, extra] = text.split('..');
    const first = bounds(start), last = bounds(end);
    return extra === undefined && first && last && last[1] >= first[0] ? [first[0], last[1]] : null;
  }
  const now = new Date();
  if (text === 'now') return [+now, +now];
  if (text === 'today' || text === 'yesterday') {
    const back = text === 'today' ? 0 : 1;
    return [+new Date(now.getFullYear(), now.getMonth(), now.getDate() - back), +new Date(now.getFullYear(), now.getMonth(), now.getDate() - back + 1)];
  }
  const match = text.match(/^(\d{4})(?:-(\d\d)(?:-(\d\d)(?:t(\d\d):(\d\d))?)?)?$/i);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(part => part === undefined ? undefined : Number(part));
  const start = new Date(year, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0);
  if (start.getFullYear() !== year || start.getMonth() !== (month ?? 1) - 1 || start.getDate() !== (day ?? 1) || (hour ?? 0) > 23 || (minute ?? 0) > 59) return null;
  const end = hour !== undefined ? new Date(+start + 60_000) : day !== undefined ? new Date(year, month - 1, day + 1)
    : month !== undefined ? new Date(year, month, 1) : new Date(year + 1, 0, 1);
  return [+start, +end];
}
// Date filters as times in this device's time zone; null when one of them is not a date.
export function searchDateRange(values) {
  let since = -Infinity, until = Infinity;
  for (const name of ['before', 'after', 'on', 'during']) {
    if (!values[name]) continue;
    const range = bounds(values[name]);
    if (!range) return null;
    if (name === 'before') until = Math.min(until, range[0]);
    else if (name === 'after') since = Math.max(since, range[1]);
    else { since = Math.max(since, range[0]); until = Math.min(until, range[1]); }
  }
  return { since, until };
}

export function findMessageMatches(messages, parsed, { members, sort, user }) {
  const { values, lists = Object.fromEntries(Object.entries(parsed.values).map(([name, value]) => [name, [value]])), text, phrases } = parsed;
  const dates = searchDateRange(values);
  if (!dates) return [];
  // Several "from:", "in:" or "mentions:" filters mean any of them; several "has:" filters mean all of them.
  const mentionNames = (lists.mentions || []).map(value => value.replace(/^@/, ''));
  const mentionIds = new Set((lists.mentions || []).flatMap((value, index) => {
    const name = mentionNames[index], exact = members.filter(member => member.username?.toLowerCase() === name ||
      String(member.id) === name || String(member.publicId) === name);
    return exact.length ? exact : members.filter(member => matchesSearchMember(member, value, user.id));
  }).flatMap(member => [String(member.id), String(member.publicId || member.id)]));
  // A full username means that person only; anything else matches part of a name.
  const usernames = new Set([...members, ...messages].map(person => person.username?.toLowerCase()));
  const senders = (lists.from || []).map(value => value === 'me' ? user.username?.toLowerCase() : value.replace(/^@/, ''));
  const sentBy = (message, author, name) => usernames.has(name) ? message.username?.toLowerCase() === name : author.includes(name);
  const placeNames = new Set(messages.map(message => String(message.channelName || '').toLowerCase()));
  const places = (lists.in || []).map(value => value.replace(/^#/, ''));
  const direction = sort ? (sort === 'oldest' ? 1 : -1) : (values.order === 'asc' ? 1 : -1);
  return messages.flatMap(message => {
    const content = String(message.content || '').toLowerCase();
    const author = `${message.displayName || ''} ${message.username || ''}`.toLowerCase();
    const haystack = `${content} ${author}`.replace(/\s+/g, ' ');
    const stamp = +localDate(message.createdAt);
    if ((text && !haystack.includes(text)) || phrases.some(phrase => !haystack.includes(phrase))) return [];
    if (senders.length && !senders.some(name => sentBy(message, author, name))) return [];
    if (places.length && !places.some(name => { const place = String(message.channelName || '').toLowerCase(); return placeNames.has(name) ? place === name : place.includes(name); })) return [];
    if (values.pinned && (!['true', 'false'].includes(values.pinned) || Boolean(message.pinned) !== (values.pinned === 'true'))) return [];
    if (values['author-type'] && values['author-type'] !== (message.webhook ? 'webhook' : message.bot ? 'bot' : 'user')) return [];
    if (stamp < dates.since || stamp >= dates.until) return [];
    if (mentionNames.length && ![...content.matchAll(/<@!?(\d+)>|(?:^|\s)@([\w.-]+)/g)]
      .some(match => mentionIds.has(match[1]) || mentionNames.includes(match[2]))) return [];

    if (values.link || lists.has?.includes('link')) {
      const links = getLinks(content);
      if (!links.length || (values.link && !links.some(({ hostname }) =>
        hostname === values.link || hostname.endsWith('.' + values.link)))) return [];
    }
    let attachmentUrls=[];try{attachmentUrls=JSON.parse(message.attachmentsJson||'[]')}catch{}
    if(!Array.isArray(attachmentUrls))attachmentUrls=[];
    const attachments=[...new Set([message.imageUrl,...attachmentUrls].filter(url=>typeof url==='string'&&url))].map(imageUrl=>({...message,imageUrl}));
    const filenames=attachments.map(filenameFor);
    if (values.filename && !filenames.some(filename=>filename.includes(values.filename))) return [];
    if (values.ext && !filenames.some(filename=>filename.includes('.')&&filename.split('.').at(-1)===values.ext.replace(/^\./,''))) return [];
    for (const wanted of lists.has || []) {
      if (wanted === 'link') continue;
      const has = wanted === 'sound' ? 'audio' : wanted;
      const indicators = {
        file: attachments.length>0, poll: Boolean(message.poll),
        embed: Boolean(message.embeds?.length), reply: Boolean(message.replyToId),
        edited: Boolean(message.updatedAt&&+localDate(message.updatedAt)>stamp+1000), forward: Boolean(message.forwardedFromId || message.forwardedDisplayName),
      };
      const matches = Object.hasOwn(extensionGroups, has) || has === 'gif'
        ? attachments.some(attachment=>searchAttachmentKind(attachment) === has) : indicators[has] === true;
      if (!matches) return [];
    }
    const score = [text, ...phrases].filter(Boolean).reduce((total, term) =>
      total + (content.split(term).length - 1) * 2 + Number(author.includes(term)), 0);
    return [{ message, stamp, score }];
  }).sort((a, b) => (values.sort === 'relevance' ? b.score - a.score : 0) ||
    direction * (a.stamp - b.stamp || Number(a.message.id) - Number(b.message.id)))
    .map(({ message }) => message);
}
