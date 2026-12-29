const grid = document.getElementById('grid');
const share = document.getElementById('share');
const audio = document.getElementById('audio');
let sources = [];
let kind = 'screen';
let selected = null;

function render() {
  grid.textContent = '';
  const list = sources.filter(source => source.kind === kind);
  if (!list.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = kind === 'screen' ? 'No screens found.' : 'No windows to share.';
    grid.append(empty);
  }
  for (const source of list) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'source';
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', String(selected === source.id));
    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    if (source.thumbnail) { const img = document.createElement('img'); img.src = source.thumbnail; img.alt = ''; thumb.append(img); }
    const name = document.createElement('div');
    name.className = 'name';
    if (source.icon) { const icon = document.createElement('img'); icon.src = source.icon; icon.alt = ''; name.append(icon); }
    const label = document.createElement('span');
    label.textContent = source.name;
    label.title = source.name;
    name.append(label);
    button.append(thumb, name);
    button.addEventListener('click', () => { selected = source.id; share.disabled = false; render(); });
    button.addEventListener('dblclick', () => { selected = source.id; go(); });
    grid.append(button);
  }
}

function go() { if (selected) window.mootedPicker.choose({id: selected, audio: audio.checked}); }

for (const tab of document.querySelectorAll('[role=tab]')) {
  tab.addEventListener('click', () => {
    kind = tab.dataset.kind;
    for (const other of document.querySelectorAll('[role=tab]')) other.setAttribute('aria-selected', String(other === tab));
    render();
  });
}
share.addEventListener('click', go);
document.getElementById('cancel').addEventListener('click', () => window.mootedPicker.choose(null));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') window.mootedPicker.choose(null);
  if (event.key === 'Enter' && selected) go();
});

window.mootedPicker.sources().then(data => {
  if (!data) return;
  sources = data.sources;
  // System audio only makes sense when the page asked for audio; the web client currently shares video only.
  document.getElementById('audio-row').hidden = !data.audioRequested;
  const firstScreen = sources.find(source => source.kind === 'screen');
  if (firstScreen) { selected = firstScreen.id; share.disabled = false; }
  render();
});
