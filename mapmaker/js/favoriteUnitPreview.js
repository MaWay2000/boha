import {createLowFpsDetector, isPreviewVisible, freezePreviewItem} from './previewPerformance.mjs?v=20261113-low-fps-1';
import * as THREE from "./three.module.js";
import { buildDroidGroup, updateDroidAnimations } from "./droidGroup.js";
import { drawSoftwareUnit } from "./softwareUnitPreview.js?v=20261010-software-3d-1";

const PIES_BASE = new URL("../pies/", import.meta.url).href;
const TEX_BASE = new URL("../classic/texpages/texpages/", import.meta.url).href;
let definitionsPromise = null;
let activePreview = null;
let previewsPausedForPerformance = false;
const forceSoftwarePreview = ["2d", "software"].includes(new URLSearchParams(window.location.search).get("unitPreview"))
  || window.location.hash === "#unitPreview2d";

const FRIENDLY_COMPONENT_NAMES = new Map([
  ["Cyb-Wpn-Atmiss", "Scourge Missile"],
  ["Cyb-Wpn-Grenade", "Grenade Launcher"],
  ["Cyb-Wpn-Laser", "Flashlight Laser"],
  ["Cyb-Wpn-Rail1", "Needle Gun"],
  ["Cyb-Wpn-Thermite", "Thermite Flamer"],
  ["CyborgRotMG", "Assault Gun"],
  ["bTrikeMG", "Trike Machine Gun"],
  ["BusBody", "School Bus Body"],
  ["FireBody", "Fire Engine Body"],
  ["HeavyChopper", "Heavy Chopper"],
  ["ScavCamperBody", "Scavenger Camper"]
]);

function cleanPlaceholderName(value) {
  const name = String(value || "").trim();
  const placeholder = name.match(/^\*\s*(.*?)\s*\*$/);
  return (placeholder ? placeholder[1] : name).trim();
}

function friendlyComponentName(item, fallback = "") {
  const id = String(item?.id || "").trim();
  if (/^ZNULL/i.test(id)) return "";
  if (FRIENDLY_COMPONENT_NAMES.has(id)) return FRIENDLY_COMPONENT_NAMES.get(id);

  const name = cleanPlaceholderName(item?.name);
  if (name && !/^ZNULL/i.test(name) && name !== id) return name;

  const cleanFallback = cleanPlaceholderName(fallback);
  if (cleanFallback && !/^ZNULL/i.test(cleanFallback)) return cleanFallback;
  return "";
}

function withoutUnitCategory(name, droidType, isVtol = false) {
  const value = String(name || "").trim();
  const isCyborg = [5, 10, 11, 12].includes(droidType);
  if (!isCyborg && !isVtol) return value;
  let cleaned = value;
  if (isCyborg) cleaned = cleaned.replace(/\bcyborg\b/gi, " ");
  if (isVtol) cleaned = cleaned.replace(/\bvtol\b/gi, " ");
  return cleaned.replace(/\s{2,}/g, " ").trim();
}

