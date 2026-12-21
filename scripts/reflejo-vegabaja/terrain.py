"""Compile PNOA-LiDAR orthometric elevations. See terrain-red-vegas.md."""

import argparse
import gzip
import hashlib
from pathlib import Path
import struct
import time

import numpy as np
from pyproj import Transformer
import requests


ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".local/vega"
ASSET = ROOT / "public/district/reflejo/vega/terreno-v1.bin"
EAST, NORTH = 703200, 4308633
PROJECTION = Transformer.from_crs(25829, 25830, always_xy=True)
# Inclusive game coordinates. Order and bounds are part of the v1 format.
GRIDS = [
    (-12500, -16000, 18750, 16250, 25),
    (750, -2250, 5250, 2500, 5),
    (5350, 2375, 7100, 3900, 5),
]
# Digests cover numeric samples only, independent of multipart MIME headers.
SOURCE_SHA = [
    "ab3531800f3da802381122d7edb3527c0db7c7a88e3313d8ff0d39fdffdc08a6",
    "b81b52cda3fa05b7fcf07b791b6dd758ad4b25d1df855037c63e37e0e9c5b533",
    "91ee622b669bedb8c04991b70121108d45b7ee2076acd8c8fe5ccc95cbea407f",
]


def project(x, z):
    return PROJECTION.transform(EAST + x, NORTH - z)


def coverage(grid):
    x0, z0, x1, z1, h = grid
    u, v = project(*np.meshgrid([x0, x1], [z0, z1]))
    # Include two neighbours on each side and align the requested bounding
    # box to pixel EDGES. IGN's pixel centres are at multiples of the step.
    left, bottom = (np.floor([u.min()/h, v.min()/h]) - 1.5) * h
    right, top = (np.ceil([u.max()/h, v.max()/h]) + 1.5) * h
    return left, bottom, right, top


def download(url):
    for attempt in range(3):
        try:
            response = requests.get(url, timeout=(10, 90))
            response.raise_for_status()
            return response.content
        except requests.RequestException:
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def read_source(grid, expected, refresh, accept_update):
    h = grid[-1]
    left, bottom, right, top = coverage(grid)
    url = ("https://servicios.idee.es/wcs-inspire/mdt?request=GetCoverage"
           f"&service=WCS&version=2.0.1&coverageId=Elevacion25830_{h}"
           f"&format=application/asc&subset=x({left},{right})&subset=y({bottom},{top})")
    cache = CACHE / f"terrain-{h}-{int(left)}.asc.gz"
    fetch = refresh or not cache.exists()
    print(url if fetch else cache)
    raw = download(url) if fetch else gzip.decompress(cache.read_bytes())
    # The ASC is one part of a multipart response, together with .prj and metadata.
    if b"ncols" not in raw:
        raise ValueError(f"WCS did not return an ASCII elevation grid: {raw[:160]!r}")
    lines = raw[raw.index(b"ncols"):].splitlines()
    cols, rows = int((right-left)/h), int((top-bottom)/h)
    fields = dict(ncols=cols, nrows=rows, xllcorner=left, yllcorner=bottom, cellsize=h)
    for line, (field, value) in zip(lines, fields.items()):
        key, actual = line.split()
        if key.decode() != field or float(actual) != value:
            raise ValueError(f"Incorrect grid registration: expected {field} {value}, got {line!r}")
    offset = 6 if lines[5].lower().startswith(b"nodata") else 5
    arr = np.fromstring(b"\n".join(lines[offset:offset+rows]), dtype=np.float64, sep=" ").reshape(rows, cols)
    if not np.all((arr >= 100) & (arr <= 655.35)):
        raise ValueError("Missing or implausible elevations in the source")
    digest = hashlib.sha256(arr.astype("<f4").tobytes()).hexdigest()
    print(f"  {cols} x {rows}, source sha256 {digest}")
    if digest != expected and not accept_update:
        raise ValueError("IGN coverage has changed. Inspect it with --refresh --accept-update --output <candidate>")
    if fetch and digest == expected:
        CACHE.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(gzip.compress(raw, compresslevel=5, mtime=0))
    return arr


def reproject(grid, source):
    x0, z0, x1, z1, h = grid
    left, _, _, top = coverage(grid)
    xs = np.arange(x0, x1 + 1, h)
    zs = np.arange(z0, z1 + 1, h)
    height = np.empty((len(zs), len(xs)), dtype=np.uint16)
    for start in range(0, len(zs), 64):
        u, v = project(*np.meshgrid(xs, zs[start:start+64]))
        a, b = (u - left)/h - .5, (top - v)/h - .5
        i, j = np.floor(a).astype(int), np.floor(b).astype(int)
        if i.min()<0 or j.min()<0 or i.max()+1 >= source.shape[1] or j.max()+1 >= source.shape[0]:
            raise ValueError("Insufficient source border")
        a -= i
        b -= j
        row0 = source[j, i] * (1-a) + source[j, i+1] * a
        row1 = source[j+1, i] * (1-a) + source[j+1, i+1] * a
        height[start:start+len(j)] = np.rint(100 * (row0 * (1-b) + row1 * b))
    return height


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="Request new numeric elevations from IGN")
    parser.add_argument("--accept-update", action="store_true", help="Allow a changed source in a separate candidate")
    parser.add_argument("--output", type=Path, default=ASSET)
    parser.add_argument("--check", action="store_true", help="Compare uncompressed grid bytes without writing")
    args = parser.parse_args()
    if args.accept_update and args.output.resolve() == ASSET.resolve():
        parser.error("--accept-update needs a different output file")
    payload = bytearray(b"LVG1")
    for grid, sha in zip(GRIDS, SOURCE_SHA, strict=True):
        height = reproject(grid, read_source(grid, sha, args.refresh, args.accept_update))
        payload.extend(struct.pack("<5i", *grid))
        # Centimetres. Unsigned subtraction wraps on downhill slopes. Split
        # low and high bytes to keep the near-constant high bytes together.
        deltas = np.diff(height, axis=1, prepend=np.zeros((len(height), 1), dtype=np.uint16))
        payload.extend(deltas.astype("u1").tobytes())
        payload.extend((deltas >> 8).astype("u1").tobytes())
        print(f"  {grid}: {height.min()*.01:.2f} to {height.max()*.01:.2f} m")
    print("Grid sha256:", hashlib.sha256(payload).hexdigest())
    if args.check:
        if gzip.decompress(args.output.read_bytes()) != payload:
            raise ValueError("Grid does not match the distributed asset")
        return
    compressed = gzip.compress(payload, compresslevel=7, mtime=0)
    args.output.parent.mkdir(exist_ok=True, parents=True)
    temp = args.output.with_name(args.output.name + ".part")
    temp.write_bytes(compressed)
    temp.replace(args.output)
    print(f"{len(compressed):,} bytes at {args.output}")


if __name__ == "__main__":
    main()
