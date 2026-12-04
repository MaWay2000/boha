import catalog from './catalog.mjs?v=20261204-archive-list';

const archiveList = document.getElementById('mod-selection');
const title = document.getElementById('mod-title');
const summary = document.getElementById('mod-summary');
const comparison = document.getElementById('mod-comparison');
const identity = document.getElementById('mod-identity');
const fingerprint = document.getElementById('mod-fingerprint');
const params = new URLSearchParams(location.search);
const hashPattern = /^[a-f0-9]{64}$/;
const recorded = [...new Set((params.get('mod') || '').toLowerCase().split(',').filter(hash => hashPattern.test(hash)))];
const legacyName = params.get('name')?.trim();
const fieldLabels = { buildPower: 'Build cost (power)', buildPoints: 'Build points', hitpoints: 'Hit points',
  redStructures: 'Replaced structures', resultStructures: 'Unlocked structures',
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
  body.replaceChildren(...rows.flatMap(([item, stock, mod, detail, definition], index) => {
    const row = node('tr');
    const label = node('th', detail ? undefined : item);
    label.scope = 'row';
    row.append(label, node('td', valueText(stock)), node('td', valueText(mod), 'mods-new-value'));
    const result = [row];
    if (detail) {
      const info = node('details', undefined, 'mods-stat-info');
      const heading = node('summary');
      const toggle = node('span', undefined, 'mods-stat-toggle');
      toggle.setAttribute('aria-hidden', 'true');
      heading.append(toggle, node('span', item));
      info.append(heading, node('small', detail));
      label.append(info);
      if (definition) result.push(itemPreviewRow(info, heading, definition, index));
    }
    return result;
  }));
}

function itemPreviewRow(disclosure, heading, definition, index) {
  const row = node('tr', undefined, 'mods-item-preview-row');
  row.hidden = true;
  row.id = `mods-item-preview-${index}`;
  heading.setAttribute('aria-controls', row.id);
  const cell = node('td');
  cell.colSpan = 3;
  const preview = node('div', undefined, 'mods-item-preview');
  cell.append(preview);
  row.append(cell);

  let requested = false;
  disclosure.addEventListener('toggle', async () => {
    row.hidden = !disclosure.open || !preview.childElementCount;
    if (!disclosure.open || requested) return;
    requested = true;
    row.hidden = false;
    preview.replaceChildren(node('small', 'Loading item details…'));
    try {
      const {showItemPreview} = await import('./item-preview.mjs?v=20261204-model-stats-layout');
      await showItemPreview(preview, disclosure, definition);
    } catch {
      requested = false;
      preview.replaceChildren(node('small', 'Item preview unavailable.'));
    }
    row.hidden = !disclosure.open || !preview.childElementCount;
  });
  return row;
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
      `${change.added ? 'New entry · ' : ''}${change.file}`,
      {hash: data.hash, file: change.file, id: change.id, property}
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

const groups = new Map();
for (const [hash, entry] of Object.entries(catalog)) {
  if (!groups.has(entry.name)) groups.set(entry.name, []);
  groups.get(entry.name).push(hash);
}
const sortedGroups = [...groups].sort(([a], [b]) => a.localeCompare(b));
for (const hashes of groups.values()) {
  hashes.sort((a, b) => (catalog[b].buildTimestamp || '').localeCompare(catalog[a].buildTimestamp || ''));
}

const nameOnly = Boolean(legacyName && !recorded.length);
const preferred = params.get('archive');
const selected = recorded.length
  ? (recorded.includes(preferred) ? preferred : recorded[0])
  : (Object.hasOwn(catalog, preferred) ? preferred : nameOnly ? '' : sortedGroups[0]?.[1][0]);
let activeChoice;

function archiveChoice(hash, label, version) {
  const choice = node('button', label, 'mods-archive-choice');
  choice.type = 'button';
  if (version) choice.append(node('small', version));
  if (hash === selected) {
    choice.setAttribute('aria-current', 'true');
    activeChoice = choice;
  }
  choice.addEventListener('click', () => {
    activeChoice?.removeAttribute('aria-current');
    choice.setAttribute('aria-current', 'true');
    activeChoice = choice;
    params.set('archive', hash);
    history.replaceState(null, '', `?${params}`);
    openMod(hash);
  });
  return choice;
}

function appendArchive(hash, label, version) {
  const item = node('li');
  item.append(archiveChoice(hash, label, version));
  archiveList.append(item);
}

function appendGroup(name, [latest, ...older]) {
  if (!older.length) {
    appendArchive(latest, name);
    return;
  }
  const item = node('li');
  const row = node('div', undefined, 'mods-archive-row');
  const versions = node('ul', undefined, 'mods-versions');
  versions.id = `mod-versions-${latest}`;
  for (const hash of older) {
    const version = node('li');
    version.append(archiveChoice(hash, hash.slice(0, 8), catalog[hash].buildTimestamp?.slice(0, 10)));
    versions.append(version);
  }
  const toggle = node('button', undefined, 'mods-versions-toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', versions.id);
  const setExpanded = expanded => {
    versions.hidden = !expanded;
    toggle.textContent = expanded ? '−' : '+';
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', `${expanded ? 'Hide' : 'Show'} older versions of ${name}`);
  };
  setExpanded(older.includes(selected));
  toggle.addEventListener('click', () => setExpanded(versions.hidden));
  row.append(archiveChoice(latest, name, `Latest · ${latest.slice(0, 8)}`), toggle);
  item.append(row, versions);
  archiveList.append(item);
}

if (recorded.length) {
  for (const hash of recorded) {
    const entry = catalog[hash];
    appendArchive(hash, entry?.name || 'Recorded mod',
      !entry || groups.get(entry.name).length > 1 ? hash.slice(0, 8) : '');
  }
} else {
  if (nameOnly) appendArchive('', legacyName);
  for (const [name, hashes] of sortedGroups) appendGroup(name, hashes);
}
document.getElementById('mod-catalog-link').hidden = !recorded.length && !nameOnly;
document.getElementById('mod-selection-note').hidden = recorded.length < 2;
openMod(selected || '');
