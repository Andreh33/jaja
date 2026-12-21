"""Altitude supplement for Reflejo. Run after buildings.py and compile.py.

    .local/vega/env/Scripts/python.exe -X utf8 scripts/reflejo-vegabaja/alturas.py
    .local/vega/env/Scripts/python.exe -X utf8 scripts/reflejo-vegabaja/alturas.py --check

Reuses their dependencies and private GML cache. --refresh fetches the WCS
grids again. --check compares without replacing public data. Never modifies
valle.json, its row[4] keys or its declared above-ground storeys in row[3].

dm[id] > 0 is a representative roof height above ground, derived from LiDAR
and rounded to decimetres, not a survey of the eaves. 0 keeps the game's
estimate from declared storeys or the dimensions of a hand-authored facade.

Obra derivada de MDSNE 2008-2015 CC-BY 4.0 scne.es
https://pnoa.ign.es/pnoa-lidar/modelo-digital-de-superficie-normalizado
https://pnoa.ign.es/pnoa-lidar/primera-cobertura
Dirección General del Catastro (Ministerio de Hacienda), autora y titular
de la información original. Recreación sin validez oficial.
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
from collections import Counter
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from pyproj import Transformer
import requests
from requests.adapters import HTTPAdapter
import shapely as sh
from urllib3.util.retry import Retry

from buildings import CACHE as BU, TOWNS, WORK, features, polygons

PUBLIC = Path(__file__).resolve().parents[2] / "public/district/reflejo/vega"
CACHE = WORK / "alturas"
WCS = ("https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage"
       "&COVERAGEID=mdsn_e025&FORMAT=application/asc")
# WCS DescribeCoverage, EPSG:3042. Snap requests to its native cell boundaries.
# GeoTIFF on this endpoint truncates the heights to integers. ASCII keeps them.
X0, Y0, STEP = -1005856.923, 4866831.867, 2.502228893
SIZE = 2000
COL, ROW = 475100, 216000
WEST, NORTH = X0 + COL * STEP, Y0 - ROW * STEP
WIDTH, HEIGHT = 3 * SIZE, 4 * SIZE
# Pin the numeric grid independently of HTTP headers and cache compression.
GRID_SHA = "e6d50622a58aafe24260dfcad599804e18a342e8da0aaeaa9228bea43a18435a"
EASTING, NORTHING = 703200, 4308633


def grid_tile(session, col, row, refresh):
    west, north = X0 + col * STEP, Y0 - row * STEP
    south = north - SIZE * STEP
    url = (WCS + f"&SUBSET=x({west:.5f},{west+SIZE*STEP:.5f})"
           f"&SUBSET=y({south:.5f},{north:.5f})")
    path = CACHE / f"mds_{col}_{row}.asc.gz"
    fetch = refresh or not path.exists()
    if fetch:
        print("IGN", path.name, flush=True)
        response = session.get(url, timeout=(15, 90))
        response.raise_for_status()
        raw = response.content
    else:
        raw = gzip.decompress(path.read_bytes())
    # The WCS response contains an ArcGrid and a .prj in separate MIME parts.
    if b"ncols" not in raw or b"Transverse_Mercator" not in raw:
        raise ValueError(f"Incorrect WCS format in {path.name}")
    *lines, body = raw[raw.index(b"ncols"):].split(b"\n", 5)
    header = {line.split()[0].decode(): float(line.split()[1]) for line in lines}
    if (header["nrows"] != SIZE or header["ncols"] != SIZE
            or abs(header["cellsize"] - STEP) > 1e-6
            or abs(header["xllcorner"] - west) > .001
            or abs(header["yllcorner"] - south) > .001):
        raise ValueError(f"Incorrect WCS alignment in {path.name}")
    data = np.fromstring(body.split(b"--wcs")[0], sep=" ", dtype=np.float32).reshape(SIZE, SIZE)
    if not np.isfinite(data).all() or data.max() <= 0:
        raise ValueError(f"Missing WCS values in {path.name}")
    if fetch:
        tmp = path.with_suffix(".partial")
        tmp.write_bytes(gzip.compress(raw, compresslevel=2, mtime=0))
        tmp.replace(path)
    return data


def elevation_grid(refresh):
    CACHE.mkdir(exist_ok=True, parents=True)
    grid = np.empty((HEIGHT, WIDTH), dtype=np.float32)
    with requests.Session() as session:
        retry = Retry(total=3, backoff_factor=1, status_forcelist=[429, 502, 503, 504])
        session.mount("https://", HTTPAdapter(max_retries=retry))
        for j in range(0, HEIGHT, SIZE):
            for i in range(0, WIDTH, SIZE):
                grid[j:j+SIZE, i:i+SIZE] = grid_tile(session, COL+i, ROW+j, refresh)
    if hashlib.sha256(grid.astype("<f4", copy=False)).hexdigest() != GRID_SHA:
        raise ValueError("MDSnE changed. Review grid, dates and sample coverage before updating GRID_SHA")
    return grid


def outline(row):
    xy = np.asarray(row[6], dtype=float).reshape(-1, 2) / 100
    xy[:, 0] += EASTING
    xy[:, 1] = NORTHING - xy[:, 1]
    rings = np.split(xy, row[5][:-1])
    return sh.Polygon(rings[0], rings[1:])


def construction_years(rows, shapes):
    # Link by ground position and exact above-ground storeys, never by file
    # order. A newer annex or an ambiguous join keeps the cadastral fallback.
    years = np.zeros(len(rows), dtype=int)
    for town, (code, name) in enumerate(TOWNS):
        parts, floors, dates = [], [], []
        with ZipFile(BU / f"A.ES.SDGC.BU.{code}.zip") as archive:
            ends = {k: b.findtext(".//{*}dateOfConstruction//{*}end", "")[:4]
                    for k, b in features(archive, "building")}
            for key, part in features(archive, "buildingpart"):
                levels = int(part.findtext("{*}numberOfFloorsAboveGround"))
                if not levels:
                    continue
                year = ends[key]
                for poly in polygons(part):
                    parts.append(poly)
                    floors.append(levels)
                    dates.append(int(year) if year.isdigit() else 0)
        ids = np.array([r[4] for r in rows if r[2] == town])
        i, j = sh.STRtree(parts).query(sh.point_on_surface(shapes[ids]), predicate="within")
        single = np.bincount(i)[i] == 1
        take = ids[i[single]]
        if (len(take) < .999 * len(ids)
                or not np.array_equal(np.array(floors)[j[single]], [rows[k][3] for k in take])):
            raise ValueError(f"Refresh or check Catastro GML against valle.json in {name}")
        years[take] = np.array(dates)[j[single]]
    return years


def observed_height(grid, footprint, row):
    # Ignore border pixels, where interpolation includes the adjoining street
    # or a neighbouring roof. A negative buffer also expands interior patios.
    core = footprint.buffer(-.85, quad_segs=2)
    if core.is_empty:
        return 0
    x0, y0, x1, y1 = core.bounds
    i, j = int((x0-WEST) // STEP), int((NORTH-y1) // STEP)
    u, v = int((x1-WEST) // STEP)+1, int((NORTH-y0) // STEP)+1
    if i < 0 or j < 0 or u > WIDTH or v > HEIGHT:
        raise ValueError("Extend the MDSnE grid to cover the new footprints")
    x = WEST + (np.arange(i, u) + .5) * STEP
    y = NORTH - (np.arange(j, v) + .5) * STEP
    inside = sh.contains_xy(core, x[None, :], y[:, None])
    samples = grid[j:v, i:u][inside]
    good = samples[samples > 0]
    if good.size < max(2, samples.size * .65):
        return 0
    # A narrow house may contain only two samples. Require a consistent
    # pair in that case, since a median alone could mix separate roofs.
    if good.size == 2 and abs(good[0] - good[1]) > .5:
        return 0
    # Ignore discontinuities, chimneys and probable renovations. Bounds are
    # rejection criteria only. Never clamp a measurement into a plausible one.
    q1, median, q3 = np.percentile(good, [25, 50, 75])
    if q3 - q1 > 1.9 or np.count_nonzero(abs(good-median) <= 1.35) < .65 * good.size:
        return 0
    kind, floors = row[1], row[3]
    min_h = max(3 if row[8] else 2.5, 2.55 * floors)
    max_h = 3.8 * floors + 1.8
    if kind == 1:
        min_h, max_h = max(3.8, min_h), max(11.5, max_h)
    if kind in (2, 3):
        min_h = max(3.5, min_h + .4)
        max_h += 1.5
    return round(median * 10) if min_h <= median <= max_h else 0


def measure(grid, shapes, rows, years):
    project = Transformer.from_crs(25829, 3042, always_xy=True)
    utm = sh.transform(shapes, project.transform, interleaved=False)
    dm, report = [], Counter()
    for row, geometry, year in zip(rows, utm, years, strict=True):
        height = 0
        if row[1] >= 4 or any(place != -1 for _, place in row[8]):
            # Includes the side elevations of the authored theatre and bars.
            label = "modelado"
        elif not geometry.is_valid or not year:
            label = "geometría o fecha dudosa"
        elif year >= 2009:
            # First coverage in Extremadura began in October 2009.
            label = "fecha posterior o coetánea al vuelo"
        else:
            height = observed_height(grid, geometry, row)
            label = "LiDAR" if height else "muestras insuficientes o incompatibles"
        report[label] += 1
        dm.append(height)
    print(dict(report))
    return dm


def coverage(valley, shapes, rows, dm):
    points = sh.get_coordinates(sh.centroid(shapes))
    x, z = points[:, 0] - EASTING, NORTHING - points[:, 1]
    barbano = (x >= 5600) & (x <= 6660) & (z >= 2510) & (z <= 3490)
    puebla = np.array([r[2] == 1 for r in rows])
    used = np.asarray(dm) > 0
    for name, mask in [("Montijo", ~barbano & ~puebla), ("Puebla", puebla), ("Barbaño", barbano)]:
        print(name, int(sum(used & mask)), "de", int(sum(mask)))
        if np.count_nonzero(used & mask) < .2 * mask.sum():
            raise ValueError(f"Missing or misaligned coverage for {name}")
    tree = sh.STRtree(shapes)
    avenues = {}
    for town, idx, _, coords in valley["network"]:
        if idx < 0 or not valley["names"][idx].startswith(("Avenida ", "Plaza de España", "Ronda ")):
            continue
        xy = np.asarray(coords, dtype=float).reshape(-1, 2) / 10
        xy[:, 0] += EASTING
        xy[:, 1] = NORTHING - xy[:, 1]
        near = tree.query(sh.LineString(xy), predicate="dwithin", distance=18)
        avenues.setdefault((town, valley["names"][idx]), set()).update(near)
    for (town, name), ids in sorted(avenues.items()):
        count = sum(dm[i] > 0 for i in ids)
        print(TOWNS[town][1], name, count, "de", len(ids))
        if ids and not count:
            raise ValueError(f"Missing coverage near {name}")


def build(refresh=False, check=False):
    data = (PUBLIC / "valle.json").read_bytes()
    edition = hashlib.sha256(data).hexdigest()[:14]
    valley = json.loads(data)
    rows = sorted((r for block in valley["tiles"].values() for r in block[0]), key=lambda r: r[4])
    if any(r[4] != i for i, r in enumerate(rows)):
        raise ValueError("Expected unique dense row[4] keys")
    shapes = np.array([outline(r) for r in rows])
    years = construction_years(rows, shapes)
    dm = measure(elevation_grid(refresh), shapes, rows, years)
    coverage(valley, shapes, rows, dm)
    result = json.dumps(dict(edition=edition, dm=dm), separators=(",", ":")).encode()
    target = PUBLIC / "alturas-v1.json"
    print(edition, len(result), "bytes", hashlib.sha256(result).hexdigest())
    if check:
        if result != target.read_bytes():
            raise ValueError("Regenerate and review alturas-v1.json")
    else:
        tmp = CACHE / "alturas-v1.partial"
        tmp.write_bytes(result)
        tmp.replace(target)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--refresh", action="store_true", help="Download fresh MDSnE grids")
    cli.add_argument("--check", action="store_true", help="Compare without writing the public asset")
    build(**vars(cli.parse_args()))
