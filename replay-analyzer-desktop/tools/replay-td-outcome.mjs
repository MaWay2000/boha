import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {join, dirname} from 'node:path';

export const TD_MODS = [
  'aad9f2093ea60f811407d1aa12e802ad07ed97e5632ab7531ff5d6a2d35a0535',
  'c679c96abdf272c61c3221de15e0f44c85e3aea4888b04ce1e00545efcfa9a8f',
  'ef7ed6b6f8255041702cb8d4277ab313c562507aa79ed73815e1eb4db4af1a59',
];
export const TD_NATIVE_MODS = [
  '4a59a5f7ceb5ad844d838550c286685af6c0a5f9741a5d3106d42cea3cd41b45',
  // ArzWave_V logs terminal human states; the wave AI remains unknown.
  'db41510571f075881ed53f245935dd8701db73756963cfabc17fc8e8cfcd9c41',
];
const SCRIPT = 'multiplay/script/rules/endconditions.js';
export const TD_OBSERVER_PROFILE = 'tower-defense-finalizer-v1';
export const TD_SOURCE_SHA256 = '9e0cc64701aab88ea8a05e6f1d3fed0b9d97399b53bf50074d20d4b40380e83d';
const survival = JSON.parse(readFileSync(new URL('./survival-outcomes.json', import.meta.url), 'utf8'));
const SURVIVAL_SCRIPT = 'SurvivalMod/gameOver.js';

// Read one bounded ZIP member; never extract archive paths to the filesystem.
export function readZipMember(archive, name, {optional = false} = {}) {
  let end = archive.length - 22;
  for (; end >= Math.max(0, archive.length - 65557); end--) if (archive.readUInt32LE(end) === 0x06054b50) break;
  if (end < 0 || archive.readUInt32LE(end) !== 0x06054b50) throw new Error('Missing ZIP directory.');
  const entries = archive.readUInt16LE(end + 10);
  let cursor = archive.readUInt32LE(end + 16);
  for (let i = 0; i < entries; i++) {
    if (cursor + 46 > archive.length || archive.readUInt32LE(cursor) !== 0x02014b50) throw new Error('Invalid ZIP directory.');
    const nameLength = archive.readUInt16LE(cursor + 28), extraLength = archive.readUInt16LE(cursor + 30), commentLength = archive.readUInt16LE(cursor + 32);
    if (cursor + 46 + nameLength + extraLength + commentLength > archive.length) throw new Error('Invalid ZIP entry.');
    if (archive.subarray(cursor + 46, cursor + 46 + nameLength).toString() === name) {
      const flags = archive.readUInt16LE(cursor + 8), method = archive.readUInt16LE(cursor + 10);
      const compressed = archive.readUInt32LE(cursor + 20), size = archive.readUInt32LE(cursor + 24), local = archive.readUInt32LE(cursor + 42);
      if ((flags & 1) || size > 512 * 1024 || local + 30 > archive.length || archive.readUInt32LE(local) !== 0x04034b50) throw new Error('Unsupported ZIP member.');
      const start = local + 30 + archive.readUInt16LE(local + 26) + archive.readUInt16LE(local + 28);
      if (start + compressed > archive.length) throw new Error('Truncated ZIP member.');
      const bytes = archive.subarray(start, start + compressed);
      const result = method === 0 ? bytes : method === 8 ? inflateRawSync(bytes, {maxOutputLength: 512 * 1024}) : null;
      if (!result || result.length !== size) throw new Error('Invalid ZIP member size or compression.');
      return result;
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  if (optional) return null;
  throw new Error('ZIP member is missing: ' + name);
}

export function outcomeObserverSource(finalizer = 'finalizePlayer') {
  return `
// Passive result reporting: preserve the mod's original finalizer and its arguments.
(function () {
  var original = ${finalizer};
  ${finalizer} = function (player, win) {
    var result = original.apply(this, arguments);
    if (typeof player === "number" && typeof win === "boolean") {
      setGameStoryLogPlayerDataValue(player, "usertype", win ? "winner" : "loser");
      dump("__WZTDOUTCOME__" + JSON.stringify({player: player, win: win, time: gameTime}) + "__ENDWZTDOUTCOME__");
    }
    return result;
  };
})();
`;
}

export function installTowerDefenseObserver({required, workDirectory, gameVersion, hasMapMod = false}) {
  if (hasMapMod || gameVersion !== '4.7.0') return null;
  const isTowerDefense = required.length === 1
    && (TD_MODS.includes(required[0]) || survival.towerDefense.includes(required[0]));
  const isSurvival = survival.rules.some(({mods}) => mods.length === required.length
    && mods.every((hash, index) => required[index] === hash));
  if (!isTowerDefense && !isSurvival) return null;
  const modHash = isSurvival ? required.at(-1) : required[0];
  const script = isSurvival ? SURVIVAL_SCRIPT : SCRIPT;
  const archive = readFileSync(join(workDirectory, 'mods', 'downloads', modHash));
  if (createHash('sha256').update(archive).digest('hex') !== modHash) throw new Error('Outcome mod hash mismatch.');
  const original = readZipMember(archive, script);
  const sourceHash = createHash('sha256').update(original).digest('hex');
  if (sourceHash !== (isSurvival ? survival.scripts[modHash] : TD_SOURCE_SHA256)) {
    throw new Error('Unrecognized mod end-condition script.');
  }
  const observer = outcomeObserverSource(isSurvival ? 'gameOver_finalize' : 'finalizePlayer');
  const target = join(workDirectory, script);
  mkdirSync(dirname(target), {recursive: true});
  writeFileSync(target, Buffer.concat([original, Buffer.from(observer)]));
  return {profile: isSurvival ? 'survival-mod-finalizer-v1' : TD_OBSERVER_PROFILE, modHash, script, sourceSha256: sourceHash,
    observerSha256: createHash('sha256').update(observer).digest('hex')};
}

export function readTowerDefenseOutcome(texts, observer, humanIndexes, players, {incomplete, modsMounted, cheated}) {
  if (!observer || incomplete || !modsMounted || cheated || !humanIndexes.length) return null;
  const states = new Map();
  for (const text of texts) for (const match of text.matchAll(/__WZTDOUTCOME__(.*?)__ENDWZTDOUTCOME__/g)) {
    let event;
    try { event = JSON.parse(match[1]); } catch { return null; }
    if (!Number.isInteger(event.player) || event.player < 0 || event.player > 31 || typeof event.win !== 'boolean' || !Number.isFinite(event.time) || event.time < 0) return null;
    const old = states.get(event.player);
    if (old && old.win !== event.win) return null;
    states.set(event.player, event);
  }
  if (!humanIndexes.every(index => states.has(index) && players.some(player => player.index === index && player.state === (states.get(index).win ? 'winner' : 'loser')))) return null;
  return {...observer, humanIndexes, events: [...states.values()]};
}

export function readNativeTowerDefenseOutcome(required, humanIndexes, players, {incomplete, modsMounted, cheated}) {
  // This exact co-op mod already logs terminal human states. Its AI need not
  // receive the opposite state; running humans remain contenders and are rejected.
  if (required.length !== 1 || !TD_NATIVE_MODS.includes(required[0]) || incomplete || !modsMounted || cheated || !humanIndexes.length) return null;
  if (!humanIndexes.every(index => players.some(player => player.index === index && ['winner', 'loser'].includes(player.state)))) return null;
  return {profile: 'tower-defense-native-state-v1', modHash: required[0], humanIndexes};
}
