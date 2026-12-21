"""IGN IGR-RT. Clip access roads and tracks to both 15 km circles outside the two municipalities."""
from pathlib import Path
import json, requests, time
from shapely.geometry import shape, LineString, Point, box
from shapely.ops import transform
from lxml import etree as ET
from pyproj import Transformer
from roads import Sources, AREA, BASE, segments

project=Transformer.from_crs(4258,25829,always_xy=True).transform
toLL=Transformer.from_crs(25829,4258,always_xy=True).transform
def local(x,y):
    a,b=project(x,y)
    return a-703200,4308633-b
v=json.loads(Path('public/district/reflejo/vega/valle.json').read_text('utf8'))
a,b=[Point(x['at']) for x in v['plazas'][:2]]
area=a.buffer(15000,quad_segs=200).union(b.buffer(15000,quad_segs=200))
sources=Sources(False)
for args in AREA:area=area.difference(transform(local,sources.extent(*args)))
area=area.difference(box(-420,-460,350,460))
w,n,e,s=area.bounds
bbox=[toLL(x+703200,4308633-z) for x in [w,e] for z in [s,n]]
bounds=[min(p[1] for p in bbox),min(p[0] for p in bbox),max(p[1] for p in bbox),max(p[0] for p in bbox)]
bbox=','.join(str(round(x,6)) for x in bounds)+',urn:ogc:def:crs:EPSG::4258'
def pages():
    url=BASE+'RoadLink&count=1800&bbox='+bbox
    for attempt in range(4):
        try:
            yield from sources.pages('both15',url)
            return
        except (requests.RequestException,ET.XMLSyntaxError):
            if attempt==3:raise
            time.sleep(2)
seen=set()
lines=[]
for f in pages():
    ident=f.findtext('.//{*}localId')
    if ident in seen:continue
    seen.add(ident)
    coords=f.find('.//{*}posList')
    pos=list(map(float,coords.text.split()))
    geom=LineString([local(x,y) for x,y in zip(pos[1::2],pos[0::2])])
    if not geom.intersects(area):continue
    for line in segments(geom.intersection(area)):
        if line.length<1:continue
        points=[round(k*10) for xy in line.simplify(.38).coords for k in xy]
        lines.append(points)
print('Lines',len(lines),'links',len(seen))
Path('public/district/reflejo/vega/vias-v1.json').write_text(json.dumps(lines,separators=(',',':')),'utf8')
