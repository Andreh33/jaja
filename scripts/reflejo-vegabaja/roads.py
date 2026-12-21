"""Rebuild Vega Baja street centerlines from official IGN INSPIRE data.

From the repo root, use .local/vega/env/Scripts/python.exe scripts/reflejo-vegabaja/roads.py
Requires requests, lxml, pyproj and shapely 2. Source pages are cached in
.local/vega/roads; use --refresh to request the latest public service edition.
"""
import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
import json
from urllib.parse import urlencode

from lxml import etree as ET
from pyproj import Transformer
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
import shapely
from shapely.geometry import LineString, shape

ROOT = Path(__file__).resolve().parents[2] / ".local" / "vega"
CACHE = ROOT / "roads"
AREA = (("6088", "Montijo", 1181184), ("6103", "Puebla de la Calzada", 1181199))
# Bounding rectangle includes both entire municipal polygons, not just town centers.
BBOX = (-6.6526, 38.8551, -6.5177, 39.0373)
WFS = "https://servicios.idee.es/wfs-inspire/transportes"
AU = "https://api-features.ign.es/collections/administrativeunit/items"
BASE = WFS + "?service=WFS&version=2.0.0&request=GetFeature&typeNames=tn-ro:"
LINKS = BASE + "RoadLink&count=5000&bbox=38.8551,-6.6526,39.0373,-6.5177,urn:ogc:def:crs:EPSG::4258"
TYPES = {
    "Road": "VIAL_LI", "RoadName": "NOM_VI", "FormOfWay": "TIPO_VI",
    "FunctionalRoadClass": "ORDE_VI", "NumberOfLanes": "NCAR_VI",
    "RoadSurfaceCategory": "CATE_VI",
}
XLINK = "{http://www.w3.org/1999/xlink}href"
FILTER = """<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:net="http://inspire.ec.europa.eu/schemas/net/4.0" xmlns:base="http://inspire.ec.europa.eu/schemas/base/3.3" xmlns:tn-ro="http://inspire.ec.europa.eu/schemas/tn-ro/4.0"><fes:PropertyIsLike wildCard="*" singleChar="?" escapeChar="!"><fes:ValueReference>net:inspireId/base:Identifier/base:localId</fes:ValueReference><fes:Literal>{prefix}*</fes:Literal></fes:PropertyIsLike></fes:Filter>"""
# Road and RoadName are non-spatial, joined using the official network references.
class Sources:
    def __init__(self, refresh):
        CACHE.mkdir(parents=True, exist_ok=True)
        self.refresh = refresh
        self.session = requests.Session()
        self.session.mount("https://", HTTPAdapter(max_retries=Retry(
            total=3, backoff_factor=1, status_forcelist=[429, 502, 503, 504])))
        self.sources = {}

    def fetch(self, name, url):
        path = CACHE / name
        if self.refresh or not path.is_file():
            print("IGN", name, flush=True)
            response = self.session.get(url, timeout=(15, 110))
            response.raise_for_status()
            raw = response.content
            if name.endswith(".xml"):
                tree = ET.fromstring(raw, parser=ET.XMLParser(resolve_entities=False, no_network=True))
                if not tree.tag.endswith("FeatureCollection"):
                    raise ValueError(tree.findtext(".//{*}ExceptionText") or "Invalid WFS response")
            else:
                json.loads(raw)
            path.write_bytes(raw)
        self.sources[name] = {"url": url, "bytes": path.stat().st_size,
                              "downloaded": datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat()}
        return path.read_bytes()

    def pages(self, name, url):
        start = 0
        while True:
            page = name + ("-" + str(start) if start else "") + ".xml"
            data = self.fetch(page, url + ("&STARTINDEX=" + str(start) if start else ""))
            tree = ET.fromstring(data, parser=ET.XMLParser(resolve_entities=False, no_network=True))
            members = tree.findall("{*}member")
            count = len(members)
            if int(tree.attrib["numberReturned"]) != count:
                raise ValueError("Incomplete WFS page: " + name)
            self.sources[page].update(returned=count, edition=tree.attrib.get("timeStamp"))
            for member in members:
                yield member[0]
            if not tree.attrib.get("next") or not count:
                break
            start += count

    def extent(self, code, name, feature):
        # The numeric feature ID may change between IGN administrative editions.
        url = AU + "/" + str(feature) + "?f=json"
        doc = json.loads(self.fetch(f"municipality-{feature}.json", url))
        if doc["properties"]["nameunit"] != name or not doc["properties"]["nationalcode"].endswith("0" + code):
            raise ValueError("IGN municipality changed, update AREA: " + name)
        area = shapely.make_valid(shape(doc["geometry"]))
        if not shapely.box(*BBOX).covers(area):
            raise ValueError("Update RoadLink bbox for " + name)
        shapely.prepare(area)
        return area

