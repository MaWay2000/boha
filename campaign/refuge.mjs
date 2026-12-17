import {campaignProfiles} from './progress.mjs';
import {refreshWaveHoster} from '../stats/wavehoster-loader.mjs?v=20261124-arc-live-1';

const search = document.querySelector('input');
const status = document.querySelector('#status');
const rows = document.querySelector('#rows');
const more = document.querySelector('#more');
const labels = ['Player','Mission 1','Mission 2','Mission 3'];
let profiles = [], limit = 10, updated = '', current = null;

function addRow(cells, heading = false) {
  const row = document.createElement('div');
  row.className = 'row';
  row.setAttribute('role','row');
  cells.forEach(([text,style], index) => {
    const cell = document.createElement('span');
    cell.setAttribute('role',heading ? 'columnheader' : 'cell');
    if (!heading && index) cell.dataset.mission = labels[index];
    cell.className = style || '';
    cell.textContent = text;
    row.append(cell);
  });
  rows.append(row);
}

function render() {
  const key = search.value.trim().toLowerCase();
  const matches = key ? profiles.filter(p => [...p.names].some(n => n.toLowerCase().includes(key))) : profiles;
  rows.replaceChildren();
  status.textContent = (matches.length ? matches.length + (matches.length === 1 ? ' profile' : ' profiles') :
    key ? 'No matching profile' : 'No verified results yet') + ' · ' + updated;
  more.hidden = limit >= matches.length;
  if (!matches.length) return;
  addRow(labels.map(label => [label]),true);
  for (const p of matches.slice(0,limit)) {
    const missions = p.best.map(result => !result ? ['No record','none'] :
      [result.label, result.won ? 'won' : '']);
    const invite = p.best.every(result => result?.won) ? ['Both wins recorded','eligible'] : ['Requires both wins','none'];
    addRow([[p.name],...missions,invite]);
  }
}
search.addEventListener('input', () => {limit = 10; render();});
more.addEventListener('click', () => {limit += 10; render();});

async function load() {
  try {
    const {record,liveAvailable} = await refreshWaveHoster({current});
    if (record.snapshot !== current?.snapshot) profiles = campaignProfiles(record.snapshot);
    current = record;
    updated = (liveAvailable && record.source === 'live' ? 'Updated ' : 'Saved results from ') +
      new Date(record.snapshot.generatedAt).toLocaleString();
    search.disabled = false;
    render();
  } catch {
    status.textContent = 'Campaign records are temporarily unavailable. Retrying in one minute.';
  } finally {
    setTimeout(() => { if (!document.hidden) load(); else document.addEventListener('visibilitychange', load, {once:true}); }, 60000);
  }
}
load();
