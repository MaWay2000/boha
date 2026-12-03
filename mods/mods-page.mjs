import catalog from './catalog.mjs?v=20261203-match-mods-1';

const select = document.getElementById('mod-selection');
const title = document.getElementById('mod-title');
const summary = document.getElementById('mod-summary');
const comparison = document.getElementById('mod-comparison');
const identity = document.getElementById('mod-identity');
const fingerprint = document.getElementById('mod-fingerprint');
const params = new URLSearchParams(location.search);
const hashPattern = /^[a-f0-9]{64}$/;
const recorded = [...new Set((params.get('mod') || '').toLowerCase().split(',').filter(hash => hashPattern.test(hash)))];
const legacyName = params.get('name')?.trim();
const catalogHashes = Object.keys(catalog).sort((a, b) => catalog[a].name.localeCompare(catalog[b].name));
const choices = recorded.length ? recorded : catalogHashes;
const duplicateNames = new Set(catalogHashes.map(hash => catalog[hash].name)
  .filter((name, index, names) => names.indexOf(name) !== index));
const fieldLabels = { buildPower: 'Build cost (power)', buildPoints: 'Build points', hitpoints: 'Hit points',
  requiredResearch: 'Required research', researchPower: 'Research cost (power)', researchPoints: 'Research points' };
const fieldName = key => fieldLabels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2');
let currentRequest;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function valueText(value) {
  if (value === null || value === undefined) return '—';
  if (Array.isArray(value)) return value.length ? value.map(valueText).join(', ') : 'None';
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

function table(headers) {
  const wrapper = node('div', undefined, 'mods-table-wrap');
  const grid = node('table');
  const head = grid.createTHead().insertRow();
  for (const header of headers) {
    const column = node('th', header);
    column.scope = 'col';
    head.append(column);
  }
  wrapper.append(grid);
  return [wrapper, grid.createTBody()];
}

function fillRows(body, rows) {
  body.replaceChildren(...rows.map(([item, stock, mod, detail]) => {
    const row = node('tr');
    const label = node('th', item);
    label.scope = 'row';
    if (detail) label.append(node('small', detail));
    row.append(label, node('td', valueText(stock)), node('td', valueText(mod), 'mods-new-value'));
    return row;
  }));
}

function renderComparison(data) {
  const stock = `Stock ${data.stockVersion}`;
  if (data.highlights.length) {
    const [wrapper, body] = table(['Gameplay change', stock, 'With mod']);
    fillRows(body, data.highlights);
    comparison.append(node('h3', 'Gameplay changes'), wrapper);
  }
  if (data.changes.length) {
    const filters = node('label', 'Filter stat changes', 'mods-filter');
    const search = node('input');
    search.type = 'search';
    filters.append(search);
    const [wrapper, body] = table(['Item and stat', stock, 'Archive value']);
    const empty = node('p', 'No matching changes.');
    const rows = data.changes.flatMap(change => change.fields.map(([property, original, value]) => [
      `${change.item} · ${fieldName(property)}`, original, value,
      `${change.added ? 'New entry · ' : ''}${change.file}`
    ]));
    const renderRows = () => {
      const query = search.value.trim().toLowerCase();
      const matching = rows.filter(([item, , , file]) => `${item} ${file}`.toLowerCase().includes(query));
      fillRows(body, matching);
      wrapper.hidden = !matching.length;
      empty.hidden = Boolean(matching.length);
    };
    search.addEventListener('input', renderRows);
    renderRows();
    comparison.append(node('h3', 'Stat changes'));
    if (data.hasPatches) comparison.append(node('p', 'These are the values in each included patch compared with stock. Scripts and other archives can determine which values apply during a match.'));
    comparison.append(filters, wrapper, empty);
  }
  const files = node('details');
  files.append(node('summary', `Archive contents (${data.files.length} files)`));
  const list = node('ul', undefined, 'mods-files');
  list.append(...data.files.map(file => node('li', file)));
  files.append(list);
  comparison.append(files);
}

async function openMod(hash) {
  currentRequest?.abort();
  comparison.replaceChildren();
  comparison.hidden = true;
  identity.open = false;
  identity.hidden = !hash;
  fingerprint.textContent = hash;
  const entry = catalog[hash];
  title.textContent = entry?.name || legacyName || 'Recorded mod';
  if (!entry) {
    summary.textContent = hash
      ? 'A stock comparison is unavailable for this exact archive.'
      : 'This match recorded a mod name. Open the original archive in Compare local files to compare it with stock.';
    return;
  }
  summary.textContent = entry.summary;
  const request = new AbortController();
  currentRequest = request;
  try {
    const response = await fetch(new URL(`./${hash}.json`, import.meta.url), {signal: request.signal});
    if (!response.ok) throw new Error('Comparison unavailable');
    const data = await response.json();
    if (request.signal.aborted) return;
    if (data.hash !== hash) throw new Error('Archive mismatch');
    renderComparison(data);
    comparison.hidden = false;
  } catch (error) {
    if (!request.signal.aborted) summary.textContent = `${entry.summary} The comparison could not be loaded.`;
  }
}

const preferred = choices.includes(params.get('archive')) ? params.get('archive')
  : recorded[0] || catalogHashes.find(hash => catalog[hash].name === '2x Module Cost Mod');
for (const hash of choices) {
  const entry = catalog[hash];
  const label = entry && !duplicateNames.has(entry.name) ? entry.name : `${entry?.name || 'Recorded mod'} · ${hash.slice(0, 8)}`;
  select.add(new Option(label, hash));
}
const nameOnly = Boolean(legacyName && !recorded.length);
if (nameOnly) select.add(new Option(legacyName, ''), 0);
select.value = nameOnly ? '' : preferred || '';
document.getElementById('mod-catalog-link').hidden = !recorded.length && !nameOnly;
document.getElementById('mod-selection-note').hidden = recorded.length < 2;
select.addEventListener('change', () => {
  params.set('archive', select.value);
  history.replaceState(null, '', `?${params}`);
  openMod(select.value);
});
openMod(select.value);