def records(sources):
    attributes = defaultdict(dict)
    roads = {}
    labels = {}
    for town, _, _ in AREA:
        for layer, prefix in TYPES.items():
            query = urlencode({"FILTER": FILTER.format(prefix=prefix + town)})
            for row in sources.pages(layer + "-" + town, BASE + layer + "&count=5000&" + query):
                code = row.findtext(".//{*}localId")
                if not code.startswith(prefix + town):
                    raise ValueError("Unexpected feature outside municipal prefix " + code)
                if layer == "Road":
                    roads[code] = (row.findtext(".//{*}text"), row.findtext(".//{*}nationalRoadCode"),
                        [e.attrib[XLINK].split("ROADLINK_")[-1] for e in row.findall(".//{*}link")])
                elif layer == "RoadName":
                    parent = row.find(".//{*}element").attrib[XLINK].split("TN-RO_ROAD_")[-1]
                    labels[parent] = row.findtext(".//{*}text")
                else:
                    link = row.find(".//{*}element").attrib[XLINK].split("ROADLINK_")[-1]
                    attributes[link][layer] = (row[-1].text or row[-1].attrib.get(XLINK, "")).strip().split("/")[-1]
    for code,(raw, national, links) in roads.items():
        name = (raw or labels.get(code) or "").strip()
        if name in ("-997", "-998", "-999"):
            name = ""
        # IGN links the two identically named squares to opposite settlement
        # qualifiers. Locate the Montijo plaza by its polygon on the PNOA.
        if code == "VIAL_LI60880000063":
            name = "Plaza de España"
        elif code == "VIAL_LI60880000799":
            name = "Plaza de España (Lácara)"
        for link in links:
            if name and (not attributes[link].get("name") or national):
                attributes[link]["name"] = name
    return attributes

def profile(attrs):
    """Estimate full pavement width in metres. INSPIRE carries no width per link."""
    kind = attrs.get("FormOfWay", "")
    role = attrs.get("FunctionalRoadClass", "")
    lanes = int(attrs.get("NumberOfLanes") or 0)
    name = attrs.get("name", "")
    if kind in {"walkway","pedestrianZone","cycleway","footpath","stairs"} or name == "Plaza de España":
        return 3.2, 2
    if kind == "slipRoad":
        return (3.9 if lanes < 2 else 6.7), 1
    if role and role != "ninthClass":
        return (4.4 if lanes == 1 else 8.6 if role == "secondClass" else 7.4), 1
    if kind == "tractorRoad" or (attrs.get("RoadSurfaceCategory") == "unpaved" and not name.startswith("VIAL ")):
        return (3.5 if kind else 2.75), 3
    if attrs.get("RoadSurfaceCategory") == "paved" or name:
        return (4.4 if lanes == 1 else 6.4 if lanes > 1 else 5.7), 0
    return 3.4, 3

def segments(geom):
    if geom.is_empty:
        return
    if isinstance(geom, LineString):
        yield geom
    elif hasattr(geom, "geoms"):
        for member in geom.geoms:
            yield from segments(member)

