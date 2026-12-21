"""Bake an original playfield, relief, collision outlines and public wayfinding.
Run after buildings.py and roads.py. Input stays in the ignored .local/vega.
Coordinates in the delivered scene are centimetres from the Latech game origin.
"""
from pathlib import Path
import math, json, hashlib, sys, re
from zipfile import ZipFile
from lxml import etree as xml
from io import BytesIO
from collections import defaultdict
import shapely as sh
import numpy as np
from mapbox_earcut import triangulate_float64

BASE=Path(__file__).resolve().parents[2]
WORK=BASE/'.local/vega'
OUT=BASE/'public/district/reflejo/vega'
AUTHORED=Path(__file__).resolve().parent
OUT.mkdir(exist_ok=True,parents=True)
EAST=703200
NORTH=4308633
TILE=80

def load(name):
    path=AUTHORED/(name+'.json')
    if not path.exists() or ('--record' in sys.argv and (WORK/(name+'.json')).exists()):
        path=WORK/(name+'.json')
    return json.loads(path.read_text('utf8'))

def dump(data):
    return json.dumps(data,separators=(',',':'),ensure_ascii=False)

def local(x,y):
    return [round(x-EAST,2),round(NORTH-y,2)]

def plan(values):
    pts=np.array(values,dtype=float).reshape(-1,2)
    pts[:,0]-=EAST
    pts[:,1]=NORTH-pts[:,1]
    return np.round(pts,2)

