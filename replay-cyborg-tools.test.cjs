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
  bodyDefs:{}, propDefs:{}, weaponDefs:{}, constructionDefs:{}, repairDefs:{}, brainDefs:{}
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
