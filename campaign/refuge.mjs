import {campaignProfiles} from './progress.mjs?v=front240';
import {refreshWaveHoster} from '../stats/wavehoster-loader.mjs?v=20261124-arc-live-1';

const search = document.querySelector('input');
const status = document.querySelector('#status');
const rows = document.querySelector('#rows');
const more = document.querySelector('#more');
const labels = ['Player','Mission 1','Mission 2','Mission 3'];
let profiles = [], limit = 10, updated = '', current = null;
let beta = null;
const expanded = new Set();

function addRow(cells, profile) {
  const heading = !profile;
  const row = document.createElement('div');
  row.className = 'row';
  row.setAttribute('role','row');
  cells.forEach(([text,style], index) => {
    const cell = document.createElement('span');
    cell.setAttribute('role',heading ? 'columnheader' : 'cell');
    if (!heading && index) cell.dataset.mission = labels[index];
    cell.className = style || '';
    cell.textContent = text;
    if (index === 3 && profile?.runs.length) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      const count = profile.runs.length;
      summary.textContent = count + (count === 1 ? ' attempt' : ' attempts');
      details.append(summary);
      details.open = expanded.has(profile.id);
      details.addEventListener('toggle', () => {
        if (details.isConnected) details.open ? expanded.add(profile.id) : expanded.delete(profile.id);
      });
      for (const run of profile.runs) {
        const line = document.createElement('p');
        const time = Math.floor(run.seconds/60) + ':' + String(run.seconds%60).padStart(2,'0');
        line.textContent = new Date(run.date).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}) +
          '\n' + run.label + ' · ' + time;
        details.append(line);
      }
      cell.append(details);
    }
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
  addRow(labels.map(label => [label]));
  for (const p of matches.slice(0,limit)) {
    const missions = p.best.map((result,i) => !(i === 2 ? beta : current) ? ['Unavailable','none'] : !result ? ['No record','none'] :
      [result.label, result.won ? 'won' : '']);
    addRow([[p.name],...missions],p);
  }
}
search.addEventListener('input', () => {limit = 10; render();});
more.addEventListener('click', () => {limit += 10; render();});

async function loadBeta() {
  const response = await fetch('stats/published/last-refuge-m3.json',{cache:'no-cache',signal:AbortSignal.timeout(6000)});
  if (!response.ok) throw Error();
  const data = await response.json();
  if (data?.format !== 1 || !Array.isArray(data.runs)) throw Error();
  return data.runs;
}

async function load() {
  try {
    const [main,front] = await Promise.allSettled([refreshWaveHoster({current}),loadBeta()]);
    if (main.status === 'fulfilled') current = main.value.record;
    if (front.status === 'fulfilled') beta = front.value;
    if (!current && !beta) throw Error();
    profiles = campaignProfiles(current?.snapshot ?? {groups:[],games:[]}, beta ?? []);
    updated = current ? 'M1–2 results from ' + new Date(current.snapshot.generatedAt).toLocaleString() : 'M1–2 unavailable';
    updated += front.status === 'fulfilled' ? ' · ' + beta.length + (beta.length === 1 ? ' M3 attempt' : ' M3 attempts') :
      beta ? ' · Saved M3 results' : ' · M3 unavailable';
    search.disabled = false;
    render();
  } catch {
    status.textContent = 'Campaign records are temporarily unavailable. Retrying in one minute.';
  } finally {
    setTimeout(() => { if (!document.hidden) load(); else document.addEventListener('visibilitychange', load, {once:true}); }, 60000);
  }
}
load();
