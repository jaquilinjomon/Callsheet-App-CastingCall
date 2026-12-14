const KEY = 'callsheet';
const $ = (id) => document.getElementById(id);

// A link with #s=... is a read-only shared sheet. Otherwise we edit the saved one.
const shared = location.hash.startsWith('#s=');
const sharedSheet = shared ? Sheet.decodeSheet(location.hash.slice(3)) : null;
let sheet = shared ? sharedSheet || Sheet.emptySheet() : load();

function load() {
  try {
    return Sheet.cleanSheet(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return Sheet.emptySheet();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(sheet));
  } catch {
    $('status').textContent = 'This browser is blocking storage, so changes will not be kept.';
  }
}

// textContent (never innerHTML) keeps typed or shared text from running as code.
function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderList(listId, kind, title, detail) {
  const list = $(listId);
  list.replaceChildren();
  for (const item of Sheet.byTime(sheet[kind])) {
    const row = el('li', '');
    const body = el('div', '', 'body');
    body.append(el('strong', title(item)), el('span', detail(item)));
    row.append(el('time', item.time), body);
    if (!shared) {
      const actions = el('div', '', 'actions');
      const edit = el('button', 'Edit', 'link');
      edit.onclick = () => startEdit(kind, item);
      const remove = el('button', 'Remove', 'link');
      remove.onclick = () => {
        sheet[kind].splice(sheet[kind].indexOf(item), 1);
        update();
      };
      actions.append(edit, remove);
      row.append(actions);
    }
    list.append(row);
  }
  if (!sheet[kind].length) list.append(el('li', 'Nothing added yet.', 'empty'));
}

function render() {
  const day = sheet.date ? new Date(sheet.date + 'T00:00') : null;
  $('out-date').textContent = day && !isNaN(day)
    ? day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : 'Date not set';
  $('out-location').textContent = sheet.location || 'Location not set';
  $('out-call').textContent = sheet.call || '--:--';
  $('out-stats').replaceChildren(
    el('span', sheet.cast.length + ' cast'),
    el('span', sheet.scenes.length + (sheet.scenes.length === 1 ? ' scene' : ' scenes')),
  );
  renderList('out-cast', 'cast', (c) => c.name, (c) => 'as ' + c.character);
  renderList('out-scenes', 'scenes', (s) => 'Scene ' + s.number, (s) => s.description);
}

function update() {
  save();
  render();
}

// Editing = copy the item into its form; saving replaces the original.
const editing = { scenes: null, cast: null };

function startEdit(kind, item) {
  const form = $(kind === 'cast' ? 'cast-form' : 'scene-form');
  for (const [key, value] of Object.entries(item)) form.elements[key].value = value;
  editing[kind] = item;
  form.scrollIntoView({ behavior: 'smooth' });
}

function addOnSubmit(formId, kind) {
  $(formId).addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    const item = Object.fromEntries(new FormData(form));
    for (const key in item) item[key] = item[key].trim();
    if (Object.values(item).some((v) => !v)) return;
    const index = sheet[kind].indexOf(editing[kind]);
    if (index === -1) sheet[kind].push(item);
    else sheet[kind][index] = item;
    editing[kind] = null;
    form.reset();
    update();
  });
}

if (shared) {
  document.body.classList.add('shared');
  if (!sharedSheet) $('status').textContent = 'This link is broken or incomplete. Ask for it again.';
} else {
  for (const key of ['date', 'location', 'call']) {
    $(key).value = sheet[key];
    $(key).addEventListener('input', () => {
      sheet[key] = $(key).value;
      update();
    });
  }
  addOnSubmit('scene-form', 'scenes');
  addOnSubmit('cast-form', 'cast');

  $('example').onclick = () => {
    const hasData = sheet.scenes.length || sheet.cast.length || sheet.location;
    if (hasData && !confirm('Replace your sheet with the example?')) return;
    sheet = {
      date: '2026-12-20',
      location: 'Alappuzha beach',
      call: '06:00',
      cast: [
        { name: 'Meera', character: 'Anna', time: '06:45' },
        { name: 'Arun', character: 'Joseph', time: '08:00' },
      ],
      scenes: [
        { number: '1', description: 'Anna arrives at the jetty', time: '07:30' },
        { number: '2', description: 'Fishermen haul the nets', time: '09:15' },
        { number: '4', description: 'Argument on the boat', time: '14:00' },
      ],
    };
    for (const key of ['date', 'location', 'call']) $(key).value = sheet[key];
    update();
  };

  $('import').onclick = () => {
    const { scenes, skipped } = Sheet.parseScenes($('paste').value);
    sheet.scenes.push(...scenes);
    $('paste').value = skipped.join('\n');
    $('import-status').textContent =
      `Added ${scenes.length}.` + (skipped.length ? ` ${skipped.length} line(s) left in the box to fix.` : '');
    update();
  };

  $('share').onclick = async () => {
    const url = location.href.split('#')[0] + '#s=' + Sheet.encodeSheet(sheet);
    try {
      if (navigator.share) await navigator.share({ title: 'Call sheet', url });
      else {
        await navigator.clipboard.writeText(url);
        $('status').textContent = 'Link copied.';
      }
    } catch (error) {
      if (error.name !== 'AbortError') prompt('Copy this link:', url);
    }
  };
}

$('print').onclick = () => window.print();
window.addEventListener('hashchange', () => location.reload());
render();
