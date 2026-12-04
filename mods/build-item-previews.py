"""Build Mods item previews from verified .wz archives and stock base.wz/mp.wz."""

import argparse
import hashlib
import json
import re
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


def preview_stats(record, kind):
    return {field: record[field] for field in KINDS[kind] if field in record}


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

    def definition(prefix, kind, key):
        table_key = (prefix, kind)
        if table_key not in definitions:
            path = f"stats/{kind}.json"
            base = records(mod, path) or stock_defs[kind]
            definitions[table_key] = merge_patch(base, records(mod, prefix + path)) if prefix else base
        return definitions[table_key].get(key)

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
        baseline = stock_defs[kind].get(key)
        parts = []
        weapons = []
        if kind == "structure":
            parts.append(part(record.get("baseModel"), "structs/", "base"))
            parts.extend(part(model, "structs/", "body" if index == 0 else "base")
                         for index, model in enumerate(record.get("structureModel", [])))
            archive_slots = record.get("weapons", [])
            stock_slots = baseline.get("weapons", []) if baseline is not None else archive_slots
            for slot in range(max(len(archive_slots), len(stock_slots))):
                archive_id = archive_slots[slot] if slot < len(archive_slots) else None
                stock_id = stock_slots[slot] if slot < len(stock_slots) else None
                weapon = definition(prefix, "weapons", archive_id)
                stock_weapon = stock_defs["weapons"].get(stock_id)
                if weapon or stock_weapon:
                    weapons.append({
                        "archive": item(prefix, "weapons", archive_id) if weapon else None,
                        "stock": {"name": stock_weapon.get("name") or stock_id,
                                  "stats": preview_stats(stock_weapon, "weapons")} if stock_weapon else None,
                    })
                if weapon:
                    parts.extend(weapon_parts(weapon, slot))
        elif kind == "weapons":
            parts.extend(weapon_parts(record, 0))
        elif kind == "body":
            parts.append(part(record.get("model"), "components/bodies/", "body"))
        elif kind == "sensor":
            parts.append(part(record.get("sensorModel"), "components/weapons/", "body"))
        items[ref] = {"name": record.get("name") or key,
                      "stats": preview_stats(record, kind),
                      "stockStats": preview_stats(baseline, kind) if baseline is not None else None,
                      "parts": [model for model in parts if model], "weapons": weapons}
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
            research = definition(prefix, kind, key) or {}
            for field, target_kind in RESEARCH_LINKS.items():
                linked = [item(prefix, target_kind, target) for target in research.get(field, [])]
                if any(linked):
                    refs[field] = list(dict.fromkeys(ref for ref in linked if ref))
            if not refs and isinstance(research.get("statID"), str):
                for target_kind in KINDS:
                    ref = item(prefix, target_kind, research["statID"])
                    if ref:
                        refs["item"] = [ref]
                        break
        if refs:
            rows.setdefault(change["file"], {})[key] = refs
    return {"stockVersion": comparison["stockVersion"], "items": items, "rows": rows}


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
