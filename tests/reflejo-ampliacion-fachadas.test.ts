import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { portals, thresholdOffset } from '../src/components/reflejo/vega/access';
import { closures, paintClosure } from '../src/components/reflejo/vega/cierres';
import { survey, type Valley } from '../src/components/reflejo/vega/data';
import { facades, type Front } from '../src/components/reflejo/vega/facades';
import { failure, partition } from '../src/components/reflejo/vega/fracture';
import { Batch, frontage, wallPaint } from '../src/components/reflejo/vega/geometry';
import { sheer } from '../src/components/reflejo/vega/hogar-acabados';
import { storeys } from '../src/components/reflejo/vega/hogar-planta';
import { groundBays, windowGrid } from '../src/components/reflejo/vega/hogar-vanos';
import { curtains } from '../src/components/reflejo/vega/hogar-ventanas';
import { originalLane } from '../src/components/reflejo/vega/peatonales';
import { carriageAt, returnGate } from '../src/components/reflejo/vega/portones';
import { alignStreets } from '../src/components/reflejo/vega/replanteo';
import { retained, streetCoat, type Rect } from '../src/components/reflejo/vega/revestimiento';
import { supplement } from '../src/components/reflejo/vega/supplement';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
survey(data, JSON.parse(readFileSync('public/district/reflejo/vega/alturas-v1.json','utf8')));
supplement(data);
alignStreets(data);
portals(data);
const rows = Object.values(data.tiles).flatMap(([build]) => build);
const all = frontage(rows, data);
const front = (id: number, face: number) => all.find(f => f.shellId === id && f.edgeId === face)!;

