const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../replay-analyzer.js"), "utf8");
const wallParts = vm.runInNewContext(source.slice(
  source.indexOf("  function battlefieldDirectionRadians("),
  source.indexOf("  function orientBattlefieldWall(")
) + "battlefieldWallParts");

function partsFor(tiles) {
  const definitions = new Map(tiles.map(([id]) => [id, {
    name: id === 9 ? "Hardcrete Wall" : "Scavenger Horizontal Wall"
  }]));
  return structuredClone(wallParts(tiles, definitions));
}

test("vertical fences follow neighbors, ignoring near-zero replay headings", () => {
  const parts = partsFor([[1, 1, 137, 55, 100, 7, 1, 4], [2, 1, 137, 56, 100, 7, 1, 1]]);
  for (const id of [1, 2]) {
    assert.deepEqual(parts.get(id), [{ x: 0, y: 0, angle: Math.PI / 2, length: 1 }]);
  }
});

test("junctions become corners and straight runs after destruction and restore on rewind", () => {
  const tiles = [[1, 1, 4, 4], [2, 1, 5, 4], [3, 1, 4, 3], [4, 1, 4, 5]];
  const junction = partsFor(tiles).get(1);
  assert.deepEqual(junction, [
    { x: 0.25, y: 0, angle: 0, length: 0.5 },
    { x: 0, y: 0, angle: Math.PI / 2, length: 1 }
  ]);
  assert.deepEqual(partsFor(tiles.slice(0, 3)).get(1)[1],
    { x: 0, y: -0.25, angle: Math.PI / 2, length: 0.5 });
  assert.deepEqual(partsFor(tiles.slice(0, 2)).get(1), [{ x: 0, y: 0, angle: 0, length: 1 }]);
  assert.deepEqual(partsFor(tiles).get(1), junction);
});

test("isolated walls keep rotation and ignore other owners, gaps and unrelated models", () => {
  const parts = partsFor([[1, 1, 0, 0, 100, 7, 1, 16384], [2, 2, 1, 0], [3, 1, 2, 0], [9, 1, -1, 0]]);
  assert.equal(parts.get(1)[0].angle, Math.PI / 2);
  assert.equal(parts.has(9), false);
});
