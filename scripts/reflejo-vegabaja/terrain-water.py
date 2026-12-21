"""Compile a clipped, metre-scaled drainage network for Reflejo. See terrain-red-vegas.md."""

import argparse
from collections import Counter
import gzip
import json
from pathlib import Path
import time

from lxml import etree as ET
import numpy as np
from pyproj import Transformer
import requests
import shapely as geo

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".local/vega"
ASSETS = ROOT / "public/district/reflejo/vega"
ASSET = ASSETS / "terreno-v1-cauces.json"
BBOX = "38.755691,-6.802579,39.046999,-6.43881,urn:ogc:def:crs:EPSG::4258"
TRANSFORM = Transformer.from_crs(4258, 25829, always_xy=True).transform
PAGE = 300


def features(layer, refresh):
    seen = set()
    for start in range(0, 30000, PAGE):
        cache = CACHE / f"terrain-{layer}-{start}.xml.gz"
        url = ("https://servicios.idee.es/wfs-inspire/hidrografia?service=WFS&version=2.0.0"
               f"&request=GetFeature&typeNames=hy-p:{layer}&count={PAGE}&bbox={BBOX}&startIndex={start}")
        fetch = refresh or not cache.exists()
        for attempt in range(3):
            try:
                if fetch:
                    response = requests.get(url, timeout=(9, 60))
                    response.raise_for_status()
                    payload = response.content
                else:
                    payload = gzip.decompress(cache.read_bytes())
                tree = ET.fromstring(payload, ET.XMLParser(resolve_entities=False, no_network=True, remove_comments=True))
                rows = tree.findall("{*}member")
                if len(rows) != int(tree.get("numberReturned", -1)):
                    raise ValueError(f"Truncated WFS page: {url}")
                break
            except (requests.RequestException, ET.XMLSyntaxError, ValueError):
                if attempt == 2:
                    raise
                time.sleep(2**attempt)
        if fetch:
            CACHE.mkdir(parents=True, exist_ok=True)
            cache.write_bytes(gzip.compress(payload, compresslevel=3, mtime=0))
        for row in rows:
            identifier = row[0].get("{http://www.opengis.net/gml/3.2}id")
            if not identifier or identifier in seen:
                raise ValueError(f"Missing or duplicate feature {identifier} in {url}")
            seen.add(identifier)
            yield row
        if len(rows) < PAGE:
            print(layer, len(seen), flush=True)
            return
    raise ValueError(f"Unexpectedly large WFS response for {layer}")


def shape(row):
    geom = row.find(".//{*}geometry")[0]
    if not geom.get("srsName", "").endswith("/4258"):
        raise ValueError("Unexpected coordinate system")
    rings = []
    for pos in geom.findall(".//{*}posList"):
        # GML 4258 uses lat,lon. Reflejo uses +X east, +Z south.
        a = np.fromstring(pos.text, sep=" ").reshape(-1, 2)
        u, v = TRANSFORM(a[:, 1], a[:, 0])
        rings.append(np.column_stack((u-703200, 4308633-v)))
    if ET.QName(geom).localname == "LineString":
        return geo.LineString(rings[0])
    if ET.QName(geom).localname == "Polygon":
        return geo.Polygon(rings[0], rings[1:]).buffer(0)
    raise ValueError("Unexpected geometry")


def obstacles(valley, refresh):
    roads, clearance, result = [], [], []
    for buildings, lanes in valley["tiles"].values():
        for shell in buildings:
            # Outer perimeter includes courtyards, which should stay dry.
            boundary = np.array(shell[6][:2*shell[5][0]]).reshape(-1, 2)*.01
            result.append(geo.Polygon(boundary).buffer(.9, quad_segs=2))
        for a,b,u,v,width,*_ in lanes:
            roads.append(geo.LineString([(a*.01, b*.01), (u*.01, v*.01)]))
            clearance.append(width*.005 + 1.94)
    result.extend(geo.buffer(roads, clearance, quad_segs=4))
    result.extend(shape(m).buffer(4.5, quad_segs=4) for m in features("Crossing", refresh))
    # Hand-built plaza scenes, market forecourt, original district and bridge.
    result.extend(geo.Point(p["at"]).buffer(42) for p in valley["plazas"])
    result.extend([geo.Point(6172,3040).buffer(23), geo.box(3119,140,3249,234),
                   geo.box(-501,-1001,350,1001)])
    return geo.STRtree(result)


def attributes(row):
    label = row.findtext(".//{*}text", "").strip()
    nature = row.findtext(".//{*}LocalisedCharacterString", "")
    persistence = row.find(".//{*}persistence")
    wet = persistence is not None and persistence.get("{http://www.w3.org/1999/xlink}href", "").endswith("/perennial")
    upper = float(row.findtext(".//{*}upper", 0) or 0)
    # Width is a plausible visual estimate within survey classes. A waterbody
    # is represented by its actual shoreline rather than an estimated ribbon.
    if nature == "Tubería":
        return None
    if nature == "Canal":
        return label, 2, 20
    if nature == "Acequia":
        return label, 3, 17 if label else 12
    if nature == "Curso natural":
        width = 200 if label == "Río Guadiana" else (104 if upper > 5 else 32 if upper else 21)
        return label, 1 if wet else 0, width
    if nature in ("Lago", "Embalse"):
        return label, 4 if wet or nature == "Embalse" else 5, 0
    raise ValueError(f"Unknown kind: {nature}")


