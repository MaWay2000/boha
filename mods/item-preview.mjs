import { Box3, Group, Mesh, MeshLambertMaterial, TextureLoader, Vector3 } from '../mapmaker/js/three.module.js';
import { parsePie } from '../mapmaker/js/pie.js';
import { drawSoftwareUnit } from '../mapmaker/js/softwareUnitPreview.js';

const relations = {
  resultStructures: 'Unlocks', redStructures: 'Replaces',
  resultWeapons: 'Unlocks', redWeapons: 'Replaces',
  resultBodies: 'Unlocks', redBodies: 'Replaces'
};
const labels = {
  hitpoints: 'Hit points', armour: 'Armor', thermal: 'Thermal armor', buildPower: 'Build cost',
  buildPoints: 'Build points', resistance: 'Resistance', damage: 'Damage',
  radiusDamage: 'Splash damage', minRange: 'Minimum range', shortRange: 'Short range',
  longRange: 'Maximum range', shortHit: 'Short-range accuracy', longHit: 'Long-range accuracy',
  numRounds: 'Rounds per salvo', armourKinetic: 'Kinetic armor', armourHeat: 'Thermal armor',
  weight: 'Weight', weaponSlots: 'Weapon slots', speed: 'Speed', turnSpeed: 'Turn speed', range: 'Range'
};
const formatter = new Intl.NumberFormat(undefined, {maximumFractionDigits: 2});
const assetPath = file => new URL(`./preview-assets/${file}`, import.meta.url);
const geometries = new Map();
const textures = new Map();
let archiveIndex;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

async function load(url, format) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Preview asset unavailable');
  return response[format]();
}

function cached(cache, key, read) {
  if (!cache.has(key)) {
    cache.set(key, read().catch(error => {
      cache.delete(key);
      throw error;
    }));
  }
  return cache.get(key);
}

function connector(geometry, slot) {
  const point = geometry?.userData.connectors?.[slot];
  return point ? new Vector3(point[0], point[2], point[1]) : new Vector3();
}

async function assemble(parts) {
  const loaded = await Promise.all(parts.map(async ({pie, texture, role, slot}) => {
    const geometry = await cached(geometries, pie, async () => parsePie(await load(assetPath(pie), 'text')));
    const map = texture
      ? await cached(textures, texture, () => new TextureLoader().loadAsync(assetPath(texture).href)).catch(() => null)
      : null;
    return {geometry, map, role, slot};
  }));
  const group = new Group();
  const body = loaded.find(part => part.role === 'body');
  const mounts = new Map(loaded.filter(part => part.role === 'mount').map(part => [part.slot, part.geometry]));
  for (const {geometry, map, role, slot} of loaded) {
    const mesh = new Mesh(geometry, new MeshLambertMaterial({map, color: map ? 0xffffff : 0x96a1a6}));
    if (role === 'mount' || role === 'weapon') mesh.position.copy(connector(body?.geometry, slot));
    if (role === 'weapon') mesh.position.add(connector(mounts.get(slot), 0));
    group.add(mesh);
  }
  const bounds = new Box3().setFromObject(group);
  if (bounds.isEmpty()) throw new Error('Empty preview geometry');
  group.position.sub(bounds.getCenter(new Vector3()));
  return new Group().add(group);
}

