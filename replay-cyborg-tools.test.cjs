const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const code = fs.readFileSync(require.resolve("./replay-analyzer.js"), "utf8");
const parts = vm.runInNewContext(code.slice(code.indexOf("  function battlefieldPiePath("),
  code.indexOf("  function disposeBattlefieldModel(")) + "battlefieldDroidParts",
  {normalizeBattlefieldModelName: name => name});
const library = {
  templateNames: new Map([["Truck", {construct:"Spade1Mk1"}], ["Cobra Repair", {repair:"LightRepair1"}]]),
  bodyDefs:{}, propDefs:{}, weaponDefs:{}, constructionDefs:{}, sensorDefs:{}, repairDefs:{}, brainDefs:{}
};
function tools(name, droidType, body="CyborgLightBody", propulsion="CyborgLegs", weapons=[]) {
  return parts({name, body, propulsion, weapons, droidType}, library)
    .filter(p => p.role === "weapon").map(p => p.path.split("/").pop()).join(",");
}
test("mechanics use cyborg repair tools even with missing or misleading names", () => {
  for (const name of ["Mechanic Cyborg", "Mécanicien", "", "Truck", "Cobra Repair"])
    assert.equal(tools(name, 8), "CyborgRepair.pie");
  assert.equal(tools("", 11), "CyborgRepair.pie");
});
test("engineers use the cyborg construction tool regardless of name", () => {
  for (const name of ["Combat Engineer Cyborg", "Ingeniero", "", "Truck", "Cobra Repair"])
    assert.equal(tools(name, 3), "CyborgSpade.pie");
  assert.equal(tools("", 10), "CyborgSpade.pie");
});
test("ordinary vehicles and armed cyborgs retain their components", () => {
  assert.equal(tools("Truck", 3, "Body1REC", "wheeled01"), "Spade1Mk1.pie");
  assert.equal(tools("Cobra Repair", 8, "Body5REC", "tracked01"), "LightRepair1.pie");
  assert.equal(tools("", 8, "CyborgLightBody", "CyborgLegs", ["Gun"]), "Gun.pie");
});

test("support vehicles use localized turret names when the replay omits component IDs", () => {
  const vehicle = (name, type) => tools(name, type, "Body6SUPP", "hover01");
  assert.equal(vehicle("Radar Detector Python Hover", 1), "RadarDetector.pie");
  assert.equal(vehicle("Wide Spectrum Sensor Panther Hover", 1), "Sensor-WideSpec.pie");
  assert.equal(vehicle("Weitspektrumsensor Retaliation Hover", 1), "Sensor-WideSpec.pie");
  assert.equal(vehicle("КБ радар Пантера Ховер", 1), "Sys-CBTurret01.pie");
  assert.equal(vehicle("Torreta de Reparación Pesada Cobra Semi-oruga", 8), "HeavyRepair.pie");
  assert.equal(vehicle("Heavy Repair Turret Viper Wheels", 8), "HeavyRepair.pie");
  assert.equal(vehicle("Radar Detector", 8), "LightRepair1.pie");
  assert.equal(vehicle("Sensor Turret Panther Hover", 1), "SensorTurret1Mk1.pie");
  assert.equal(tools("Heavy Repair Turret", 8), "CyborgRepair.pie");
});

test("support turrets on identical chassis have separate model cache entries", () => {
  const key = vm.runInNewContext(code.slice(code.indexOf("  function battlefieldModelKey("),
    code.indexOf("  function battlefieldModelSprite(")) + "battlefieldModelKey",
    {battlefieldPlayerColour: () => 1});
  const model = name => key("droid", [1, 0], {name, body:"Body6SUPP", propulsion:"hover01", weapons:[], droidType:1});
  assert.notEqual(model("КБ радар Пантера Ховер"), model("Радар широкого спектра Пантера Ховер"));
});

test("Mission 3 replays resolve both walkers, their weapons and all texture layers", async () => {
  const load = vm.runInNewContext(code.slice(code.indexOf("  async function loadMissionThreeModels("),
    code.indexOf("  // Mission 3 is hosted")) + "loadMissionThreeModels", {
    loadReplayVisualBundle: async (_, descriptor) => {
      const bytes = fs.readFileSync(require.resolve("./" + descriptor.path));
      assert.equal(require("node:crypto").createHash("sha256").update(bytes).digest("hex"), descriptor.sha256);
      return JSON.parse(bytes);
    }
  });
  for (const [build, body, weapons, layers] of [
    ["2dbbd7f5e1a8", "LR3Warden", ["LR3Rotary", "LR3Mortar"], 5],
    ["604702b8eaad", "LR3Warden", ["LR3Rotary", "LR3Mortar"], 4],
    ["2dbbd7f5e1a8", "LR3Nemesis", ["LR3Siege", "LR3Barrage"], 4]
  ]) {
    const replay = {};
    await load(replay, build);
    const visuals = replay.battlefieldVisuals;
    const meshes = parts({name:"", body, propulsion:"CyborgLegs", weapons, droidType:5},
      {...library, ...visuals, propDefs:{CyborgLegs:{type:"Legged"}}}).filter(p => p.path);
    assert.equal(meshes.length, layers);
    for (const mesh of meshes) {
      const pie = visuals.models[mesh.path];
      assert.ok(pie, mesh.path);
      const texture = pie.match(/^TEXTURE 0 (\S+)/m)[1];
      assert.match(visuals.textures["texpages/" + texture], /^data:image\/png;base64,/);
    }
    const mount = meshes.filter(m => m.role === "mount").at(-1);
    assert.match(visuals.models[mount.path], /CONNECTORS 1/);
    assert.equal(meshes.filter(m => m.role === "weapon").map(m => m.slot).join(","), "0,1");
  }
});
