'use strict';
const bridge = window.mootedOverlay, $ = id => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const ICONS = {
  muted: ['M9 9v3a3 3 0 0 0 5 2.2M15 9.3V5a3 3 0 0 0-5.9-.7', 'M17 16.9A7 7 0 0 1 5 12v-2M19 10v2c0 .8-.1 1.5-.4 2.2', 'M12 19v3', 'M2 2l20 20'],
  deafened: ['M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7c0-1.6.4-3 1.200-4.300M8 4a9 9 0 0 1 13 8v5', 'M2 2l20 20'],
};
let state = null, drag = null;

function element(name, className, content) {
  const node = document.createElement(name);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}
function icon(kind) {
  const svg = document.createElementNS(SVG, 'svg');
  for (const [name, value] of Object.entries({viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', role: 'img', 'aria-label': kind})) svg.setAttribute(name, value);
  for (const d of ICONS[kind]) { const line = document.createElementNS(SVG, 'path'); line.setAttribute('d', d); svg.append(line); }
  return svg;
}

const people = new Map();
function drawPerson(person) {
  let row = people.get(person.id);
  if (!row) { row = element('li'); row.append(element('span', 'face'), element('span', 'name')); people.set(person.id, row); }
  row.className = person.speaking && !person.muted && !person.deafened ? 'speaking' : '';
  // Redrawn only when something but speaking changed, so pictures never flicker.
  const look = JSON.stringify([person.name, person.avatar, person.muted, person.deafened]);
  if (row.dataset.look !== look) {
    row.dataset.look = look;
    const [face, name] = row.children, initial = person.name.slice(0, 1).toUpperCase();
    face.replaceChildren();
    if (person.avatar) { const image = element('img'); image.alt = ''; image.src = person.avatar; image.onerror = () => { face.textContent = initial; }; face.append(image); } else face.textContent = initial;
    name.replaceChildren(element('span', '', person.name));
    if (person.deafened) name.append(icon('deafened')); else if (person.muted) name.append(icon('muted'));
  }
  return row;
}

const cards = new Map();
function drawNote(note, unlocked) {
  let card = cards.get(note.id);
  if (card && card.unlocked === unlocked) return card.node;
  const node = element('article', 'note'), top = element('div'), words = element('div');
  if (note.icon) { const image = element('img'); image.alt = ''; image.src = note.icon; top.append(image); }
  words.append(element('b', '', note.title), element('p', '', note.body)); top.append(words); node.append(top);
  if (unlocked && note.target) {
    const form = element('form'), input = element('input'), send = element('button', 'send', 'Send'), open = element('button', '', 'Open'), status = element('div');
    input.placeholder = 'Reply'; input.setAttribute('aria-label', `Reply to ${note.title}`); input.maxLength = 2000; open.type = 'button'; status.setAttribute('role', 'status');
    open.onclick = () => bridge.action({type: 'open', id: note.id});
    form.onsubmit = event => {
      event.preventDefault();
      if (!input.value.trim() || input.disabled) return;
      input.disabled = true; status.className = ''; status.textContent = 'Sending…';
      bridge.action({type: 'reply', id: note.id, text: input.value});
    };
    form.append(input, send, open); node.append(form, status);
    card = {node, unlocked, input, status};
  } else card = {node, unlocked};
  cards.set(note.id, card);
  return node;
}
bridge.onReplied(result => {
  const card = cards.get(result.id);
  if (!card?.input) return;
  card.input.disabled = false;
  card.status.className = result.ok ? '' : 'bad';
  card.status.textContent = result.ok ? 'Sent' : result.error || 'Could not send. Try again.';
  if (result.ok) card.input.value = '';
});

function put() {
  const box = $('voice');
  box.style.left = Math.round(state.place.x * Math.max(0, innerWidth - box.offsetWidth)) + 'px';
  box.style.top = Math.round(state.place.y * Math.max(0, innerHeight - box.offsetHeight)) + 'px';
}
const same = (parent, nodes) => { if (parent.children.length !== nodes.length || nodes.some((node, index) => parent.children[index] !== node)) parent.replaceChildren(...nodes); };

bridge.onState(next => {
  if (drag) next.place = state.place;
  state = next;
  const {unlocked, voice} = state;
  document.body.classList.toggle('unlocked', unlocked);
  document.body.style.setProperty('--opacity', state.opacity / 100);
  $('bar').hidden = !unlocked;
  $('place').textContent = voice ? voice.channel || 'In a call' : 'Not in a call';
  $('close').textContent = `Back to game (${state.key})`;
  for (const id of ['mute', 'deafen', 'leave']) $(id).hidden = !voice;
  $('mute').textContent = voice?.muted ? 'Unmute' : 'Mute'; $('mute').classList.toggle('on', Boolean(voice?.muted));
  $('deafen').textContent = voice?.deafened ? 'Undeafen' : 'Deafen'; $('deafen').classList.toggle('on', Boolean(voice?.deafened));
  const rows = state.people.map(drawPerson);
  for (const id of people.keys()) if (!state.people.some(person => person.id === id)) people.delete(id);
  same($('people'), rows.length || !unlocked ? rows : [element('li', 'none', 'People in your call show here.')]);
  $('voice').hidden = !unlocked && !rows.length;
  const list = $('notes');
  list.className = unlocked ? '' : state.corner.replace('-', ' ');
  // Newest first, except in a bottom corner, where the newest sits nearest the edge.
  const ordered = unlocked || state.corner.startsWith('top') ? [...state.notes].reverse() : state.notes, drawn = ordered.map(note => drawNote(note, unlocked));
  if (!list.titled) { list.titled = element('h2', '', 'Messages'); list.empty = element('p', 'none', 'New messages show here while you play.'); }
  same(list, unlocked ? [list.titled, ...(drawn.length ? drawn : [list.empty])] : drawn);
  for (const id of cards.keys()) if (!state.notes.some(note => note.id === id)) cards.delete(id);
  put();
});

document.addEventListener('click', event => { const button = event.target.closest('[data-action]'); if (button) bridge.action({type: button.dataset.action}); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') bridge.action({type: 'close'}); });
addEventListener('resize', () => { if (state) put(); });

const box = $('voice');
box.addEventListener('pointerdown', event => {
  if (!state?.unlocked || event.button !== 0) return;
  drag = {x: event.clientX - box.offsetLeft, y: event.clientY - box.offsetTop};
  box.setPointerCapture(event.pointerId); box.classList.add('dragging');
});
box.addEventListener('pointermove', event => {
  if (!drag) return;
  const share = (value, room) => (room > 0 ? Math.min(1, Math.max(0, value / room)) : 0);
  state.place = {x: share(event.clientX - drag.x, innerWidth - box.offsetWidth), y: share(event.clientY - drag.y, innerHeight - box.offsetHeight)};
  put();
});
const drop = () => { if (!drag) return; drag = null; box.classList.remove('dragging'); bridge.action({type: 'place', ...state.place}); };
box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