function addPreviewStyles(doc = document) {
  if (doc.getElementById("favoriteUnitPreviewStyles")) return;
  const style = doc.createElement("style");
  style.id = "favoriteUnitPreviewStyles";
  style.textContent = `
    .stats-favorite-unit-preview {
      display: block;
      margin: 10px 0;
      border: 1px solid rgba(109, 232, 255, .2);
      border-radius: 12px;
      background: linear-gradient(115deg, rgba(9, 31, 43, .82), rgba(3, 11, 18, .58));
      box-shadow: inset 0 0 30px rgba(52, 205, 234, .035);
    }
    .stats-favorite-unit-performance-notice:not([hidden]) {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;
      gap: 10px; margin: 12px 16px; padding: 10px 12px;
      border: 1px solid #c8a15188; border-radius: 6px; background: #382d1633;
    }
    .stats-favorite-unit-performance-notice p { margin: 0; color: #edd8a8; font-size: .78rem; }
    .stats-favorite-unit-performance-notice button:focus-visible { outline: 2px solid #79e8ff; outline-offset: 3px; }
    .stats-favorite-unit-heading {
      display: block;
      padding: 14px 16px 0;
    }
    .stats-favorite-unit-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 16px 0;
    }
    .stats-favorite-unit-category-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      min-width: 0;
    }
    .stats-favorite-unit-category-tab {
      padding: 5px 12px;
      border: 1px solid rgba(109, 232, 255, .2);
      border-radius: 999px;
      color: var(--steel);
      background: rgba(3, 11, 18, .72);
      cursor: pointer;
      font: 600 .7rem "Oxanium", sans-serif;
    }
    .stats-favorite-unit-category-tab:hover,
    .stats-favorite-unit-category-tab:focus-visible,
    .stats-favorite-unit-category-tab.is-active {
      color: #fff;
      border-color: rgba(109, 232, 255, .68);
      background: rgba(49, 183, 210, .2);
      outline: none;
      box-shadow: 0 0 13px rgba(73, 221, 247, .12);
    }
    .stats-favorite-unit-gallery {
      display: grid;
      grid-template-columns: repeat(5, minmax(145px, 1fr));
      gap: 10px;
      padding: 12px 16px 16px;
      overflow-x: auto;
      overflow-y: hidden;
      scrollbar-color: rgba(83, 216, 241, .65) rgba(4, 18, 27, .7);
      scrollbar-width: thin;
    }
    .stats-favorite-unit-gallery::-webkit-scrollbar { height: 7px; }
    .stats-favorite-unit-gallery::-webkit-scrollbar-track { background: rgba(4, 18, 27, .7); }
    .stats-favorite-unit-gallery::-webkit-scrollbar-thumb {
      border-radius: 999px;
      background: rgba(83, 216, 241, .65);
    }
    .stats-favorite-unit-card {
      position: relative;
      min-width: 145px;
      height: 168px;
      overflow: hidden;
      border: 1px solid rgba(109, 232, 255, .14);
      border-radius: 10px;
      background:
        radial-gradient(circle at 50% 57%, rgba(71, 222, 245, .12), transparent 49%),
        rgba(3, 11, 18, .45);
    }
    .stats-favorite-unit-card:hover,
    .stats-favorite-unit-card:focus-within {
      border-color: rgba(109, 232, 255, .58);
      outline: none;
      box-shadow: 0 0 16px rgba(73, 221, 247, .13);
    }
    .stats-favorite-unit-details-trigger {
      position: absolute;
      inset: 0;
      z-index: 3;
      width: 100%;
      border: 0;
      background: transparent;
      cursor: pointer;
    }
    .stats-favorite-unit-details-trigger:focus-visible { outline: 2px solid #79e8ff; outline-offset: -3px; }
    .stats-favorite-unit-details {
      width: min(520px, calc(100vw - 24px));
      max-height: calc(100dvh - 32px);
      padding: clamp(14px, 4vw, 22px);
      overflow: auto;
      border: 1px solid #347b91;
      border-radius: 10px;
      background: #081822;
      color: var(--text, #e5f1ff);
    }
    .stats-favorite-unit-details::backdrop { background: rgba(2, 8, 14, .74); }
    .stats-favorite-unit-details header { display: flex; align-items: start; justify-content: space-between; gap: 12px; }
    .stats-favorite-unit-details :is(h2, h3) { margin: 0; color: #a1edff; }
    .stats-favorite-unit-details h2 { font-size: 1.25rem; }
    .stats-favorite-unit-details h3 { margin-top: 16px; font-size: .95rem; }
    .stats-favorite-unit-details p { margin: 8px 0; color: var(--steel, #a5bfd4); font-size: .85rem; }
    .stats-favorite-unit-details dl { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px 12px; margin: 7px 0 0; font-size: .9rem; }
    .stats-favorite-unit-details dt { color: var(--steel, #a5bfd4); }
    .stats-favorite-unit-details dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
    .stats-favorite-unit-stage {
      position: absolute;
      inset: 52px 6px 22px;
    }
    .stats-favorite-unit-stage canvas { display: block; width: 100%; height: 100%; }
    .stats-favorite-unit-message:not([hidden]) {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      margin: 0;
      padding: 14px;
      color: var(--muted);
      text-align: center;
      font-size: .72rem;
    }
    .stats-favorite-unit-card-info {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      z-index: 2;
      display: flex;
      padding: 10px;
      flex-direction: column;
      justify-content: flex-start;
      opacity: 1;
      color: var(--text);
      background: linear-gradient(rgba(2, 10, 16, .96), transparent 58%);
      transform: translateY(0);
      pointer-events: none;
    }
    .stats-favorite-unit-card-info strong {
      display: flex;
      flex-direction: column;
      line-height: 1.15;
    }
    .stats-favorite-unit-card-info strong span {
      display: block;
    }
    .stats-favorite-unit-card-info strong {
      font: 700 .74rem "Oxanium", sans-serif;
      line-height: 1.25;
    }
    .stats-favorite-unit-count {
      margin-top: auto;
      color: var(--steel);
      font-size: .68rem;
    }
    .stats-favorite-unit-empty {
      margin: 0;
      padding: 28px 16px 32px;
      color: var(--muted);
      text-align: center;
      font-size: .78rem;
    }
    .stats-favorite-unit-actions {
      display: flex;
      flex: 0 0 auto;
      justify-content: flex-end;
    }
    .stats-favorite-unit-show-all,
    .stats-favorite-unit-modal-close {
      min-height: 38px;
      padding: 0 16px;
      border: 1px solid rgba(84, 225, 255, .48);
      border-radius: 3px;
      color: #bdf5ff;
      background: linear-gradient(180deg, #123246, #04111c 62%);
      clip-path: polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px);
      cursor: pointer;
      font: 600 .75rem "Oxanium", sans-serif;
    }
    .stats-favorite-unit-show-all:hover,
    .stats-favorite-unit-show-all:focus-visible {
      color: #fff;
      border-color: rgba(109, 232, 255, .82);
      outline: none;
      box-shadow: 0 0 14px rgba(73, 221, 247, .2);
    }
    .stats-favorite-unit-modal {
      position: fixed;
      inset: 0;
      z-index: 10000;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgba(1, 7, 12, .86);
      backdrop-filter: blur(7px);
    }
    .stats-favorite-unit-modal[hidden] { display: none; }
    .stats-favorite-unit-modal-panel {
      box-sizing: border-box;
      display: flex;
      width: min(1180px, calc(100vw - 40px));
      max-height: calc(100vh - 40px);
      flex-direction: column;
      overflow: hidden;
      border: 1px solid rgba(109, 232, 255, .42);
      border-radius: 12px;
      background: #07131f;
      box-shadow: 0 26px 80px rgba(0, 0, 0, .72), inset 0 1px 0 rgba(176, 246, 255, .12);
    }
    .stats-favorite-unit-modal-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 14px 16px;
      border-bottom: 1px solid rgba(109, 232, 255, .2);
    }
    .stats-favorite-unit-modal-title {
      margin: 0;
      color: #c8f8ff;
      font: 700 1rem "Oxanium", sans-serif;
      letter-spacing: .06em;
      text-transform: uppercase;
    }
    .stats-favorite-unit-modal-close {
      flex: 0 0 auto;
      color: #ffe0c4;
      border-color: rgba(255, 144, 74, .72);
      background: linear-gradient(180deg, #853f20, #421f17);
    }
    .stats-favorite-unit-modal-close:hover,
    .stats-favorite-unit-modal-close:focus-visible {
      color: #fff7ef;
      border-color: #ffad73;
      outline: none;
      box-shadow: 0 0 14px rgba(255, 112, 48, .22);
    }
    .stats-favorite-unit-modal-gallery {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      overflow-x: hidden;
      overflow-y: auto;
      padding: 16px;
    }
    .stats-favorite-unit-modal-pager {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 0 16px 16px;
    }
    .stats-favorite-unit-modal-page {
      min-width: 110px;
      color: var(--steel);
      text-align: center;
      font: 600 .72rem "Oxanium", sans-serif;
    }
    .stats-favorite-unit-modal-page-button {
      min-width: 96px;
    }
    .stats-favorite-unit-modal-page-button:disabled {
      opacity: .38;
      cursor: default;
      box-shadow: none;
    }
    body.stats-favorite-unit-modal-open { overflow: hidden; }
    @media (max-width: 560px) {
      .stats-favorite-unit-controls { align-items: flex-start; }
      .stats-favorite-unit-gallery { grid-template-columns: repeat(5, minmax(138px, 1fr)); }
      .stats-favorite-unit-card { min-width: 138px; height: 154px; }
      .stats-favorite-unit-modal { padding: 10px; }
      .stats-favorite-unit-modal-panel {
        width: calc(100vw - 20px);
        max-height: calc(100vh - 20px);
      }
      .stats-favorite-unit-modal-gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `;
  doc.head.appendChild(style);
}

async function fetchJson(path) {
  const response = await fetch(new URL(path, PIES_BASE));
  if (!response.ok) throw new Error(`Unable to load unit model data (${response.status}).`);
  return response.json();
}

