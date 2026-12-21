"""Prepare private 3D modelling input from INSPIRE Buildings, Badajoz.

Run with Python 3.10+, lxml, requests and shapely>=2.0. The official files
remain under .local/vega/bu. Pass --refresh to deliberately update them.
Neither source files nor these intermediate rings are public game assets.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, urlsplit, urlunsplit
from zipfile import ZipFile

import requests
import shapely
from lxml import etree as xml
from shapely import Polygon
from shapely.geometry.polygon import orient

WORK = Path(__file__).resolve().parents[2] / ".local" / "vega"
CACHE = WORK / "bu"
PORTAL = "https://www.catastro.hacienda.gob.es/webinspire/"
FEED = "https://www.catastro.hacienda.gob.es/INSPIRE/buildings/ES.SDGC.BU.atom.xml"
TOWNS = (("06088", "Montijo"), ("06103", "Puebla de la Calzada"))
USAGE = {
    "1_residential": "res",
    "2_agriculture": "agr",
    "3_industrial": "ind",
    "4_1_office": "off",
    "4_2_retail": "shop",
    "4_3_publicServices": "pub",
    "": "other",
}
GML = "{http://www.opengis.net/gml/3.2}"
CRS = "urn:ogc:def:crs:EPSG::25829"
PARSER = xml.XMLParser(resolve_entities=False, no_network=True)
PUBLICATION = "Dirección General del Catastro (Ministerio de Hacienda), autora y titular de la información original"


def download(url: str, dest: Path, refresh: bool) -> Path:
    if dest.exists() and not refresh:
        return dest
    result = requests.get(url, timeout=(10, 90))
    result.raise_for_status()
    data = result.content
    if dest.suffix == ".xml":
        if xml.fromstring(data, PARSER).tag != "{http://www.w3.org/2005/Atom}feed":
            raise ValueError(f"Expected ATOM feed from {url}")
    elif not data.startswith(b"PK"):
        raise ValueError(f"Expected ZIP from {url}")
    tmp = dest.with_suffix(".partial")
    tmp.write_bytes(data)
    if dest.suffix == ".zip":
        with ZipFile(tmp) as archive:
            if archive.testzip() is not None:
                raise ValueError(f"Invalid ZIP from {url}")
    tmp.replace(dest)
    return dest


def enclosure(feed: Path, title: str) -> tuple[str, str]:
    entry, = [e for e in xml.parse(feed, PARSER).iter("{*}entry")
              if e.findtext("{*}title", "").strip().casefold() == title.casefold()]
    href = entry.find("{*}link[@rel='enclosure']").get("href")
    url = urlsplit(href)
    if url.netloc != "www.catastro.hacienda.gob.es" or not url.path.lower().startswith("/inspire/buildings/"):
        raise ValueError("Unexpected provider in ATOM")
    # The national feed still links to the provincial file via HTTP.
    return urlunsplit(("https", url.netloc, quote(url.path, safe="/%"), "", "")), entry.findtext("{*}updated")


def features(archive: ZipFile, suffix: str):
    filename, = [name for name in archive.namelist() if name.lower().endswith("." + suffix + ".gml")]
    with archive.open(filename) as stream:
        for _, member in xml.iterparse(stream, tag=GML+"featureMember", no_network=True, resolve_entities=False):
            element = member[0]
            key = element.findtext(".//{*}localId")
            # Link parts only in memory. Do not copy document links, references
            # or addresses from the source records to the generated files.
            yield re.sub(r"[_-]part[0-9]+$", "", key, flags=re.I), element
            member.clear()
            while member.getprevious() is not None:
                del member.getparent()[0]


def ring(node):
    pos = node.find(".//" + GML + "posList")
    if pos is None or pos.get("srsDimension") != "2":
        raise ValueError("Expected 2D GML posList")
    values = list(map(float, pos.text.split()))
    if len(values) != 2 * int(pos.get("count")) or len(values) < 8 or values[:2] != values[-2:]:
        raise ValueError("Incomplete GML ring")
    return list(zip(values[::2], values[1::2]))


def polygons(element):
    for surface in element.iter(GML+"Surface"):
        if surface.get("srsName") != CRS:
            raise ValueError("Unexpected projection. Coordinates must be ETRS89 / UTM 29N.")
        for patch in surface.iter(GML+"PolygonPatch"):
            shell = ring(patch.find(GML+"exterior"))
            holes = [ring(n) for n in patch.findall(GML+"interior")]
            poly = Polygon(shell, holes)
            if not poly.is_valid or poly.area <= 0:
                raise ValueError("Unexpected invalid source polygon")
            yield poly


def rows_for(town: int, archive: ZipFile, meta: dict):
    building_use = {}
    footprints = 0
    for key, feature in features(archive, "building"):
        if key in building_use:
            raise ValueError("Duplicate Building")
        building_use[key] = USAGE[feature.findtext("{*}currentUse", "")]
        footprints += sum(1 for _ in feature.iter(GML+"PolygonPatch"))
    grouped = defaultdict(lambda: defaultdict(list))
    counts = Counter()
    accuracy = set()
    below_grade_only = 0
    for key, feature in features(archive, "buildingpart"):
        accuracy.add(float(feature.findtext(".//{*}horizontalGeometryEstimatedAccuracy")))
        floors = int(feature.findtext("{*}numberOfFloorsAboveGround"))
        if floors < 0:
            raise ValueError("Invalid above-ground floor count")
        if not floors and int(feature.findtext("{*}numberOfFloorsBelowGround")):
            below_grade_only += 1
        counts[floors] += 1
        shapes = list(polygons(feature))
        if not shapes:
            raise ValueError("No planar geometry")
        grouped[key][floors].extend(shapes)
    if not grouped or grouped.keys() != building_use.keys():
        raise ValueError("Incomplete Building to BuildingPart join")
    meta.update({
        "buildings": len(building_use),
        "buildingPolygons": footprints,
        "buildingUses": dict(sorted(Counter(building_use.values()).items())),
        "buildingParts": counts.total(),
        "partsByStoreys": dict(sorted(counts.items())),
        "zeroStoreyParts": counts[0],
        "basementOnlyParts": below_grade_only,
        "buildingsWithoutPositiveStoreys": sum(max(parts) == 0 for parts in grouped.values()),
        "reportedHorizontalAccuracyMetres": sorted(accuracy),
    })
    for key, levels in grouped.items():
        for floors, shapes in sorted(levels.items()):
            # Never fuse neighbours or roofs of different heights. Even one
            # Building can contain disjoint houses, annexes and open courts.
            geometry = shapes[0] if len(shapes) == 1 else shapely.union_all(shapes)
            for poly in shapely.get_parts(geometry):
                if not isinstance(poly, Polygon) or not poly.is_valid:
                    raise ValueError("Unexpected topology after joining equal-height parts")
                poly = orient(poly, sign=-1.0)
                rings = [[v for xy in r.coords[:-1] for v in xy]
                         for r in [poly.exterior, *poly.interiors]]
                yield [town, floors, building_use[key], rings], poly


def write_json(path: Path, data, compact=False):
    tmp = CACHE / (path.name + ".partial")
    with tmp.open("w", encoding="utf-8", newline="\n") as out:
        json.dump(data, out, ensure_ascii=False, allow_nan=False, indent=None if compact else 2,
                  separators=(",", ":") if compact else None)
        out.write("\n")
    tmp.replace(path)


def build(refresh=False):
    CACHE.mkdir(exist_ok=True, parents=True)
    master = download(FEED, CACHE / "feed.xml", refresh)
    province, _ = enclosure(master, "Territorial office 06 Badajoz")
    feed = download(province, CACHE / "badajoz.xml", refresh)
    meta = {
        "provider": PUBLICATION,
        "portal": PORTAL,
        "atom": FEED,
        "province": province,
        "license": PORTAL + "documentos/Licencia.pdf",
        "documentation": PORTAL + "documentos/Conjuntos%20de%20datos.pdf",
        "terms": [
            "Estas geometrías son un intermedio privado para generar una obra 3D diferente.",
            "La licencia INSPIRE de la DGC admite productos transformados con valor añadido, también comerciales.",
            "Atribuir autoría y titularidad a la DGC según el ATOM. No redistribuir originales.",
            "Recreación sin validez oficial. Los datos pueden contener errores o estar desactualizados.",
        ],
        "crs": "EPSG:25829",
        "coordinates": "ETRS89 / UTM 29N, metros este y norte absolutos, sin simplificación",
        "schema": ["municipio", "plantasSobreRasante", "usoDominante", "anillos"],
        "usage": USAGE,
        "method": [
            "BuildingPart define la planta y la altura en número de niveles, no en metros.",
            "Building aporta el uso dominante. No se incluyen direcciones, identificadores ni fotografías.",
            "Se unen superficies contiguas de igual altura solo en el mismo edificio.",
            "Exterior horario e interiores antihorarios, pares x,y sin repetir el vértice de cierre.",
            "Cero plantas sobre rasante se registra aparte en bu/zero-storey.json.",
        ],
        "towns": [],
    }
    out, zero = [], []
    for index, (code, name) in enumerate(TOWNS):
        url, updated = enclosure(feed, f"{code}-{name} buildings")
        path = download(url, CACHE / f"A.ES.SDGC.BU.{code}.zip", refresh)
        stats = {
            "index": index,
            "name": name,
            "municipalCode": code,
            "source": url,
            "updated": updated,
            "retrievedUTC": datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).date().isoformat(),
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        }
        shapes = []
        distribution = Counter()
        with ZipFile(path) as archive:
            metadata, = [m for m in archive.namelist() if ".MD." in m]
            source = xml.fromstring(archive.read(metadata), PARSER)
            stamp = source.findtext(".//{*}dateStamp/{*}Date")
            if stamp != updated[:10]:
                raise ValueError("Metadata date differs from ATOM. Rerun with --refresh.")
            for row, geom in rows_for(index, archive, stats):
                if row[1] == 0:
                    zero.append(row)
                    continue
                shapes.append(geom)
                distribution[row[1]] += 1
                out.append(row)
        stats.update({
            "rows": len(shapes),
            "rowsByStoreys": dict(sorted(distribution.items())),
            "interiorRings": sum(len(p.interiors) for p in shapes),
            "bbox": shapely.total_bounds(shapes).tolist(),
            "sumSurfaceM2": round(sum(p.area for p in shapes), 3),
        })
        print(name, stats["buildings"], "buildings,", stats["rows"], "volumes,", stats["interiorRings"], "holes")
        meta["towns"].append(stats)
    meta["rows"] = len(out)
    meta["zeroStoreyRows"] = len(zero)
    write_json(CACHE / "zero-storey.json", zero, compact=True)
    write_json(WORK / "buildings.json", out, compact=True)
    write_json(WORK / "buildings-meta.json", meta)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--refresh", action="store_true", help="Download a new ATOM and ZIP snapshot")
    build(cli.parse_args().refresh)
