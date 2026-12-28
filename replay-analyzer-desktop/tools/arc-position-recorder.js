// Read-only replay observation. Never replace gameplay callbacks, issue orders,
// change power/health, or change the script's event subscription settings.
namespace("_mawayArcPos_");
var _mawayArcPos_interval = maxPlayers <= 2 ? 3000 : 10000;
var _mawayArcPos_first = true;
var _mawayArcPos_droids = {};
var _mawayArcPos_structures = {};

function _mawayArcPos_component(value)
{
    if (value === null || value === undefined) return null;
    return typeof value === "string" ? value : value.id || value.name || null;
}

function _mawayArcPos_capture()
{
    var frame = {time: gameTime, interval: _mawayArcPos_interval,
        droids: [], structures: [], oilSites: [], droidDefinitions: [], structureDefinitions: []};
    var oils = enumFeature(-1, "OilResource");
    for (var o = 0; o < oils.length; ++o)
    {
        frame.oilSites.push([oils[o].id, oils[o].x, oils[o].y]);
    }
    if (_mawayArcPos_first)
    {
        frame.map = {width: mapWidth, height: mapHeight};
        _mawayArcPos_first = false;
    }
    for (var player = 0; player < maxPlayers; ++player)
    {
        var droids = enumDroid(player);
        for (var i = 0; i < droids.length; ++i)
        {
            var droid = droids[i];
            if (!_mawayArcPos_droids[droid.id])
            {
                _mawayArcPos_droids[droid.id] = true;
                var weapons = [];
                for (var w = 0; w < (droid.weapons || []).length; ++w)
                {
                    var weapon = _mawayArcPos_component(droid.weapons[w]);
                    if (weapon) weapons.push(weapon);
                }
                frame.droidDefinitions.push([droid.id, droid.name || null,
                    _mawayArcPos_component(droid.body), _mawayArcPos_component(droid.propulsion), weapons, droid.droidType]);
            }
            frame.droids.push([droid.id, droid.player, droid.x, droid.y, droid.health,
                droid.droidType, droid.order, droid.direction]);
        }
        var structures = enumStruct(player);
        for (var j = 0; j < structures.length; ++j)
        {
            var structure = structures[j];
            if (!_mawayArcPos_structures[structure.id])
            {
                _mawayArcPos_structures[structure.id] = true;
                frame.structureDefinitions.push([structure.id, structure.name || null, structure.stattype]);
            }
            frame.structures.push([structure.id, structure.player, structure.x, structure.y,
                structure.health, structure.stattype, structure.status, structure.direction]);
        }
    }
    dump("__WZTACTICAL__" + JSON.stringify(frame) + "__ENDWZTACTICAL__");
}

function _mawayArcPos_eventStartLevel()
{
    _mawayArcPos_capture();
}
setTimer("_mawayArcPos_capture", _mawayArcPos_interval);