function loadDefinitions() {
  if (!definitionsPromise) {
    definitionsPromise = Promise.all([
      fetchJson("components/bodies/body.json"),
      fetchJson("components/prop/propulsion.json"),
      fetchJson("components/weapons/weapons.json"),
      fetchJson("components/templates.json"),
      fetchJson("components/brain.json"),
      fetchJson("components/repair.json"),
      fetchJson("components/ecm.json"),
      fetchJson("components/sensor.json"),
      fetchJson("components/construction.json")
    ]).then(([bodies, propulsions, weapons, templates, brains, repairs, ecms, sensors, constructions]) => ({
      bodies, propulsions, weapons, templates, brains, repairs, ecms, sensors, constructions
    }));
  }
  return definitionsPromise;
}

function normalized(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function candidateName(candidate) {
  return typeof candidate === "string" ? candidate : String(candidate?.name || "");
}

function candidateCount(candidate) {
  return typeof candidate === "string" ? 1 : Math.max(0, Number(candidate?.count || 0));
}

function findNamedDefinition(definitions, designName) {
  const target = normalized(designName);
  return Object.values(definitions)
    .filter((definition) => {
      const name = normalized(definition.name || definition.id);
      return name.length >= 3 && target.includes(name);
    })
    .sort((left, right) => normalized(right.name || right.id).length - normalized(left.name || left.id).length)[0] || null;
}

function findDesign(unit, definitions) {
  const target = normalized(unit.name);
  const template = Object.values(definitions.templates).find((item) => normalized(item.name || item.id) === target);
  if (template) return template;
  const body = findNamedDefinition(definitions.bodies, unit.name);
  const propulsion = findNamedDefinition(definitions.propulsions, unit.name);
  const weapon = findNamedDefinition(definitions.weapons, unit.name);
  if (!body || !propulsion || !weapon) return null;
  return {
    name: unit.name,
    body: body.id,
    propulsion: propulsion.id,
    weapons: [weapon.id],
    type: "DROID"
  };
}

function definitionName(collection, id) {
  if (!id) return "";
  const item = collection?.[id] || Object.values(collection || {}).find((entry) => entry.id === id);
  return friendlyComponentName(item);
}

function getComponentIds(unit, signature = unit?.signature) {
  const parts = String(signature || "").split(":");
  const numberOrFallback = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : Number.parseInt(fallback, 10);
  };
  return {
    bodyId: numberOrFallback(unit?.bodyId, parts[1]),
    brainId: Number.parseInt(parts[2], 10),
    propulsionId: numberOrFallback(unit?.propulsionId, parts[3]),
    repairId: Number.parseInt(parts[4], 10),
    ecmId: Number.parseInt(parts[5], 10),
    sensorId: Number.parseInt(parts[6], 10),
    constructId: Number.parseInt(parts[7], 10),
    weaponIds: Array.isArray(unit?.weaponIds) && unit.weaponIds.length
      ? unit.weaponIds.map((value) => Number.parseInt(value, 10)).filter(Number.isFinite)
      : [Number.parseInt(parts[8], 10)].filter(Number.isFinite)
  };
}

function addComponentCandidate(candidates, numericId, definitionId) {
  if (!Number.isFinite(numericId) || !definitionId) return;
  if (!candidates.has(numericId)) candidates.set(numericId, new Map());
  const counts = candidates.get(numericId);
  counts.set(definitionId, (counts.get(definitionId) || 0) + 1);
}

function strongestComponentCandidates(candidates) {
  return new Map([...candidates].map(([numericId, counts]) => [
    numericId,
    [...counts].sort((left, right) => right[1] - left[1])[0]?.[0]
  ]));
}

function buildComponentLookups(definitions, nameCandidatesBySignature) {
  const bodyCandidates = new Map();
  const propulsionCandidates = new Map();
  const weaponCandidates = new Map();
  const brainCandidates = new Map();
  const repairCandidates = new Map();
  const ecmCandidates = new Map();
  const sensorCandidates = new Map();
  const constructCandidates = new Map();
  for (const [signature, names] of nameCandidatesBySignature || []) {
    const componentIds = getComponentIds(null, signature);
    for (const candidate of names || []) {
      const name = candidateName(candidate);
      if (!name) continue;
      const design = findDesign({ name }, definitions);
      if (design) {
        addComponentCandidate(bodyCandidates, componentIds.bodyId, design.body);
        addComponentCandidate(propulsionCandidates, componentIds.propulsionId, design.propulsion);
        componentIds.weaponIds.forEach((weaponId, index) => {
          addComponentCandidate(weaponCandidates, weaponId, design.weapons?.[index] || design.weapons?.[0]);
        });
      }
      addComponentCandidate(brainCandidates, componentIds.brainId, findNamedDefinition(definitions.brains, name)?.id);
      addComponentCandidate(repairCandidates, componentIds.repairId, findNamedDefinition(definitions.repairs, name)?.id);
      addComponentCandidate(ecmCandidates, componentIds.ecmId, findNamedDefinition(definitions.ecms, name)?.id);
      addComponentCandidate(sensorCandidates, componentIds.sensorId, findNamedDefinition(definitions.sensors, name)?.id);
      addComponentCandidate(constructCandidates, componentIds.constructId, findNamedDefinition(definitions.constructions, name)?.id);
    }
  }
  const lookups = {
    bodies: strongestComponentCandidates(bodyCandidates),
    propulsions: strongestComponentCandidates(propulsionCandidates),
    weapons: strongestComponentCandidates(weaponCandidates),
    brains: strongestComponentCandidates(brainCandidates),
    repairs: strongestComponentCandidates(repairCandidates),
    ecms: strongestComponentCandidates(ecmCandidates),
    sensors: strongestComponentCandidates(sensorCandidates),
    constructions: strongestComponentCandidates(constructCandidates)
  };
  // Core body, propulsion, and weapon IDs are their positions in the sorted
  // component tables. Keep these authoritative: localized or reused replay
  // names can otherwise teach two numeric weapon IDs the same component.
  Object.keys(definitions.bodies).sort().forEach((id, index) => {
    lookups.bodies.set(index, id);
  });
  Object.keys(definitions.propulsions).sort().forEach((id, index) => {
    lookups.propulsions.set(index, id);
  });
  Object.keys(definitions.weapons).sort().forEach((id, index) => {
    lookups.weapons.set(index, id);
  });
  for (const collection of ["brains", "repairs", "ecms", "sensors", "constructions"]) {
    Object.keys(definitions[collection]).sort().forEach((id, index) => {
      if (!lookups[collection].has(index)) lookups[collection].set(index, id);
    });
  }
  return lookups;
}

