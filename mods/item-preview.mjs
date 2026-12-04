import { Box3, Group, Mesh, MeshLambertMaterial, TextureLoader, Vector3 } from '../mapmaker/js/three.module.js';
import { parsePie } from '../mapmaker/js/pie.js';
import { drawSoftwareUnit } from '../mapmaker/js/softwareUnitPreview.js';
import { appendResearchPathway } from './research-pathway.mjs?v=20261204-research-pathway';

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
const benefitDirection = {
  buildPower: -1, buildPoints: -1, minRange: -1,
  hitpoints: 1, armour: 1, thermal: 1, armourKinetic: 1, armourHeat: 1, resistance: 1,
  damage: 1, radiusDamage: 1, range: 1, longRange: 1, shortHit: 1, longHit: 1, numRounds: 1,
  weaponSlots: 1, speed: 1, turnSpeed: 1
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

function statsGrid({stats, stockDifferences}) {
  const list = node('dl', undefined, 'mods-item-stats');
  for (const [key, value] of Object.entries(stats)) {
    if (!Number.isFinite(value)) continue;
    const displayed = node('dd');
    const formatted = statValue(key, value);
    const stock = stockDifferences?.[key];
    if (Number.isFinite(stock) && stock !== value) {
      displayed.append(node('span', `Real ${statValue(key, stock)} →`, 'mods-stock-stat'), ' ');
      const direction = benefitDirection[key];
      if (direction) {
        const outcome = (value - stock) * direction > 0 ? 'Buff' : 'Nerf';
        const change = node('span', formatted, `mods-stat-${outcome.toLowerCase()}`);
        change.title = outcome;
        displayed.append(change, node('span', ` (${outcome.toLowerCase()})`, 'visually-hidden'));
      } else {
        displayed.append(formatted);
      }
    } else {
      displayed.append(formatted);
    }
    list.append(node('dt', labels[key] || key), displayed);
  }
  return list;
}

export async function showItemPreview(container, disclosure, {hash, file, id}) {
  archiveIndex ??= load(new URL('./item-previews.json?v=20261204-research-pathway', import.meta.url), 'json')
    .catch(error => {
      archiveIndex = undefined;
      throw error;
    });
  const archive = (await archiveIndex)[hash];
  const entries = Object.entries(archive?.rows[file]?.[id] || {});
  const topicPath = archive?.researchRows?.[file]?.[id];
  const renderPath = (target, path) => {
    if (path) appendResearchPathway(target, archive.research[path.context], path.unlocks);
  };
  if (!container.isConnected) return;
  container.replaceChildren();
  if (!entries.length) renderPath(container, topicPath);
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
      stats.append(statsGrid(item));
      for (const weaponId of item.weapons) {
        const weapon = archive.items[weaponId];
        stats.append(node('h5', weapon.name), statsGrid(weapon));
      }
      renderPath(card, (relation === 'item' && topicPath) || item.pathway);
    }
  }
}