def tile(x,z):
    return int(x//TILE)*1000+int(z//TILE)+500

def gazetteer():
    """Only keep road type and spelling, never deliver a private address."""
    tables=[]
    for i,slug in enumerate(['06088-MONTIJO','06103-PUEBLA%20DE%20LA%20CALZADA']):
        filename=WORK/['roads/montijoAD.zip','puebla/ad.zip'][i]
        filename.parent.mkdir(parents=True,exist_ok=True)
        refresh=not filename.exists() or '--refresh' in sys.argv
        if refresh:
            import requests
            url=f'https://www.catastro.hacienda.gob.es/INSPIRE/Addresses/06/{slug}/A.ES.SDGC.AD.{slug[:5]}.zip'
            result=requests.get(url,timeout=60)
            result.raise_for_status()
        with ZipFile(BytesIO(result.content) if refresh else filename) as archive:
            raw=archive.read(next(n for n in archive.namelist() if n.lower().endswith('.gml')))
            tree=xml.fromstring(raw,xml.XMLParser(resolve_entities=False,no_network=True))
        mapping={}
        for node in tree.iter('{*}text'):
            key=re.fullmatch(r'([A-Z]{2}) (.+)',(node.text or '').strip())
            if not key:
                continue
            code,n=key.groups()
            n=re.sub(r'(\(.+?\)) \1',r'\1',n)
            mapping[n]=(code,n)
            mapping.setdefault(re.sub(r' (DE LA|DE LAS|DEL|DE|LA)$','',n),(code,n))
        if len(mapping)<[300,120][i]:
            raise ValueError(f'Check incomplete names in {slug}')
        if refresh:
            tmp=filename.with_suffix('.partial')
            tmp.write_bytes(result.content)
            tmp.replace(filename)
        tables.append(mapping)
    return tables

TYPES=gazetteer()
def street_title(value,town,x,z):
    value=value.replace('BARBA|O','BARBAÑO').replace('CIRCUNVALACION (BARBAÑO) (B','CIRCUNVALACION (BARBAÑO)').replace('EUROPA (DE)','EUROPA DE')
    # Resolve homonyms by settlement instead of relying on GML record order.
    value=re.sub(r' \((LA|EL|DEL|DE)\)$',r' \1',value)
    if value=='DE LA T':
        value='T DE LA'
    if town==0 and value.startswith('SAN ANTONIO'):
        if x>8000 and z<-3000:
            return 'Calle San Antonio (Lácara)'
        return 'Plaza San Antonio' if x<3536 else 'Calle San Antonio'
    if town==0 and x>8000 and z<-3000:
        if value=='SANTO TOMAS':
            return 'Calle Santo Tomás (Lácara)'
        if value+' (LACARA)' in TYPES[town]:
            value+=' (LACARA)'
    if town==0 and x>5200 and z>2450:
        if value+' (BARBAÑO)' in TYPES[town]:
            value+=' (BARBAÑO)'
        elif value in ('PUEBLA','ERA'):
            value+=' LA (BARBAÑO)'
    code,value=TYPES[town].get(value,('',value))
    label={'PZ':'Plaza ','AV':'Avenida ','RD':'Ronda ','CM':'Camino ','PS':'Paseo ','TR':'Travesía ','CR':'Carretera ','CL':'Calle '}.get(code,'')
    value=re.sub(r'^(.+?) (DE LA|DE LAS|DEL|DE|LA)$',r'\2 \1',value)
    if code=='PZ' and value.startswith('ESPAÑA'):
        value='DE '+value
    if town==0 and value=='BOOTELLOS':
        value='BOOTELLO'
        label='Plaza '
    value=re.sub(r'^(.+?) (EL|LA)( \(BARBAÑO\))?$',r'\2 \1\3',value)
    value=re.sub(r'^(N[".]? *|NUM )(\d+)$',r'NÚMERO \2',value)
    if label and value.startswith(('PLAZA ','RONDA ','CALLE ','CARRETERA ','AVENIDA ')):
        label=''
    value=label.upper()+value
    name=value.title() if value==value.upper() else value
    name=re.sub(r'\b(De|Las|Los|Del|Y|La|El|En)\b',lambda m:m[0].lower() if m.start() else m[0],name)
    for old,new in {'Constitucion':'Constitución','Lacara':'Lácara','Merida':'Mérida','Juan Pablo Ii':'Juan Pablo II','Xiii':'XIII','Maria':'María','Calderon':'Calderón','San Jose':'San José','Marques':'Marqués','Colon':'Colón','Leon':'León','Perez':'Pérez','Velazquez':'Velázquez','Alvarez':'Álvarez','Estacion':'Estación','Gonzalez':'González','Caceres':'Cáceres','Cortes':'Cortés','Hernan':'Hernán','Nuñez':'Núñez','Sanchez':'Sánchez','Hernandez':'Hernández','Jesus':'Jesús','Ramon':'Ramón','Garcia':'García','Jucar':'Júcar','Lopez':'López','Rodriguez':'Rodríguez','Mendez':'Méndez','Rio':'Río','Gomez':'Gómez','Joaquin':'Joaquín','Martin':'Martín','Capitan':'Capitán','Agustin':'Agustín','Miguel Angel':'Miguel Ángel','Aragon':'Aragón','Julian':'Julián','Guzman':'Guzmán','Concepcion':'Concepción','Jose':'José','Autonomia':'Autonomía','Lobon':'Lobón','Zurbaran':'Zurbarán','Tentudia':'Tentudía','Catolicos':'Católicos','Salmeron':'Salmerón','Jimenez':'Jiménez','Ribera':'Ribera','Fernandez':'Fernández','Galan':'Galán','Alarcon':'Alarcón','Travesia':'Travesía','Aljucen':'Aljucén','Confederacion':'Confederación','Zujar':'Zújar','Peru':'Perú','Panama':'Panamá','Cordoba':'Córdoba','America':'América','Macias':'Macías','Cristobal':'Cristóbal','Canovas':'Cánovas','Martinez':'Martínez','Bailen':'Bailén','Martires':'Mártires','Albeniz':'Albéniz','Galdos':'Galdós','Sebastian':'Sebastián','Ibañez':'Ibáñez','Marin':'Marín','Jaen':'Jaén','Chacon':'Chacón','Rosalia':'Rosalía','Albaicin':'Albaicín','Lazaro':'Lázaro','Corazon':'Corazón','Numero':'Número','Legion':'Legión','Azorin':'Azorín','Becquer':'Bécquer','Cordon':'Cordón','Marmol':'Mármol','Andres':'Andrés','Enriquez':'Enríquez','Circunvalacion':'Circunvalación'}.items():
        name=re.sub(r'\b'+old+r'\b',new,name)
    return name

def bake():
    files=['montijo-anchors','puebla-anchors','places','secondary','iglesia-anchors']
    anchors=[load(k) for k in [*files[:2], 'iglesia-anchors']]
    places=load('places')
    if '--record' in sys.argv:
        for k in files:
            (AUTHORED/(k+'.json')).write_text(json.dumps(load(k),ensure_ascii=False,indent=2)+'\n','utf8',newline='\n')
    plazas=[dict(at=local(*a['center']),arrival=[*local(*a['arrival'][:2]),a['arrival'][2]],
                 solids=[[*local(x,n),r,h] for x,n,r,h in a.get('solids',[])]) for a in anchors]
    others=load('secondary')
    clear=[(*local(x,n),r) for a in anchors+others for x,n,r in a['clear']]
    for a in others:
        dest=plazas[a['town']]
        dest['solids'].extend([*local(x,n),r,h] for x,n,r,h in a.get('solids',[]))
        dest.setdefault('walls',[]).extend([*local(x,n),w,d,h,yaw] for x,n,w,d,h,yaw in a.get('walls',[]))
    rows=load('buildings')
    polygons=[]
    for t,f,u,p in rows:
        rings=[plan(r) for r in p]
        polygons.append(sh.Polygon(rings[0],rings[1:]))
    solids=sh.STRtree(polygons)
    skip=set()
    elevations={}
    arcade=set()
    for a,plaza in zip(anchors,plazas):
        plaza['walls']=plaza.get('walls',[])+[[*local(x,n),w,d,h,yaw] for x,n,w,d,h,yaw in a.get('walls',[])]
        for x,n in a.get('open',[]):
            arcade.add(int(solids.nearest(sh.Point(*local(x,n)))))
    for a in anchors:
        for rank,(x,n) in enumerate(a['replace']):
            pt=sh.Point(*local(x,n))
            j=solids.nearest(pt)
            if pt.distance(polygons[j])>.25:
                raise ValueError(f'Update landmark at {pt}')
            skip.add(int(j))
            if 'heights' in a:
                elevations[int(j)]=round(a['heights'][rank]*100)
    if not arcade.issubset(skip):
        raise ValueError('Recheck changed arcades before release')
    print(len(skip),'custom volumes',flush=True)
    names=[]
    paths=[]
    targets=defaultdict(list)
    streets=[]
    for t,n,w,c,p in load('roads'):
        label=street_title(n,t,(p[0]+p[-2])*.5-EAST,NORTH-(p[1]+p[-1])*.5)
        if label and label not in names:
            names.append(label)
        l=sh.LineString(plan(p))
        i=names.index(label) if label else -1
        if label:
            targets[t,i].append(l)
        paths.append(l)
        streets.append([t,i,round(w*100),c])
    # Join the fictional eastern harbour to the western end of the actual road.
    end=sh.Point(982.37,86.83)
    if min(l.distance(end) for l in paths)>.5:
        raise ValueError('Recheck connection to the approach road before publishing')
    paths.append(sh.LineString([(212,87),(350,87),(610,87),(830,87),(982.37,86.83)]))
    streets.append([2,-1,860,1])
    axes=sh.STRtree(paths)
    blocks=defaultdict(lambda:[[],[]])
    stops=[]
    citymap=[]
    for (t,n),lines in targets.items():
        name=names[n]
        length=sum(p.length for p in lines)
        # Prefer an accessible middle section to a remote tip or a junction.
        mid=sh.MultiLineString(lines).centroid
        pts=[]
        for j,l in enumerate(lines):
            for f in [.5,.3,.7,.12,.87]:
                p=l.interpolate(f,normalized=True)
                gap=polygons[solids.nearest(p)].distance(p)
                pts.append((gap<1.46,-min(48,l.length)+p.distance(mid)-min(3,gap)+abs(f-.5)*8,j,f,p))
        _,_,j,f,point=min(pts)
        a=lines[j].interpolate(f-.08,normalized=True)
        custom=next((it for it in others if it['name']==name and it['town']==t),None)
        if custom:
            x,north,yaw=custom['arrival']
            stops.append([t,n,*local(x,north),yaw,round(length)])
        else:
            stops.append([t,n,round(point.x,2),round(point.y,2),round(math.atan2(a.x-point.x,a.y-point.y),4),round(length)])
    for idx,l in enumerate(paths):
        t,n,w,c=streets[idx]
        citymap.append([t,n,c,np.rint(sh.get_coordinates(l)*10).astype(int).ravel().tolist()])
        coords=sh.get_coordinates(l.segmentize(42))
        mids=(coords[:-1]+coords[1:])*.5
        points=sh.points(mids)
        d=sh.distance(points,solids.geometries[solids.nearest(points)])
        for k,((x,z),(u,v)) in enumerate(zip(coords,coords[1:])):
            mx,mz=mids[k]
            if math.hypot(u-x,v-z)<.005:
                continue
            width=min(w,max(235,round(200*(d[k]-.79)))) if c!=3 else w
            quiet=any((mx-cx)**2+(mz-cz)**2<radius**2 for cx,cz,radius in clear)
            blocks[tile(mx,mz)][1].append([round(x*100),round(z*100),round(u*100),round(v*100),width,c,n,t,int(quiet)])
    print(len(stops),'street targets',flush=True)
    # Pick frontages by facing direction, testing sightlines to reject party
    # walls and courtyard facades. Generate collision shells and pitched ridges
    # once, away from the render thread.
    address_edges=[]
    for i,polygon in enumerate(polygons):
        t,f,u,_=rows[i]
        p=sh.orient_polygons(polygon.simplify(.092))
        if p.area<.0005:
            continue
        cx,cz=p.centroid.coords[0]
        rings=[np.array(r.coords)[:-1] for r in [p.exterior,*p.interiors]]
        points=np.concatenate(rings)
        ends=np.cumsum([len(r) for r in rings],dtype=np.uint32)
        indices=triangulate_float64(points,ends).tolist()
        if not indices:
            continue
        kind={'ind':1,'agr':1,'pub':2,'off':2,'shop':3}.get(u,0)
        if i in skip: kind=5 if i in arcade else 4
        height=round(100*(3.13*f+.44+(.46 if kind in (2,3) else 0)+((i*37)%29)*.01))
        height=elevations.get(i,height)
        if kind==1:
            height=max(height,493+(i*59)%203)
        # A low ridge oriented along the longest side. Earcut preserves inner
        # courtyards, unlike a fan to the centre of a concave building.
        g=[height,kind,t,f,i,ends.tolist(),np.rint(points*100).astype(int).ravel().tolist(),indices,[]]
        blocks[tile(cx,cz)][0].append(g)
        if kind>=4:
            continue
        outer=rings[0]
        for j,(a,b) in enumerate(zip(outer,np.roll(outer,-1,axis=0))):
            dx,dz=b-a
            w=math.hypot(dx,dz)
            if w<2.32:
                continue
            x,z=.5*(a+b)
            address_edges.append((g,j,x,z,dz/w,-dx/w,w))
    # Secondary wings do not have a public entrance of their own. Keep
    # their surveyed segment centres, never use archive row order as identity.
    wings=[(3355.085,-866.32,5.4,-4),(3377.455,-756.925,40,-5),
           (3360.66,-766.74,39.9,-5),(3118.595,803.055,52.5,-3),
           (2542.73,910.88,8.9,-2)]
    fronts=[]
    for start in range(0,len(address_edges),5000):
        batch=address_edges[start:start+5000]
        centres=sh.points([[e[2]+e[4]*.35,e[3]+e[5]*.35] for e in batch])
        ids=axes.nearest(centres)
        lines=sh.shortest_line(centres,axes.geometries[ids])
        end=sh.get_point(lines,1)
        for k,obj in enumerate(batch):
            g,j,x,z,nx,nz,w=obj
            px,pz=end[k].coords[0]
            dist=math.hypot(px-x,pz-z)
            if dist>22 or (px-x)*nx+(pz-z)*nz<dist*.66:
                continue
            if len(solids.query(lines[k],predicate='intersects')):
                continue
            tag=next((key for fx,fz,span,key in wings if abs(fx-x)<.6 and abs(fz-z)<.6 and abs(span-w)<1.2),-1)
            g[8].append([j,tag])
            fronts.append((g,g[8][-1],x,z,nx,nz,w))
    print(len(fronts),'street-facing lengths',flush=True)
    if sorted(side[1] for _,side,*_ in fronts if side[1]<-1)!=sorted(e[-1] for e in wings):
        raise ValueError('Resurvey secondary wings before release')
    matched=[]
    for place in places:
        x,z=local(place['x'],place['n'])
        # Use the nearest visible eligible front, never a hidden courtyard.
        def score(edge):
            g,side,mx,mz,nx,nz,w=edge
            if side[1]!=-1 or g[2]!=place['town'] or w<3.2:
                return math.inf
            return math.hypot(mx-x,mz-z)
        face=min(fronts,key=score)
        gap=score(face)
        g,side,mx,mz,nx,nz,w=face
        print(place['name'],round(gap,2),g[4],side[0],round(w,2))
        if gap>15:
            raise ValueError(f"Missing frontage for {place['name']}")
        # Recheck authored fronts after an update, even if a different
        # nearby building happens to be eligible for a procedural storefront.
        control=[(3379.105,-779.085,19.48),(3110.53,826.915,20.3),(2979.555,1335.995,5.31)]
        expected=next((e for e in control if math.hypot(x-e[0],z-e[1])<14),None)
        if expected and (math.hypot(mx-expected[0],mz-expected[1])>1 or abs(w-expected[2])>1):
            raise ValueError(f"Remodel {place['name']} before publishing")
        if not expected and gap>1.5:
            raise ValueError(f"Recheck frontage {place['name']} before publishing")
        hermitage=place['name'].startswith('Ermita de')
        if hermitage:
            g[8]=[side]
            g[0]=860
        if place['name']=='Teatro Nuevo Calderón':
            g[0]=1030
        side[1]=len(matched)
        reach=min(14 if place['type']=='cultural' else 9,max(5.5,w*.78))
        if hermitage: reach=13
        for _ in range(10):
            pt=sh.Point(mx+nx*reach,mz+nz*reach)
            if pt.distance(polygons[solids.nearest(pt)])>1.05 and not len(solids.query(sh.LineString([(mx+nx*.2,mz+nz*.2),pt]),predicate='intersects')):
                break
            reach*=.85
        else:
            raise ValueError(f"{place['name']}: no clear view of entrance")
        matched.append([place['name'],place['town'],round(pt.x,2),round(pt.y,2),round(math.atan2(nx,nz),4),place['type']])
    # Catch a future archive reshuffle before applying a hand-modelled detail
    # to the wrong premises or losing an entrance.
    if len(matched)!=len(places) or len(skip)!=sum(len(a['replace']) for a in anchors):
        raise ValueError('Recheck changed shop footprints before release')
    matched.append(['San Pedro Apóstol',0,*plazas[2]['arrival'],'cultural'])
    # Authored views facing the actual main elevation, measured relative to
    # the fountain / bandstand. Keep these out of the street address layer.
    views=[
        ('Ayuntamiento de Montijo',0,-15.65,-0.6,-29.1,8.2,'civic'),
        ('Casa del Navegante',0,18.86,14.33,32.9,9.6,'cultural'),
        ('Nuevo Plaza',0,-32.2,0.64,-36.18,-6.65,'bar'),
        ('Ayuntamiento de Puebla de la Calzada',1,-11.27,16.76,-27.8,18.3,'civic'),
        ('Casa de la Cultura',1,-14.5,13.4,-16.52,27.87,'cultural'),
        ('Nuestra Señora de la Encarnación',1,22.3,14.62,47.55,10.22,'church'),
        ('Café Bar El Casino',1,20.56,-8.6,30.7,-10.6,'bar'),
        ('Hogar Adela Cupido',1,5.61,18.27,3.4,29.16,'cultural'),
        ('Colegio Nuestra Señora del Carmen',1,5.72,-5.51,14.6,-23.7,'civic'),
        ('Banca Pueyo',1,23.4,3.9,32.87,2.1,'shop'),
        ('El Dedal de Lusy',1,42.28,13.88,44.16,22.9,'shop'),
    ]
    for name,t,x,z,mx,mz,group in views:
        ox,oz=plazas[t]['at']
        matched.append([name,t,round(ox+x,2),round(oz+z,2),round(math.atan2(x-mx,z-mz),5),group])
    # A branch is bound to the surveyed centre and span of an outward
    # edge, never to an internal dataset ID. Offsets split shared fronts.
    for site in load('partners'):
        name,t,project=site['name'],site['town'],site['project']
        cx,cz,width=site['edge']
        matches=[e for e in fronts if e[0][2]==t and e[1][1]==-1 and
                 math.hypot(e[2]-cx,e[3]-cz)<.48 and abs(e[6]-width)<.6]
        if len(matches)!=1:
            raise ValueError(f"{name}: resurvey public entrance")
        g,side,mx,mz,nx,nz,w=matches[0]
        if 'wing' in site:
            u,v,length=site['wing']
            wing=[e for e in fronts if g is e[0] and e[1][1]==-1 and math.hypot(u-e[2],v-e[3])<.6 and abs(length-e[6])<.6]
            if len(wing)!=1:
                raise ValueError(f"{name}: resurvey corner")
            wing[0][1][1]=len(matched)
        offset=site.get('offset',0)
        span=site.get('span',w)
        if abs(offset)+span*.5>w*.5+.03:
            raise ValueError(f"{name}: storefront exceeds party wall")
        mx+=nz*offset
        mz-=nx*offset
        side[1]=len(matched)
        reach=min(15,max(5.5,span*.81))
        aim=site.get('aim',0)
        for _ in range(14):
            pt=sh.Point(mx+nx*reach+nz*aim,mz+nz*reach-nx*aim)
            line=sh.LineString([(mx+nx*.2+nz*aim,mz+nz*.2-nx*aim),pt])
            if pt.distance(polygons[solids.nearest(pt)])>1.0 and not len(solids.query(line,predicate='intersects')):
                break
            reach*=.88
        else:
            raise ValueError(f"{name}: no clear view of entrance")
        print(name,site['address'],round(mx,2),round(mz,2),round(reach,2))
        matched.append([name,t,round(pt.x,2),round(pt.y,2),round(math.atan2(nx,nz),5),'partner',
                        dict(project=project,address=site['address'],approx=site.get('approx',False),
                             offset=offset,span=round(span,3),x=round(mx,3),z=round(mz,3))])
    extras=[(it['name'],it['town']) for it in others]
    assert all(any(name==names[i] and t==town for t,i,*_ in stops) for name,town in extras)
    out=dict(squares=extras,tiles=blocks,plazas=plazas,places=matched,names=names,streets=stops,network=citymap)
    data=dump(out).encode('utf-8')
    version=hashlib.sha256(data).hexdigest()[:14]
    print('playfield',len(blocks),'blocks',len(data),'bytes',version)
    (OUT/'valle.json').write_bytes(data)
    (BASE/'src/components/reflejo/vega/edition.ts').write_text("// Generated by scripts/reflejo-vegabaja/compile.py\nexport const edition = '"+version+"';\n",'utf8',newline='\n')

if __name__=='__main__':
    bake()