function canonicalComponentName(unit, body, propulsion, weapons, auxiliary = null) {
  const droidType = Number.parseInt(String(unit?.signature || "").split(":", 1)[0], 10);
  const weaponName = weapons.map((weapon) => friendlyComponentName(weapon)).filter(Boolean).join(" / ");
  if ([5, 10, 11, 12].includes(droidType) && weaponName) return weaponName;
  const turretName = weaponName.replace(/^VTOL\s+/i, "") || friendlyComponentName(auxiliary);
  return [turretName, friendlyComponentName(body), friendlyComponentName(propulsion)]
    .filter(Boolean)
    .join(" ");
}

function findDesignByComponentIds(unit, definitions, componentLookups) {
  const componentIds = getComponentIds(unit);
  const bodyId = componentLookups.bodies.get(componentIds.bodyId);
  const propulsionId = componentLookups.propulsions.get(componentIds.propulsionId);
  const weaponIds = componentIds.weaponIds.map((id) => componentLookups.weapons.get(id)).filter(Boolean);
  if (!bodyId || !propulsionId || (componentIds.weaponIds.length && !weaponIds.length)) return null;

  const renderableComponent = (collection, id) => {
    // Replay component slot 0 is the sentinel for no auxiliary turret. It must
    // never fall through to index 0 of a sorted definition table.
    if (!Number.isFinite(id) || id <= 0) return null;
    const component = definitions[collection]?.[componentLookups[collection]?.get(id)];
    if (!component || /^ZNULL/i.test(component.id || "") || component.location === "DEFAULT") return null;
    return component;
  };
  const brain = renderableComponent("brains", componentIds.brainId);
  const repair = renderableComponent("repairs", componentIds.repairId);
  const ecm = renderableComponent("ecms", componentIds.ecmId);
  const sensor = renderableComponent("sensors", componentIds.sensorId);
  const construct = renderableComponent("constructions", componentIds.constructId);
  const auxiliary = sensor || construct || repair || brain || ecm;

  const template = Object.values(definitions.templates).find((item) => {
    const templateWeapons = Array.isArray(item.weapons) ? item.weapons : [];
    return item.body === bodyId
      && item.propulsion === propulsionId
      && templateWeapons.length === weaponIds.length
      && templateWeapons.every((weaponId, index) => weaponId === weaponIds[index]);
  });
  if (template && !auxiliary) return template;

  const body = definitions.bodies[bodyId];
  const propulsion = definitions.propulsions[propulsionId];
  const weapons = weaponIds.map((id) => definitions.weapons[id]).filter(Boolean);
  return {
    name: canonicalComponentName(unit, body, propulsion, weapons, auxiliary),
    body: bodyId,
    propulsion: propulsionId,
    weapons: weaponIds,
    brain: brain?.id,
    repair: repair?.id,
    ecm: ecm?.id,
    sensor: sensor?.id,
    construct: construct?.id,
    type: sensor ? "SENSOR" : construct ? "CONSTRUCT" : repair ? "REPAIR" : brain ? "COMMAND" : ecm ? "ECM" : "DROID"
  };
}

function findCanonicalDesign(unit, definitions, nameCandidatesBySignature, componentLookups) {
  const componentDesign = findDesignByComponentIds(unit, definitions, componentLookups);
  const candidateEntries = [...(nameCandidatesBySignature?.get(unit.signature) || [])];
  if (unit.name && !candidateEntries.some((candidate) => candidateName(candidate) === unit.name)) {
    candidateEntries.push({ name: unit.name, count: Number(unit.count || 0) });
  }

  const templateCandidates = new Map();
  const totalCandidateCount = candidateEntries.reduce((sum, candidate) => sum + candidateCount(candidate), 0);
  for (const candidate of candidateEntries) {
    const name = candidateName(candidate);
    const template = findDesign({ ...unit, name }, definitions);
    if (!template) continue;
    const key = JSON.stringify([
      template.body || "", template.propulsion || "", template.weapons || [],
      template.brain || "", template.repair || "", template.ecm || "",
      template.sensor || "", template.construct || "", template.type || ""
    ]);
    if (!templateCandidates.has(key)) templateCandidates.set(key, { design: template, count: 0 });
    templateCandidates.get(key).count += candidateCount(candidate);
  }
  const bestTemplate = [...templateCandidates.values()].sort((left, right) => right.count - left.count)[0];
  if (bestTemplate) {
    const droidType = Number.parseInt(String(unit?.signature || "").split(":", 1)[0], 10);
    const numericBody = definitions.bodies?.[componentDesign?.body];
    const numericWeapons = (componentDesign?.weapons || []).map((id) => definitions.weapons?.[id]).filter(Boolean);
    const expectsWeapon = [0, 5, 7, 12].includes(droidType);
    const invalidNumeric = !componentDesign
      || !numericBody
      || /^ZNULL/i.test(numericBody.id || "")
      || (expectsWeapon && (!numericWeapons.length || numericWeapons.some((weapon) => /^ZNULL/i.test(weapon.id || ""))))
      || ([5, 10, 11, 12].includes(droidType) && !/cyborg/i.test(componentDesign?.body || ""))
      || (droidType === 13 && componentDesign?.body !== "SuperTransportBody");
    const confidence = totalCandidateCount > 0 ? bestTemplate.count / totalCandidateCount : 0;
    if (invalidNumeric || confidence >= 0.5) return bestTemplate.design;
  }

  if (componentDesign) return componentDesign;
  for (const candidate of candidateEntries) {
    const name = candidateName(candidate);
    if (!name) continue;
    const design = findDesign({ ...unit, name }, definitions);
    if (design) return design;
  }
  return null;
}

function getFavoriteUnitCategory(unit, design, definitions) {
  const droidType = Number.parseInt(String(unit?.signature || "").split(":", 1)[0], 10);
  if ([5, 10, 11, 12].includes(droidType)) return "cyborgs";
  const propulsion = definitions.propulsions[design?.propulsion];
  const propulsionDescription = [
    design?.propulsion,
    propulsion?.id,
    propulsion?.name,
    propulsion?.type,
    unit?.name
  ].filter(Boolean).join(" ");
  return /(?:vtol|lift)/i.test(propulsionDescription) ? "vtols" : "tanks";
}

function piePath(value, prefix = "") {
  let name = String(value || "");
  if (!name.toLowerCase().endsWith(".pie")) name += ".pie";
  return name.includes("/") ? name : `${prefix}${name}`;
}