def paths(geometry, kind):
    if geometry.is_empty:
        return
    if hasattr(geometry, "geoms"):
        for child in geometry.geoms:
            yield from paths(child, kind)
    elif kind < 4 and isinstance(geometry, geo.LineString) and geometry.length >= 4:
        yield geometry
    elif kind >= 4 and isinstance(geometry, geo.Polygon) and geometry.area >= 24:
        yield geometry


def dry_passages(line, tree, clearance):
    # Clip after simplification, then keep the entire bed and both banks out
    # of roads and occupied land. The runtime doesn't grow the width at bends.
    ids = tree.query(line, predicate="dwithin", distance=clearance)
    if not len(ids):
        return line
    avoid = geo.buffer(tree.geometries.take(ids), clearance, quad_segs=5)
    return line.difference(geo.union_all(avoid))


def flat(line):
    coords = np.rint(geo.get_coordinates(line)*10).astype(np.int32)
    return coords[np.r_[True, (np.diff(coords, axis=0)!=0).any(axis=1)]].ravel().tolist()


def lake_tiles(rows):
    # Keep full shorelines for the map. A separate set of small draw patches
    # avoids tessellating all of Los Canchales from either shore.
    patches = []
    for i, row in enumerate(rows):
        if row[1] < 4:
            continue
        rings = [np.array(a).reshape(-1, 2)*.1 for a in [row[3],*(row[4] if len(row)>4 else [])]]
        lake = geo.Polygon(rings[0], rings[1:])
        west, north, east, south = lake.bounds
        if east-west <= 126 and south-north <= 126:
            patches.append([i, row[3], *row[4:]])
            continue
        for x in range(int(west//128), int(east//128)+1):
            for z in range(int(north//128), int(south//128)+1):
                box = geo.box(x*128,z*128,(x+1)*128,(z+1)*128)
                for part in paths(geo.set_precision(lake.intersection(box),.1), row[1]):
                    patch = [i, flat(part.exterior)[:-2]]
                    if len(part.interiors):
                        patch.append([flat(h)[:-2] for h in part.interiors])
                    patches.append(patch)
    return patches


def compile_water(refresh):
    valley = json.loads((ASSETS / "valle.json").read_text(encoding="utf-8"))
    area = geo.union_all([geo.Point(p["at"]).buffer(15000, quad_segs=256) for p in valley["plazas"][:2]])
    tree = obstacles(valley, refresh)
    rows, names = [], {"":0}
    for layer in ("Watercourse","StandingWater"):
        for row in features(layer, refresh):
            attr = attributes(row)
            if not attr:
                continue
            label, kind, width = attr
            geometry = shape(row).intersection(area)
            # In the built-up Cabrillas section the visible low-flow channel
            # is much narrower than the floodplain class in IGR-HI.
            if label == "Arroyo de las Cabrillas" and geometry.intersects(geo.box(2580,350,3800,705)):
                width = min(width, 31)
            for part in paths(geometry, kind):
                # Roads, fixtures and Catastro geometry can share boundaries.
                # Quantization to decimetres adds at most 7.1 cm of error.
                simplified = part.simplify(.65 if kind < 4 else .9, preserve_topology=True)
                safe = dry_passages(simplified, tree, width*.05 + .34)
                for span in paths(safe, kind):
                    if kind < 4:
                        line = flat(span)
                        if len(line) < 4:
                            continue
                        rows.append([names.setdefault(label, len(names)),kind,width,line])
                    else:
                        polygon = geo.set_precision(span, .1)
                        for pond in paths(polygon, kind):
                            holes = [flat(h)[:-2] for h in pond.interiors]
                            item = [names.setdefault(label, len(names)),kind,width,flat(pond.exterior)[:-2]]
                            if holes:
                                item.append(holes)
                            rows.append(item)
    print("Clipped paths by type:", sorted(Counter(r[1] for r in rows).items()), "names:", len(names))
    if not all(name in names for name in ("Río Guadiana", "Canal de Montijo", "Arroyo de las Cabrillas")):
        raise ValueError("Missing essential watercourse")
    return {"names":list(names), "rows":rows, "lakes":lake_tiles(rows)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--output", type=Path, default=ASSET)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = json.dumps(compile_water(args.refresh), separators=(",", ":"), ensure_ascii=False).encode()
    if args.check:
        if data != args.output.read_bytes():
            raise ValueError("Watercourses have changed")
        return
    args.output.parent.mkdir(exist_ok=True, parents=True)
    temp = args.output.with_name(args.output.name + ".part")
    temp.write_bytes(data)
    temp.replace(args.output)
    print(f"{len(data):,} bytes at {args.output}")


if __name__ == "__main__":
    main()
