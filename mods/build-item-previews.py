"""Build Mods item previews from verified .wz archives and stock base.wz/mp.wz."""

import argparse
import hashlib
import json
import re
from functools import cache
from pathlib import Path
from zipfile import ZipFile


KINDS = {
    "structure": ("hitpoints", "armour", "thermal", "buildPower", "buildPoints", "resistance"),
    "weapons": ("damage", "radiusDamage", "minRange", "shortRange", "longRange", "shortHit", "longHit", "numRounds"),
    "body": ("hitpoints", "armourKinetic", "armourHeat", "buildPower", "buildPoints", "weight", "weaponSlots"),
    "propulsion": ("speed", "turnSpeed", "buildPower", "weight"),
    "sensor": ("range", "buildPower", "buildPoints", "weight"),
}
RESEARCH_LINKS = {"resultStructures": "structure", "redStructures": "structure",
                  "resultWeapons": "weapons", "redWeapons": "weapons",
                  "resultBodies": "body", "redBodies": "body"}
UNLOCK_FIELDS = {"structure": ("resultStructures",), "weapons": ("resultComponents", "resultWeapons"),
                 "body": ("resultComponents", "resultBodies"), "propulsion": ("resultComponents",),
                 "sensor": ("resultComponents",)}


def asset(archives, path):
    for archive, names in archives:
        entry = names.get(path.lower())
        if entry is not None:
            return archive.read(entry)
    return None


def sources(archives):
    return [(archive, {name.lower(): name for name in archive.namelist()}) for archive in archives]


def records(archives, path):
    return json.loads(asset(archives, path) or b"{}")


def references(record, field):
    values = record.get(field)
    if not isinstance(values, list):
        return []
    return [value for value in values if isinstance(value, str) and value]


def merge_patch(original, patch):
    result = original.copy() if isinstance(original, dict) else {}
    for key, value in patch.items():
        if value is None:
            result.pop(key, None)
        else:
            result[key] = merge_patch(result.get(key), value) if isinstance(value, dict) else value
    return result


def save_asset(output, data, extension):
    name = hashlib.sha256(data).hexdigest() + extension
    target = output / name
    if not target.exists():
        target.write_bytes(data)
    return name