function getDroidParts(design, definitions) {
  const body = definitions.bodies[design.body];
  const propulsion = definitions.propulsions[design.propulsion];
  const parts = [{ role: "meta", propulsionType: propulsion?.type, droidType: design.type || body?.droidType || "DROID" }];
  if (design.body) parts.push({ role: "body", path: piePath(body?.model || design.body, "components/bodies/") });

  let bodySpecificPropulsion = false;
  const propulsionModels = body?.propulsionExtraModels?.[design.propulsion];
  const leftModel = typeof propulsionModels === "string" ? propulsionModels : propulsionModels?.left;
  if (leftModel) {
    parts.push({ role: "propulsion", path: piePath(leftModel, "components/prop/"), side: "left" });
    bodySpecificPropulsion = true;
  }
  if (design.propulsion && !bodySpecificPropulsion) {
    parts.push({ role: "propulsion", path: piePath(propulsion?.model || design.propulsion, "components/prop/") });
  }

  (design.weapons || []).forEach((weaponId, slot) => {
    const weapon = definitions.weapons[weaponId];
    if (!weapon) return;
    const meta = { slot, kind: "weapon", recoilValue: weapon.recoilValue || 0, rotateSpeed: weapon.rotate || 0, firePause: weapon.firePause || 20 };
    if (weapon.mountModel) parts.push({ role: "mount", path: piePath(weapon.mountModel, "components/weapons/"), ...meta });
    if (weapon.model && weapon.model !== weapon.mountModel) parts.push({ role: "weapon", path: piePath(weapon.model, "components/weapons/"), ...meta });
    if (weapon.muzzleGfx) parts.push({ role: "muzzle", path: piePath(weapon.muzzleGfx), ...meta });
  });
  const addTurretComponent = (componentId, collection, kind) => {
    const component = definitions[collection]?.[componentId];
    if (!component) return;
    const meta = { slot: 0, kind };
    if (component.mountModel) parts.push({ role: "mount", path: piePath(component.mountModel, "components/weapons/"), ...meta });
    const model = component.model || component.sensorModel;
    if (model && model !== component.mountModel) parts.push({ role: "weapon", path: piePath(model, "components/weapons/"), ...meta });
  };
  addTurretComponent(design.construct, "constructions", "construct");
  addTurretComponent(design.repair, "repairs", "repair");
  addTurretComponent(design.sensor, "sensors", "sensor");
  const brain = definitions.brains?.[design.brain];
  if (brain?.turret) {
    const weapon = definitions.weapons?.[brain.turret];
    if (weapon?.mountModel) parts.push({ role: "mount", path: piePath(weapon.mountModel, "components/weapons/"), slot: 0, kind: "brain" });
    if (weapon?.model && weapon.model !== weapon.mountModel) parts.push({ role: "weapon", path: piePath(weapon.model, "components/weapons/"), slot: 0, kind: "brain" });
  } else {
    addTurretComponent(design.brain, "brains", "brain");
  }
  addTurretComponent(design.ecm, "ecms", "ecm");
  return parts;
}

function disposeGroup(group) {
  group?.traverse((item) => {
    item.geometry?.dispose?.();
    const materials = Array.isArray(item.material) ? item.material : [item.material];
    materials.filter(Boolean).forEach((material) => material.dispose?.());
  });
}

function createUnitDetailsDialog() {
  let doc = document;
  try { doc = window.parent.document; } catch { /* Cross-origin embed: use the current document. */ }
  addPreviewStyles(doc);
  const dialog = doc.createElement("dialog");
  dialog.className = "stats-favorite-unit-details";
  dialog.setAttribute("aria-labelledby", "statsFavoriteUnitDetailsTitle");
  dialog.innerHTML = '<header><h2 id="statsFavoriteUnitDetailsTitle"></h2><button type="button" class="stats-favorite-unit-modal-close" autofocus>Close</button></header><div></div>';
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  doc.body.append(dialog);
  return dialog;
}

function showUnitDetails(dialog, trigger, name, unit, design, definitions) {
  const doc = dialog.ownerDocument;
  const content = dialog.lastElementChild;
  dialog.querySelector("h2").textContent = name;
  const count = doc.createElement("p");
  count.textContent = Number(unit.count || 0).toLocaleString() + " produced";
  content.replaceChildren(count);

  const toTiles = (value) => Number.isFinite(value) ? value / 128 : undefined;
  const addStats = (title, rows) => {
    const known = rows.filter(([, value]) => Number.isFinite(value));
    if (!known.length) return;
    const heading = doc.createElement("h3");
    heading.textContent = title;
    const list = doc.createElement("dl");
    for (const [label, value, suffix = ""] of known) {
      const term = doc.createElement("dt");
      const detail = doc.createElement("dd");
      term.textContent = label;
      detail.textContent = value.toLocaleString(undefined, { maximumFractionDigits: 2 }) + suffix;
      list.append(term, detail);
    }
    content.append(heading, list);
  };
  const body = definitions.bodies[design?.body];
  if (body && !/^ZNULL/i.test(design.body)) {
    addStats("Defense · " + (definitionName(definitions.bodies, design.body) || design.body), [
      ["Body hit points", body.hitpoints],
      ["Kinetic armor", body.armourKinetic],
      ["Thermal armor", body.armourHeat]
    ]);
  }
  const propulsion = definitions.propulsions[design?.propulsion];
  if (propulsion && !/^ZNULL/i.test(design.propulsion)) {
    addStats("Propulsion · " + (definitionName(definitions.propulsions, design.propulsion) || design.propulsion), [
      ["Top speed limit", toTiles(propulsion.speed), " tiles/s"]
    ]);
  }
  const weapons = Array.isArray(design?.weapons) ? design.weapons : [design?.weapon];
  for (const id of new Set(weapons)) {
    const weapon = definitions.weapons[id];
    if (!weapon || /^ZNULL/i.test(id)) continue;
    const copies = weapons.filter((weaponId) => weaponId === id).length;
    const title = definitionName(definitions.weapons, id) || id;
    addStats(copies > 1 ? title + " ×" + copies : title, [
      ["Damage per hit", weapon.damage],
      ["Splash damage", weapon.radiusDamage],
      ["Minimum range", toTiles(weapon.minRange), " tiles"],
      ["Maximum range", toTiles(weapon.longRange), " tiles"],
      ["Short-range accuracy", weapon.shortHit, "%"],
      ["Long-range accuracy", weapon.longHit, "%"],
      ["Rounds per salvo", weapon.numRounds > 0 ? weapon.numRounds : undefined],
      ["VTOL attack runs", weapon.numAttackRuns > 0 ? weapon.numAttackRuns : undefined]
    ]);
  }
  const note = doc.createElement("p");
  note.textContent = content.querySelector("dl")
    ? "Base-game component stats. Research upgrades and mods can change in-match values."
    : "Base-game stats are unavailable for this design.";
  content.append(note);
  dialog.addEventListener("close", () => trigger.focus({ preventScroll: true }), { once: true });
  dialog.showModal();
}

export function destroyFavoriteUnitPreview() {
  if (!activePreview) return;
  cancelAnimationFrame(activePreview.frameId);
  activePreview.cleanup?.();
  activePreview.items.forEach((item) => {
    item.resizeObserver?.disconnect();
    disposeGroup(item.model);
    item.renderer?.dispose();
  });
  activePreview = null;
}