function details(f: Front, mobile: boolean, cuts: Rect[] = []) {
  const local = new T.Matrix4().makeRotationY(f.yaw).setPosition(f.x,0,f.z).invert();
  const group = facades([f], mobile, undefined, undefined, undefined, cuts.length
    ? (_,x,y,w,h,_roof,split) => retained(cuts,x,y,w,h,split) : undefined);
  const items: { x:number; y:number; w:number; h:number; code:number; colour:number; offset:number; original:number }[] = [];
  group.traverse(mesh => {
    if (!(mesh instanceof T.InstancedMesh)) return;
    const finish = mesh.geometry.getAttribute('finish');
    const uv = mesh.geometry.getAttribute('intactPanel');
    const matrix = new T.Matrix4(), point = new T.Vector3(), span = new T.Vector3(), paint = new T.Color();
    for (let i=0; i<mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      matrix.premultiply(local);
      point.setFromMatrixPosition(matrix);
      span.setFromMatrixScale(matrix);
      mesh.getColorAt(i,paint);
      items.push({
        x:point.x, y:point.y, w:span.x, h:span.y, code:finish.getX(i), colour:paint.getHex(),
        offset:uv?.getX(i) ?? 0, original:uv?.getZ(i) ?? 0,
      });
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
  return items;
}

test('Los portones ocupan un único vano y dejan libre el acceso real', () => {
  const ids = new Set<number>();
  let doors = 0, secondary = 0;
  for (const f of all) {
    if (f.kind !== 0 || f.place || f.project) continue;
    const door = f.threshold, centre = thresholdOffset(f.shellId);
    const check = (x: number, colour: number) => {
      for (const mobile of [false,true]) {
        const parts = details(f,mobile);
        const gate = parts.find(p => [8,33,34,50].includes(p.code) && p.colour===colour
          && Math.abs(p.x-x)<.001 && p.h>1.8);
        assert.ok(gate, String(f.shellId));
        assert.ok(Math.abs(gate.x)+gate.w*.5 < f.w*.5);
        if (door) assert.ok(Math.abs(gate.x-centre)-gate.w*.5>door+.2);
        assert.ok(!parts.some(p => p.code===6 && p.y<2.2 && Math.abs(p.x-x)<.001));
      }
      ids.add(f.shellId!);
      doors++;
    };
    if (door) {
      const grid = windowGrid(f);
      groundBays(grid.inner,door,centre,grid.bay,false,(x,pitch,bay) => {
        const panel = carriageAt(f.shellId,f.edgeId,bay,pitch);
        if (panel) check(x,panel.colour);
      });
    } else {
      const panel = returnGate(f.shellId,f.edgeId);
      if (panel) { check(0,panel.colour); secondary++; }
    }
  }
  assert.equal(secondary,3);
  assert.equal(ids.size,34);
  assert.equal(doors,36);
  assert.equal(carriageAt(8563,6,1,1.43),undefined);
  assert.equal(carriageAt(8563,5,1,2.95),undefined);
});

test('Las cortinas se conservan en las ventanas contiguas y nunca detrás de la chapa', () => {
  let visible = 0;
  for (const [id,face] of [[8563,6],[18198,4],[17469,5],[16160,0],[18426,0],[18281,1],[16295,3]]) {
    const f = front(id,face), row = rows.find(r => r[4]===id)!;
    const plan = partition(row,100), rooms = storeys(plan);
    const grid = windowGrid(f), glass: number[] = [];
    groundBays(grid.inner,f.threshold!,thresholdOffset(id),grid.bay,false,(x,pitch,bay) => {
      if (!carriageAt(id,face,bay,pitch)) glass.push(x);
    });
    for (const mobile of [false,true]) {
      const b = new Batch();
      curtains(b,plan,rooms,0,[],failure(plan,new Set()),mobile);
      for (let i=0;i<b.uv.length;i+=3) if (b.uv[i+2]===sheer) {
        const x=(b.pts[i]-f.x)*Math.cos(f.yaw)-(b.pts[i+2]-f.z)*Math.sin(f.yaw)-b.uv[i];
        assert.ok(glass.some(u => Math.abs(x-u)<.001),String(id));
        visible++;
      }
    }
  }
  assert.ok(visible>0);
});

test('El corte mantiene el origen de los pliegues en espiga y las dovelas del arco', () => {
  for (const [id,face,code] of [[16160,0,50],[18198,4,49],[8563,6,49],[18199,0,49]]) {
    const f = front(id,face);
    for (const mobile of [true,false]) {
      const original = details(f,mobile).find(p => p.code===code && p.w>1.2)!;
      assert.ok(original);
      const {x,y,h,w} = original;
      const cut = {left:x-.177,right:x+.211,bottom:y-h*.5-.02,top:y+h*.5+.02};
      const remnant = details(f,mobile,[cut]).filter(p => p.code===code && p.original>0 && Math.abs(p.y-y)<.001);
      assert.equal(remnant.length,2,String(id));
      for (const piece of remnant) {
        assert.ok(Math.abs(piece.original-w)<.001);
        assert.ok(Math.abs(piece.x-piece.w*.5-piece.offset-(x-w*.5))<.001);
        assert.ok(piece.x+piece.w*.5<=cut.left+.001 || piece.x-piece.w*.5>=cut.right-.001);
      }
    }
  }
});

test('Los frentes de muestra conservan pintura a distancia y las rejas principales en móvil', () => {
  for (const [id,face,colour] of [[6819,1,0xba5139],[6817,3,0x718356],[16943,7,0x65804c],[18199,0,0xb19a75]]) {
    const row = rows.find(r => r[4]===id)!;
    const coat = streetCoat(row[2],id,row[3]);
    assert.deepEqual(wallPaint(row),{col:coat.col,brick:!!coat.brick});
    assert.equal(coat.base,colour);
    const count = (mobile:boolean) => details(front(id,face),mobile).filter(p => p.code===47 && p.y<2.4).length;
    assert.ok(count(true)>0);
    assert.equal(count(true),count(false));
  }
  assert.equal(details(front(10113,1),true).filter(p => p.code===49).length,4);
  assert.equal(details(front(18199,0),true).filter(p => p.code===47 && p.y<2.4).length,4);
});

test('Los dos lados de cada esquina comparten material y los muretes singulares conservan su acabado', () => {
  const panels = Object.values(data.tiles).flatMap(([,lanes]) => lanes.flatMap(l => closures(originalLane(l))));
  const kinds = (r: typeof panels[number]) => {
    const batch = new Batch(), materials = new Set<number>();
    paintClosure(batch,r);
    for(let i=2;i<batch.uv.length;i+=3) materials.add(batch.uv[i]);
    return materials;
  };
  let pairs = 0;
  for (let i=0; i<panels.length; i++) {
    const p = panels[i];
    if (!p.joinedEnd || p.kind==='rail') continue;
    const next = panels[i+1];
    assert.ok(next.joinedStart);
    assert.deepEqual(kinds(p),kinds(next));
    pairs++;
  }
  assert.ok(pairs>500);
  const at = (u:number,v:number) => panels.find(p => Math.round(p.x*100)===u && Math.round(p.z*100)===v)!;
  assert.ok(kinds(at(345837,-10370)).has(31.375));
  for (const [u,v] of [[242356,116316],[242360,115815]]) assert.ok(kinds(at(u,v)).has(2));
});