def build_preview(comparison, archive, stock, output):
    mod = sources([archive])
    all_sources = mod + stock
    stock_defs = {
        kind: records(stock, f"stats/{kind}.json")
        for kind in (*KINDS, "research")
    }
    definitions = {}
    items = {}
    rows = {}
    research_graphs = {}
    research_rows = {}

    def definition_table(prefix, kind):
        table_key = (prefix, kind)
        if table_key not in definitions:
            path = f"stats/{kind}.json"
            base = records(mod, path) or stock_defs[kind]
            definitions[table_key] = merge_patch(base, records(mod, prefix + path)) if prefix else base
        return definitions[table_key]

    def definition(prefix, kind, key):
        return definition_table(prefix, kind).get(key)

    @cache
    def research_unlocks(prefix, kind):
        unlocks = {}
        for topic, record in definition_table(prefix, "research").items():
            targets = dict.fromkeys(target for field in UNLOCK_FIELDS[kind] for target in references(record, field))
            for target in targets:
                unlocks.setdefault(target, []).append(topic)
        return unlocks

    def pathway(prefix, unlocks):
        topics = definition_table(prefix, "research")
        graph = research_graphs.setdefault(prefix, {})
        pending = list(unlocks)
        while pending:
            topic = pending.pop()
            if topic in graph:
                continue
            record = topics.get(topic)
            if record is None:
                graph[topic] = None
                continue
            required = list(dict.fromkeys(references(record, "requiredResearch")))
            graph[topic] = {"name": record.get("name") or topic, "requires": required}
            pending.extend(required)
        return {"context": prefix, "unlocks": unlocks}

    def part(model, directory, role, slot=0):
        if not isinstance(model, str) or not re.fullmatch(r"[\w./-]+\.pie", model, re.I):
            return None
        path = model.lower()
        data = asset(all_sources, path if "/" in path else directory + path)
        if not data or not re.match(rb"PIE\s+[234]\b", data):
            return None
        result = {"pie": save_asset(output, data, ".pie"), "role": role, "slot": slot}
        texture = re.search(rb"^\s*TEXTURE\s+\d+\s+([\w.-]+\.png)\b", data, re.M | re.I)
        if texture:
            png = asset(all_sources, "texpages/" + texture.group(1).decode("ascii"))
            if png and png.startswith(b"\x89PNG\r\n\x1a\n"):
                result["texture"] = save_asset(output, png, ".png")
        return result

    def weapon_parts(weapon, slot):
        return [part(weapon.get(field), "components/weapons/", role, slot)
                for field, role in (("mountModel", "mount"), ("model", "weapon"))]

    def item(prefix, kind, key):
        record = definition(prefix, kind, key)
        if not record:
            return None
        ref = f"{prefix}{kind}/{key}"
        if ref in items:
            return ref
        parts = []
        weapons = []
        if kind == "structure":
            parts.append(part(record.get("baseModel"), "structs/", "base"))
            parts.extend(part(model, "structs/", "body" if index == 0 else "base")
                         for index, model in enumerate(record.get("structureModel", [])))
            for slot, weapon_id in enumerate(record.get("weapons", [])):
                weapon = definition(prefix, "weapons", weapon_id)
                if weapon:
                    weapons.append(item(prefix, "weapons", weapon_id))
                    parts.extend(weapon_parts(weapon, slot))
        elif kind == "weapons":
            parts.extend(weapon_parts(record, 0))
        elif kind == "body":
            parts.append(part(record.get("model"), "components/bodies/", "body"))
        elif kind == "sensor":
            parts.append(part(record.get("sensorModel"), "components/weapons/", "body"))
        stats = {field: record[field] for field in KINDS[kind] if field in record}
        baseline = stock_defs[kind].get(key, {})
        differences = {field: baseline[field] for field, value in stats.items()
                       if type(value) in (int, float)
                       and type(baseline.get(field)) in (int, float)
                       and baseline[field] != value}
        items[ref] = {"name": record.get("name") or key, "stats": stats,
                      "parts": [model for model in parts if model], "weapons": weapons}
        if differences:
            items[ref]["stockDifferences"] = differences
        unlocks = research_unlocks(prefix, kind).get(key)
        if unlocks:
            items[ref]["pathway"] = pathway(prefix, unlocks)
        return ref

    for change in comparison["changes"]:
        prefix, filename = change["file"].rsplit("stats/", 1)
        kind = filename.removesuffix(".json")
        key = change["id"]
        refs = {}
        if kind in KINDS:
            ref = item(prefix, kind, key)
            if ref:
                refs["item"] = [ref]
        elif kind == "research":
            topic_record = definition(prefix, kind, key) or {}
            for field, target_kind in RESEARCH_LINKS.items():
                linked = [item(prefix, target_kind, target) for target in references(topic_record, field)]
                if any(linked):
                    refs[field] = list(dict.fromkeys(ref for ref in linked if ref))
            if not refs and isinstance(topic_record.get("statID"), str):
                for target_kind in KINDS:
                    ref = item(prefix, target_kind, topic_record["statID"])
                    if ref:
                        refs["item"] = [ref]
                        break
            if topic_record:
                research_rows.setdefault(change["file"], {})[key] = pathway(prefix, [key])
        if refs:
            rows.setdefault(change["file"], {})[key] = refs
    return {"items": items, "rows": rows, "research": research_graphs, "researchRows": research_rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archives", type=Path)
    parser.add_argument("stock", type=Path)
    parser.add_argument("--mods", type=Path, default=Path(__file__).parent)
    args = parser.parse_args()
    output = args.mods / "preview-assets"
    output.mkdir(exist_ok=True)
    previews = {}
    with ZipFile(args.stock / "mp.wz") as mp, ZipFile(args.stock / "base.wz") as base:
        for source in sorted(args.archives.glob("*.wz")):
            sha = hashlib.sha256(source.read_bytes()).hexdigest()
            if sha != source.stem:
                raise ValueError(f"Archive hash mismatch: {source.name}")
            comparison = json.loads((args.mods / f"{sha}.json").read_text(encoding="utf-8"))
            with ZipFile(source) as archive:
                previews[sha] = build_preview(comparison, archive, sources([mp, base]), output)
    (args.mods / "item-previews.json").write_text(
        json.dumps(previews, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