async function mountModel(stage, item, disclosure) {
  const status = node('span', 'Loading 3D model…');
  stage.append(status);
  try {
    const model = await assemble(item.parts);
    if (!stage.isConnected) return;
    const canvas = node('canvas', undefined, 'mods-model-canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `3D model of ${item.name}`);
    const redraw = () => {
      if (disclosure.open && canvas.clientWidth) drawSoftwareUnit(model, canvas);
    };
    const controls = node('div', undefined, 'mods-model-controls');
    for (const [label, angle] of [['Rotate left', -Math.PI / 4], ['Rotate right', Math.PI / 4]]) {
      const button = node('button', label);
      button.type = 'button';
      button.addEventListener('click', () => {
        model.rotation.y += angle;
        redraw();
      });
      controls.append(button);
    }
    stage.replaceChildren(canvas, controls);
    redraw();
    disclosure.addEventListener('toggle', redraw);
  } catch {
    stage.replaceChildren(node('span', '3D model unavailable.'));
  }
}

function statValue(key, value) {
  if (key.toLowerCase().endsWith('range')) {
    const tiles = value / 128;
    return `${formatter.format(tiles)} ${tiles === 1 ? 'tile' : 'tiles'}`;
  }
  if (key.endsWith('Hit')) return `${formatter.format(value)}%`;
  if (key === 'buildPower') return `${formatter.format(value)} power`;
  return formatter.format(value);
}

function statsGrid(stats, stockStats, stockVersion) {
  const keys = [...new Set([...Object.keys(stats), ...Object.keys(stockStats || {})])]
    .filter(key => Number.isFinite(stats[key]) || Number.isFinite(stockStats?.[key]));
  if (!keys.length) return document.createDocumentFragment();
  const table = node('table', undefined, 'mods-item-stats');
  const header = table.createTHead().insertRow();
  const columns = stockStats ? ['Stat', 'Archive', `Stock ${stockVersion}`] : ['Stat', 'Archive'];
  for (const text of columns) {
    const column = node('th', text);
    column.scope = 'col';
    header.append(column);
  }
  const body = table.createTBody();
  for (const key of keys) {
    const row = body.insertRow();
    const label = node('th', labels[key] || key);
    label.scope = 'row';
    const archiveValue = Number.isFinite(stats[key]) ? statValue(key, stats[key]) : '—';
    const stockValue = Number.isFinite(stockStats?.[key]) ? statValue(key, stockStats[key]) : '—';
    row.append(label, node('td', archiveValue, stockStats && stats[key] !== stockStats[key] ? 'mods-new-value' : undefined));
    if (stockStats) row.append(node('td', stockValue, 'mods-stock-value'));
  }
  return table;
}

export async function showItemPreview(container, disclosure, {hash, file, id}) {
  archiveIndex ??= load(new URL('./item-previews.json?v=20261204-stock-preview', import.meta.url), 'json')
    .catch(error => {
      archiveIndex = undefined;
      throw error;
    });
  const archive = (await archiveIndex)[hash];
  const entries = Object.entries(archive?.rows[file]?.[id] || {});
  if (!container.isConnected) return;
  container.replaceChildren();
  for (const [relation, refs] of entries) {
    for (const ref of refs) {
      const item = archive.items[ref];
      const card = node('section', undefined, 'mods-item-card');
      const label = relations[relation];
      card.append(node('h4', label ? `${label} · ${item.name}` : item.name));
      card.append(node('small', `Archive ID · ${ref.slice(ref.lastIndexOf('/') + 1)}`, 'mods-item-id'));
      const body = node('div', undefined, 'mods-item-card-body');
      const stats = node('div', undefined, 'mods-item-card-stats');
      card.append(body);
      container.append(card);
      if (item.parts.length) {
        const stage = node('div', undefined, 'mods-model-stage');
        body.append(stage);
        void mountModel(stage, item, disclosure);
      }
      body.append(stats);
      if (!item.stockStats) stats.append(node('small', 'Archive-only item', 'mods-stat-baseline'));
      stats.append(statsGrid(item.stats, item.stockStats, archive.stockVersion));
      for (const {archive: weaponRef, stock} of item.weapons) {
        const weapon = archive.items[weaponRef];
        stats.append(node('h5', weapon?.name || `Stock weapon · ${stock.name}`));
        if (weapon && stock && weapon.name !== stock.name) {
          stats.append(node('small', `Stock weapon · ${stock.name}`, 'mods-stat-baseline'));
        }
        stats.append(statsGrid(weapon?.stats || {}, stock?.stats, archive.stockVersion));
      }
    }
  }
}
