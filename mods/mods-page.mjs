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
const statTypes = {body: 'Body', propulsion: 'Propulsion', research: 'Research',
  sensor: 'Sensor', structure: 'Structure', weapons: 'Weapon'};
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
  body.replaceChildren(...rows.map(([item, stock, mod]) => {
    const row = node('tr');
    const label = node('th', item);
    label.scope = 'row';
    row.append(label, node('td', valueText(stock)), node('td', valueText(mod), 'mods-new-value'));
    return row;
  }));
}

function statChangeGroup({item, id, file, added, fields}, hash, stock) {
  const disclosure = node('details', undefined, 'mods-stat-info');
  const heading = node('summary');
  const toggle = node('span', undefined, 'mods-stat-toggle');
  toggle.setAttribute('aria-hidden', 'true');
  const filename = file.split('/').at(-1).replace(/\.json$/, '');
  const kind = statTypes[filename];
  const count = `${fields.length} ${fields.length === 1 ? 'stat' : 'stats'}`;
  heading.append(toggle, node('span', item, 'mods-stat-name'),
    node('span', kind ? `${kind} · ${count}` : count, 'mods-stat-count'));
  disclosure.append(heading);

  const preview = node('div', undefined, 'mods-item-preview');
  const content = node('div', undefined, 'mods-stat-content');
  let tableRendered = false;
  let previewRequested = false;
  disclosure.addEventListener('toggle', async () => {
    if (!disclosure.open) return;
    if (!tableRendered) {
      tableRendered = true;
      const [wrapper, body] = table(['Stat', stock, 'Archive value']);
      fillRows(body, fields.map(([property, original, value]) => [fieldName(property), original, value]));
      content.append(preview, wrapper, node('small', `${added ? 'New entry · ' : ''}${file}`));
      disclosure.append(content);
    }
    if (previewRequested) return;
    previewRequested = true;
    preview.replaceChildren(node('small', 'Loading item details…'));
    try {
      const {showItemPreview} = await import('./item-preview.mjs?v=20261204-real-label');
      await showItemPreview(preview, disclosure, {hash, file, id});
    } catch {
      previewRequested = false;
      preview.replaceChildren(node('small', 'Item preview unavailable.'));
    }
  });
  return disclosure;
}

function renderComparison(data) {
  const stock = `Real ${data.stockVersion}`;
  if (data.highlights.length) {
    const [wrapper, body] = table(['Gameplay change', stock, 'With mod']);
    fillRows(body, data.highlights.map(([item, original, mod]) => [
      item, typeof original === 'string' ? original.replace(/^Stock /, 'Base-game ') : original, mod
    ]));
    comparison.append(node('h3', 'Gameplay changes'), wrapper);
  }
  if (data.changes.length) {
    const filters = node('label', 'Filter stat changes', 'mods-filter');
    const search = node('input');
    search.type = 'search';
    filters.append(search);
    const changes = node('div', undefined, 'mods-stat-groups');
    const empty = node('p', 'No matching changes.');
    const renderGroups = () => {
      const query = search.value.trim().toLowerCase();
      const matching = [];
      for (const change of data.changes) {
        const fields = `${change.item} ${change.id} ${change.file}`.toLowerCase().includes(query)
          ? change.fields
          : change.fields.filter(([property]) => `${property} ${fieldName(property)}`.toLowerCase().includes(query));
        if (fields.length) matching.push(statChangeGroup({...change, fields}, data.hash, stock));
      }
      changes.replaceChildren(...matching);
      changes.hidden = !matching.length;
      empty.hidden = Boolean(matching.length);
    };
    search.addEventListener('input', renderGroups);
    renderGroups();
    comparison.append(node('h3', 'Stat changes'));
    if (data.hasPatches) comparison.append(node('p', 'These are the values in each included patch compared with the base game. Scripts and other archives can determine which values apply during a match.'));
    comparison.append(filters, changes, empty);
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
      ? 'A base-game comparison is unavailable for this exact archive.'
      : 'This match recorded a mod name. Open the original archive in Compare local files to compare it with the base game.';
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