def main(refresh):
    sources = Sources(refresh)
    areas = [sources.extent(*entry) for entry in AREA]
    attributes = records(sources)
    proj = Transformer.from_crs(4258, 25829, always_xy=True)
    stats = [{"name": name, "ine": "0"+ine, "links": 0, "rows": 0, "classes": Counter(), "named_rows": 0,
              "metres": 0.0, "without_surface": 0, "names": set()} for ine, name, _ in AREA]
    lines = []
    visited = set()
    for entry in sources.pages("all-links", LINKS):
        link = entry.findtext(".//{*}localId")
        if link in visited:
            raise ValueError("Duplicate link, refresh WFS pages: " + link)
        visited.add(link)
        coords = entry.find(".//{*}posList")
        if not coords.getparent().attrib["srsName"].endswith("/4258"):
            raise ValueError("Unexpected coordinate system " + link)
        pos = [float(v) for v in coords.text.split()]
        # GML EPSG:4258 is latitude,longitude. The polygon API is GeoJSON lon,lat.
        line = LineString(zip(pos[1::2],pos[0::2]))
        attrs = attributes.get(link, {})
        name = attrs.get("name", "")
        width, group = profile(attrs)
        for k, area in enumerate(areas):
            if not area.intersects(line):
                continue
            stat = stats[k]
            stat["links"] += 1
            if "RoadSurfaceCategory" not in attrs:
                stat["without_surface"] += 1
            for part in segments(line if area.covers(line) else area.intersection(line)):
                points = []
                for x,y in part.coords:
                    e,n = proj.transform(x,y)
                    point = (round(e,2),round(n,2))
                    if not points or point != points[-1]:
                        points.append(point)
                if len(points)<2:
                    continue
                stat["rows"] += 1
                stat["metres"] += LineString(points).length
                stat["classes"][group] += 1
                if name:
                    stat["named_rows"] += 1
                    stat["names"].add(name)
                lines.append((k,link,[k,name,width,group,[v for p in points for v in p]]))
    for stat in stats:
        stat["metres"] = round(stat["metres"],2)
        stat["names"] = len(stat["names"])
        print(stat)
        if stat["rows"] < 600 or stat["names"] < 90:
            raise ValueError("Unexpected road coverage in " + stat["name"])
    lines.sort(key=lambda t:(t[0],t[1]))
    meta = {
        "attribution": ["Obra derivada de IGR-RT 2026 CC-BY 4.0 scne.es","Obra derivada de BDLJE CC-BY 4.0 ign.es"],
        "license": "https://www.ign.es/resources/licencia/Condiciones_licenciaUso_IGN.pdf",
        "catalog": "https://centrodedescargas.cnig.es/CentroDescargas/redes-transporte",
        "transport": WFS+"?service=WFS&request=GetCapabilities&version=2.0.0",
        "limits": "https://api-features.ign.es/collections/administrativeunit",
        "bounds_lon_lat": BBOX, "features_in_box": len(visited), "rows": len(lines), "municipalities": stats,
        "crs": "ETRS89 / UTM zone 29N (EPSG:25829), metres, east/north, rounded to 0.01 m",
        "contract": ["municipality index", "name or empty", "estimated total width m", "class", "flattened east/north"],
        "class_names": ["residential","arterial and slip road","pedestrian","tracks and unclassified"],
        "changes": [
            "All RoadLink axes including links without names, clipped to current administrative polygons, reprojected from EPSG:4258.",
            "Widths and rendering classes are estimates derived from reported lanes, role, form and surface. The source does not supply surveyed widths.",
            "Names follow Road and RoadName, except Montijo and Lácara Plaza de España qualifiers corrected by orthophoto location.",
            "Outside-prefix boundary slivers without a matching road record retain an empty name and conservative track width.",
        ],
        "sources": sources.sources,
    }
    (ROOT / "roads.json").write_text(json.dumps([v for _,_,v in lines], ensure_ascii=False, separators=(",",":")),encoding="utf-8")
    (ROOT / "roads-meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2),encoding="utf-8")

if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--refresh", action="store_true")
    main(cli.parse_args().refresh)