export async function initFavoriteUnitPreview(container, units, nameCandidatesBySignature = null) {
  if (!container) return;
  destroyFavoriteUnitPreview();
  addPreviewStyles();
  const rawFavorites = Array.isArray(units) ? units.filter((unit) => {
    const droidType = Number.parseInt(String(unit?.signature || "").split(":", 1)[0], 10);
    return droidType !== 3 && droidType !== 10;
  }) : [];
  container.className = "stats-favorite-unit-preview";

  const label = document.createElement("span");
  label.className = "stats-detail-label stats-favorite-unit-heading";
  label.textContent = "Favorite units";

  const categoryTabs = document.createElement("div");
  categoryTabs.className = "stats-favorite-unit-category-tabs";
  const controls = document.createElement("div");
  controls.className = "stats-favorite-unit-controls";
  controls.appendChild(categoryTabs);
  const gallery = document.createElement("div");
  gallery.className = "stats-favorite-unit-gallery";
  container.append(label, controls, gallery);
  if (!rawFavorites.length) {
    const empty = document.createElement("p");
    empty.className = "stats-favorite-unit-empty";
    empty.textContent = "No unit history";
    gallery.replaceWith(empty);
    return;
  }

  window.PIES_BASE = PIES_BASE;
  window.TEX_BASE = TEX_BASE;
  const preview = { items: [], frameId: 0, loadToken: 0, pendingLoads: 0, cleanup: null };
  let unitDetailsDialog;
  const detector = createLowFpsDetector();
  activePreview = preview;

  const definitions = await loadDefinitions();
  if (activePreview !== preview) return;
  const componentLookups = buildComponentLookups(definitions, nameCandidatesBySignature);
  const rawDesigns = rawFavorites.map((unit) => findCanonicalDesign(
    unit,
    definitions,
    nameCandidatesBySignature,
    componentLookups
  ));
  const mergedByDesign = new Map();
  rawFavorites.forEach((unit, index) => {
    const design = rawDesigns[index];
    const droidType = Number.parseInt(String(unit?.signature || "").split(":", 1)[0], 10);
    const designKey = design
      ? JSON.stringify([
          droidType, design.body || "", design.propulsion || "", design.weapons || [],
          design.brain || "", design.repair || "", design.ecm || "",
          design.sensor || "", design.construct || "", design.type || ""
        ])
      : `signature:${unit.signature}`;
    const existing = mergedByDesign.get(designKey);
    if (existing) {
      existing.unit.count += Number(unit.count || 0);
      return;
    }
    mergedByDesign.set(designKey, {
      unit: { ...unit, count: Number(unit.count || 0) },
      design
    });
  });
  const mergedFavorites = [...mergedByDesign.values()]
    .sort((left, right) => right.unit.count - left.unit.count);
  const favorites = mergedFavorites.map((entry) => entry.unit);
  const designs = mergedFavorites.map((entry) => entry.design);
  const displayNames = favorites.map((unit, index) => {
    const designName = cleanPlaceholderName(designs[index]?.name);
    const replayName = cleanPlaceholderName(unit.name);
    return designName && !/^ZNULL/i.test(designName)
      ? designName
      : replayName && !/^ZNULL/i.test(replayName)
        ? replayName
        : "Unknown unit";
  });
  const displayNameLines = favorites.map((unit, index) => {
    const design = designs[index];
    const droidType = Number.parseInt(String(unit?.signature || "").split(":", 1)[0], 10);
    const weaponId = Array.isArray(design?.weapons) ? design.weapons[0] : design?.weapon;
    const propulsion = definitionName(definitions.propulsions, design?.propulsion);
    const isVtol = /vtol/i.test(propulsion);
    const auxiliary = definitionName(definitions.sensors, design?.sensor)
      || definitionName(definitions.constructions, design?.construct)
      || definitionName(definitions.repairs, design?.repair)
      || definitionName(definitions.brains, design?.brain)
      || definitionName(definitions.ecms, design?.ecm);
    const weapon = withoutUnitCategory(
      definitionName(definitions.weapons, weaponId) || auxiliary || cleanPlaceholderName(unit.name) || displayNames[index],
      droidType,
      isVtol
    );
    const body = withoutUnitCategory(definitionName(definitions.bodies, design?.body), droidType, isVtol);
    return {
      weapon,
      body: body || "Unknown body",
      propulsion: propulsion || "Unknown propulsion",
      hidePropulsion: [5, 10, 11, 12].includes(droidType) || isVtol
    };
  });
  const categories = [
    { key: "tanks", label: "Tanks", indexes: [] },
    { key: "cyborgs", label: "Cyborgs", indexes: [] },
    { key: "vtols", label: "VTOLs", indexes: [] }
  ];
  favorites.forEach((unit, index) => {
    const category = getFavoriteUnitCategory(unit, designs[index], definitions);
    categories.find((item) => item.key === category)?.indexes.push(index);
  });
  if (activePreview !== preview) return;

  const clearItems = () => {
    preview.items.forEach((item) => {
      item.resizeObserver?.disconnect();
      disposeGroup(item.model);
      item.renderer?.dispose();
    });
    preview.items = [];
  };

  const createUnitCard = async (unitIndex, token, targetGallery = gallery) => {
    const unit = favorites[unitIndex];
    const card = document.createElement("article");
    card.className = "stats-favorite-unit-card";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "stats-favorite-unit-details-trigger";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-label", `View stats for ${displayNames[unitIndex]}, ${Number(unit.count || 0).toLocaleString()} produced`);
    const design = designs[unitIndex];
    trigger.addEventListener("click", () => {
      unitDetailsDialog ??= createUnitDetailsDialog();
      const { weapon, body } = displayNameLines[unitIndex];
      const title = design ? [weapon, body].filter(Boolean).join(" ") : displayNames[unitIndex];
      showUnitDetails(unitDetailsDialog, trigger, title, unit, design, definitions);
    });

    const stage = document.createElement("div");
    stage.className = "stats-favorite-unit-stage";
    const message = document.createElement("p");
    message.className = "stats-favorite-unit-message";
    message.textContent = "Loading 3D model...";
    stage.appendChild(message);

    const info = document.createElement("div");
    info.className = "stats-favorite-unit-card-info";
    const name = document.createElement("strong");
    const weaponName = document.createElement("span");
    weaponName.textContent = displayNameLines[unitIndex].weapon;
    const bodyName = document.createElement("span");
    bodyName.textContent = displayNameLines[unitIndex].body;
    const propulsionName = document.createElement("span");
    propulsionName.textContent = displayNameLines[unitIndex].propulsion;
    name.append(weaponName, bodyName);
    if (!displayNameLines[unitIndex].hidePropulsion) {
      name.append(propulsionName);
    }
    const count = document.createElement("span");
    count.className = "stats-favorite-unit-count";
    count.textContent = `${Number(unit.count || 0).toLocaleString()} produced`;
    info.append(name, count);
    card.append(stage, info, trigger);
    targetGallery.appendChild(card);

    if (!design) {
      message.textContent = "3D model unavailable";
      return;
    }

    if (previewsPausedForPerformance) {
      message.textContent = '3D preview disabled';
      return;
    }
    preview.pendingLoads++;
    let item = null;
    let loadTimeout = null;
    try {
      if (forceSoftwarePreview) {
        throw new Error("WebGL unavailable (software preview requested)");
      }
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setClearColor(0x000000, 0);
      stage.insertBefore(renderer.domElement, message);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xbdefff, 0x10202a, 1.45));
      const light = new THREE.DirectionalLight(0xffffff, 1.4);
      light.position.set(4, 6, 5);
      scene.add(light);
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      item = { renderer, scene, camera, model: null, resizeObserver: null, message };
      preview.items.push(item);

      const resize = () => {
        const width = Math.max(1, stage.clientWidth);
        const height = Math.max(1, stage.clientHeight);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      item.resizeObserver = new ResizeObserver(resize);
      item.resizeObserver.observe(stage);
      resize();

      const model = await Promise.race([
        buildDroidGroup(getDroidParts(design, definitions)),
        new Promise((_, reject) => {
          loadTimeout = window.setTimeout(() => reject(new Error("Model loading timed out")), 30000);
        })
      ]);
      if (activePreview !== preview || token !== preview.loadToken) {
        disposeGroup(model);
        return;
      }
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      model.position.sub(center);
      item.model = model;
      scene.add(model);
      const maxDimension = Math.max(size.x, size.y, size.z, 1);
      const distance = maxDimension * 1.65;
      camera.position.set(distance, distance * .72, distance);
      camera.lookAt(0, 0, 0);
      message.hidden = true;
    } catch (error) {
      console.warn("Favorite unit preview failed:", error);
      item?.resizeObserver?.disconnect();
      item?.renderer?.dispose();
      item?.renderer?.domElement?.remove();
      if (item) preview.items = preview.items.filter((entry) => entry !== item);
      if (/webgl|context/i.test(String(error))) {
        try {
          const model = item?.model || await buildDroidGroup(getDroidParts(design, definitions));
          if (activePreview !== preview || token !== preview.loadToken) {
            disposeGroup(model);
            return;
          }
          const box = new THREE.Box3().setFromObject(model);
          if (box.isEmpty()) throw new Error("No model geometry loaded");
          model.position.sub(box.getCenter(new THREE.Vector3()));
          const canvas = document.createElement("canvas");
          canvas.setAttribute("aria-label", "Rotating 3D preview of the unit model");
          canvas.dataset.engine = "software-3d";
          stage.insertBefore(canvas, message);
          const redraw = () => drawSoftwareUnit(model, canvas);
          const fallbackItem = { model, renderer: null, softwareCanvas: canvas, lastRender: 0, resizeObserver: new ResizeObserver(redraw), message };
          preview.items.push(fallbackItem);
          fallbackItem.resizeObserver.observe(stage);
          redraw();
          message.hidden = true;
        } catch (fallbackError) {
          console.warn("Favorite unit software 3D preview failed:", fallbackError);
          message.textContent = "Unit preview unavailable";
        }
      } else {
        message.textContent = /timed out/i.test(String(error))
          ? "3D model timed out"
          : "Unable to load 3D model";
      }
    } finally {
      if (token === preview.loadToken) preview.pendingLoads = Math.max(0, preview.pendingLoads - 1);
      if (loadTimeout !== null) window.clearTimeout(loadTimeout);
    }
  };

  let selectedCategory = categories[0];
  let showAllButton = null;
  const selectCategory = (category) => {
    selectedCategory = category;
    categoryTabs.querySelectorAll("button").forEach((button) => button.classList.toggle("is-active", button.dataset.category === category.key));
    const token = ++preview.loadToken;
    preview.pendingLoads = 0;
    detector.reset();
    clearItems();
    gallery.replaceChildren();
    if (category.indexes.length) {
      category.indexes.slice(0, 5).forEach((unitIndex) => { createUnitCard(unitIndex, token); });
      if (showAllButton) {
        showAllButton.hidden = category.indexes.length <= 5;
        showAllButton.textContent = `Show all (${category.indexes.length})`;
      }
      return;
    }
    if (showAllButton) showAllButton.hidden = true;
    const empty = document.createElement("p");
    empty.className = "stats-favorite-unit-empty";
    empty.textContent = `No ${category.label.toLowerCase()} history`;
    gallery.appendChild(empty);
  };

  const actions = document.createElement("div");
  actions.className = "stats-favorite-unit-actions";
  showAllButton = document.createElement("button");
  showAllButton.type = "button";
  showAllButton.className = "stats-favorite-unit-show-all";
  showAllButton.textContent = "Show all";
  actions.appendChild(showAllButton);
  controls.appendChild(actions);

  const modal = document.createElement("div");
  modal.className = "stats-favorite-unit-modal";
  modal.hidden = true;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "statsFavoriteUnitModalTitle");
  const modalPanel = document.createElement("div");
  modalPanel.className = "stats-favorite-unit-modal-panel";
  const modalHead = document.createElement("div");
  modalHead.className = "stats-favorite-unit-modal-head";
  const modalTitle = document.createElement("h3");
  modalTitle.className = "stats-favorite-unit-modal-title";
  modalTitle.id = "statsFavoriteUnitModalTitle";
  const modalClose = document.createElement("button");
  modalClose.type = "button";
  modalClose.className = "stats-favorite-unit-modal-close";
  modalClose.textContent = "Close";
  const modalGallery = document.createElement("div");
  modalGallery.className = "stats-favorite-unit-gallery stats-favorite-unit-modal-gallery";
  const modalPager = document.createElement("div");
  modalPager.className = "stats-favorite-unit-modal-pager";
  const modalPrevious = document.createElement("button");
  modalPrevious.type = "button";
  modalPrevious.className = "stats-favorite-unit-show-all stats-favorite-unit-modal-page-button";
  modalPrevious.textContent = "Previous";
  const modalPage = document.createElement("span");
  modalPage.className = "stats-favorite-unit-modal-page";
  const modalNext = document.createElement("button");
  modalNext.type = "button";
  modalNext.className = "stats-favorite-unit-show-all stats-favorite-unit-modal-page-button";
  modalNext.textContent = "Next";
  modalPager.append(modalPrevious, modalPage, modalNext);
  modalHead.append(modalTitle, modalClose);
  modalPanel.append(modalHead, modalGallery, modalPager);
  modal.appendChild(modalPanel);
  // The player profile uses a decorative clip-path. Keeping the fixed modal
  // inside that profile clips it to the card and can place the gallery outside
  // the visible viewport. Mount it at the document root so it behaves as a
  // real viewport-level dialog.
  document.body.appendChild(modal);

  let modalHostWindow = null;
  const syncModalViewport = () => {
    try {
      const hostFrame = window.frameElement;
      if (!hostFrame || window.parent === window) return;
      const frameRect = hostFrame.getBoundingClientRect();
      const visibleTop = Math.max(0, -frameRect.top);
      const visibleBottom = Math.min(frameRect.height, window.parent.innerHeight - frameRect.top);
      const visibleHeight = Math.max(1, visibleBottom - visibleTop);
      modal.style.position = "absolute";
      modal.style.inset = "auto 0 auto 0";
      modal.style.top = `${visibleTop}px`;
      modal.style.height = `${visibleHeight}px`;
      modalPanel.style.maxHeight = `${Math.max(160, visibleHeight - 40)}px`;
      modalHostWindow = window.parent;
    } catch (error) {
      console.warn("Unable to align favorite-unit dialog with the host viewport:", error);
    }
  };
  syncModalViewport();
  modalHostWindow?.addEventListener("scroll", syncModalViewport, { passive: true });
  modalHostWindow?.addEventListener("resize", syncModalViewport);

  const notices = [];
  const createNotice = () => {
    const notice = document.createElement('div');
    notice.className = 'stats-favorite-unit-performance-notice';
    const text = document.createElement('p'); text.setAttribute('role', 'status');
    const enable = document.createElement('button'); enable.type = 'button';
    enable.className = 'stats-favorite-unit-show-all'; enable.textContent = 'Enable 3D previews';
    enable.addEventListener('click', () => {
      if (activePreview !== preview) return;
      previewsPausedForPerformance = false; detector.reset(); syncNotices();
      if (modal.hidden) selectCategory(selectedCategory); else renderModalPage();
      if (!preview.frameId) preview.frameId = requestAnimationFrame(render);
    });
    notice.append(text, enable); notices.push({notice, text});
    return notice;
  };
  const syncNotices = () => notices.forEach(({notice, text}) => {
    notice.hidden = !previewsPausedForPerformance;
    text.textContent = previewsPausedForPerformance ? '3D previews disabled: FPS stayed below 10 for 5 seconds.' : '';
  });
  container.insertBefore(createNotice(), gallery);
  modalPanel.insertBefore(createNotice(), modalGallery);
  syncNotices();
  const pauseForPerformance = () => {
    previewsPausedForPerformance = true;
    cancelAnimationFrame(preview.frameId); preview.frameId = 0;
    preview.loadToken++; preview.pendingLoads = 0;
    preview.items.forEach(item => freezePreviewItem(item, document, disposeGroup));
    syncNotices();
  };

  const modalPageSize = 10;
  let modalPageIndex = 0;
  const renderModalPage = () => {
    const category = selectedCategory;
    const pageCount = Math.max(1, Math.ceil(category.indexes.length / modalPageSize));
    modalPageIndex = Math.max(0, Math.min(modalPageIndex, pageCount - 1));
    const firstIndex = modalPageIndex * modalPageSize;
    const pageIndexes = category.indexes.slice(firstIndex, firstIndex + modalPageSize);
    const token = ++preview.loadToken;
    preview.pendingLoads = 0;
    detector.reset();
    clearItems();
    modalGallery.replaceChildren();
    pageIndexes.forEach((unitIndex) => { createUnitCard(unitIndex, token, modalGallery); });
    modalPage.textContent = `${firstIndex + 1}–${firstIndex + pageIndexes.length} of ${category.indexes.length}`;
    modalPrevious.disabled = modalPageIndex === 0;
    modalNext.disabled = modalPageIndex >= pageCount - 1;
    modalGallery.scrollTop = 0;
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("stats-favorite-unit-modal-open");
    selectCategory(selectedCategory);
    showAllButton.focus({ preventScroll: true });
  };
  const openModal = () => {
    const category = selectedCategory;
    syncModalViewport();
    modalTitle.textContent = `All favorite ${category.label}`;
    modal.hidden = false;
    document.body.classList.add("stats-favorite-unit-modal-open");
    modalPageIndex = 0;
    renderModalPage();
    modalClose.focus({ preventScroll: true });
  };
  const onModalKeydown = (event) => {
    if (event.key === "Escape" && !modal.hidden && !unitDetailsDialog?.open) closeModal();
  };
  showAllButton.addEventListener("click", openModal);
  modalClose.addEventListener("click", closeModal);
  modalPrevious.addEventListener("click", () => {
    modalPageIndex -= 1;
    renderModalPage();
  });
  modalNext.addEventListener("click", () => {
    modalPageIndex += 1;
    renderModalPage();
  });
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", onModalKeydown);
  preview.cleanup = () => {
    document.removeEventListener("keydown", onModalKeydown);
    modalHostWindow?.removeEventListener("scroll", syncModalViewport);
    modalHostWindow?.removeEventListener("resize", syncModalViewport);
    document.body.classList.remove("stats-favorite-unit-modal-open");
    modal.remove();
    unitDetailsDialog?.remove();
  };

  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stats-favorite-unit-category-tab";
    button.dataset.category = category.key;
    button.textContent = category.label;
    button.addEventListener("click", () => selectCategory(category));
    categoryTabs.appendChild(button);
  });

  const render = (time) => {
    preview.frameId = 0;
    if (activePreview !== preview || previewsPausedForPerformance) return;
    const visibleItems = preview.items.filter(item => item.model && isPreviewVisible(item.renderer?.domElement || item.softwareCanvas));
    if (detector.sample(time, !document.hidden && preview.pendingLoads === 0 && visibleItems.length > 0)) {
      pauseForPerformance();
      return;
    }
    visibleItems.forEach((item, index) => {
      if (item.softwareCanvas && time - item.lastRender < 50) return;
      item.model.rotation.y = time * 0.00042 + index * 0.22;
      updateDroidAnimations(item.model, time);
      if (item.softwareCanvas) {
        item.lastRender = time;
        drawSoftwareUnit(item.model, item.softwareCanvas);
      } else item.renderer.render(item.scene, item.camera);
    });
    preview.frameId = requestAnimationFrame(render);
  };
  if (!previewsPausedForPerformance) preview.frameId = requestAnimationFrame(render);
  selectCategory(categories[0]);
}
