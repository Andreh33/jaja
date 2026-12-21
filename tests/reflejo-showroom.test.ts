import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import {
  Box3, Group, type InstancedMesh, Matrix4, PerspectiveCamera, Ray, Scene, type ShaderMaterial, Texture,
  TextureLoader, Vector3, type WebGLRenderer,
} from 'three';
import sharp from 'sharp';
import { buildCity } from '../src/components/reflejo/city';
import { Ground, pieceAt, type Piece } from '../src/components/reflejo/ground';
import { showroom } from '../src/components/reflejo/showroom';
import sheet from '../src/components/reflejo/showroom/sheet.json';
import { projects } from '../src/lib/projects';

const ground = new Ground(buildCity().parts);
const panels = ground.pieces.filter(o=>o.part.showroom);

async function checkImage(asset:string, width:number, height:number) {
  const [file, version] = asset.split('?v=');
  const bytes = await readFile('public/district/reflejo/showroom/'+file);
  const info = await sharp(bytes).metadata();
  assert.equal(info.format, 'webp', file);
  assert.deepEqual([info.width,info.height], [width,height], file);
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,12),version, file);
}

function checkLayout(name:string, pages:number[][], width:number, height:number) {
  for (const [i,[x,y,w,h]] of pages.entries()) {
    assert.ok(x>=8 && y>=8 && x+Math.abs(w)<=width-8 && y+h<=height-8, name);
    assert.ok(Math.abs(w)>=250 && h>=200, name);
    for (const [px,py,pw,ph] of pages.slice(0,i)) {
      const apart = x >= px+Math.abs(pw)+16 || px >= x+Math.abs(w)+16 || y>=py+ph+16 || py>=y+h+16;
      assert.ok(apart, 'Overlapping prints in '+name);
    }
  }
}

test('the mobile, desktop and close-up artwork matches the installed exhibits', async () => {
  const expected = projects.map(p=>p.id).sort();
  assert.deepEqual(Object.keys(sheet.pages).sort(),expected);
  assert.deepEqual(Object.keys(sheet.details).sort(),expected);
  assert.deepEqual([...new Set(panels.map(o=>o.part.showroom!.project))].sort(),expected);
  await checkImage(sheet.small,sheet.width/2,sheet.height/2);
  await checkImage(sheet.large,sheet.width,sheet.height);
  checkLayout('atlas',Object.values(sheet.pages).flat(),sheet.width,sheet.height);
  for (const [id, pages] of Object.entries(sheet.pages)) {
    const details = sheet.details[id as keyof typeof sheet.details];
    await checkImage(details.file,sheet.fineWidth,sheet.fineHeight);
    checkLayout(id,details.tiles,sheet.fineWidth,sheet.fineHeight);
    const placed = panels.filter(o=>o.part.showroom!.project===id);
    assert.equal(placed.length,pages.length,id);
    assert.equal(details.tiles.length,pages.length,id);
    const bySlot = new Map(placed.map(o=>[o.part.showroom!.slot??0,o]));
    for (const [i,page] of pages.entries()) {
      const panel = bySlot.get(i)?.part;
      assert.ok(panel,id+' is missing print '+i);
      const side = panel.showroom!.side;
      const width = side==='left'||side==='right' ? panel.d : panel.w;
      assert.equal(page[2]<0,width<panel.h,id+' orientation');
      assert.equal(details.tiles[i][2]<0,width<panel.h,id+' close-up orientation');
    }
  }
});

const cube = new Box3(new Vector3(-.5,-.5,-.5), new Vector3(.5,.5,.5));
const point = new Vector3();
function blocked(ray:Ray, length:number, obstacle:Piece) {
  if (!ray.intersectsBox(obstacle.box)) return false;
  const local = ray.clone().applyMatrix4(obstacle.inverse);
  if (!local.intersectBox(cube,point)) return false;
  return ray.origin.distanceTo(point.applyMatrix4(obstacle.matrix)) < length;
}

test('each print can be read from standing height after furnishing the shops', () => {
  // Include trim, but skip a frame's own picture light. Check nine points
  // instead of only the centre so pillars cutting off text are detected.
  const scenery = ground.pieces.concat(ground.pieces.flatMap(o=>(o.part.extra??[]).map(p=>pieceAt(p,-o.id-1))));
  for (const panel of panels) {
    const {project,slot,side='front'} = panel.part.showroom!;
    const yaw = side==='front' ? 0 : side==='back' ? Math.PI : side==='left' ? -Math.PI/2 : Math.PI/2;
    const axis = new Vector3(0,1,0);
    const target = new Vector3().setFromMatrixPosition(panel.matrix);
    const outward = new Vector3(0,0,1).applyAxisAngle(axis,yaw).transformDirection(panel.matrix);
    const nearby = scenery.filter(o=>o.id!==panel.id && o.id!==-panel.id-1 &&
      (o.part.surface!=='glass'||o.part.opaque) && o.box.distanceToPoint(target)<6);
    const readable = [2.4,1.56,3.8].some(distance=>{
      const eye = target.clone().addScaledVector(outward,distance);
      eye.y = 1.64;
      for (const x of [-.44,0,.44]) for (const y of [-.44,0,.44]) {
        const sample = new Vector3(x,y,.51).applyAxisAngle(axis,yaw).applyMatrix4(panel.matrix);
        const length = eye.distanceTo(sample);
        const ray = new Ray(eye,sample.sub(eye).normalize());
        if (nearby.some(o=>blocked(ray,length,o))) return false;
      }
      return true;
    });
    assert.ok(readable, 'Display blocked in '+project+' at slot '+slot);
  }
});

test('only visible artwork sharpens, survives a connection error and follows the broken support', t => {
  const panel = { x:0, y:1.75, z:0, w:2.8, h:1.78, d:.146, color:'#fff', surface:'steel' as const };
  const ground = new Ground([
    {...panel, showroom:{project:'jdc-gallery'}},
    {...panel, z:1.2, surface:'brick'},
    {...panel, z:2, surface:'glass'},
  ]);
  const pending:Array<{url:string; resolve:()=>void; reject:()=>void}> = [];
  let now = 100;
  t.mock.method(performance,'now',()=>now);
  const load:TextureLoader['load'] = (url,ok,_progress,error) => {
    const texture = new Texture<HTMLImageElement>();
    pending.push({url, resolve:()=>ok?.(texture), reject:()=>error?.(new Error('offline'))});
    return texture;
  };
  t.mock.method(TextureLoader.prototype, 'load', load);
  const scene = new Scene();
  const art = showroom(scene,ground,false);
  const mesh = scene.children[0] as InstancedMesh;
  const material = mesh.material as ShaderMaterial;
  const valid = pending.shift()!;
  assert.ok(valid.url.endsWith(sheet.large));
  valid.reject();
  assert.ok(pending[0].url.endsWith(sheet.small));
  pending.shift()!.resolve();
  assert.ok(mesh.visible);

  const camera = new PerspectiveCamera(65,1,.05,160);
  camera.position.set(0,panel.y,4);
  camera.updateMatrixWorld();
  const group = new Group();
  function draw(reflection=false,dt=240){
    now += dt;
    const renderer = {getRenderTarget:()=>reflection ? {} : null} as WebGLRenderer;
    mesh.onBeforeRender(renderer,scene,camera,mesh.geometry,material,group);
  }
  draw(); draw();
  assert.equal(pending.length,0,'opaque partition');
  ground.set(1,true);
  draw(true); draw(true);
  assert.equal(pending.length,0,'mirrored camera');
  draw();
  assert.equal(pending.length,0,'brief glance');
  draw();
  const shot = pending.shift()!;
  assert.ok(shot.url.endsWith(sheet.details['jdc-gallery'].file));
  shot.reject();
  draw(false,8800);
  assert.equal(pending.length,0,'retry cooldown');
  draw(); draw();
  const retry = pending.shift()!;
  assert.equal(retry.url,shot.url);
  retry.resolve();
  draw();
  assert.equal(material.uniforms.focus.value,1);
  assert.ok(material.uniforms.closeBook.value);

  const print = ground.pieces[0];
  const before = new Matrix4(), actual = new Matrix4();
  mesh.getMatrixAt(0,before);
  ground.set(print.id,true);
  art.update(print);
  mesh.getMatrixAt(0,actual);
  assert.ok(actual.elements[13]<-400);
  draw(false,11000);
  assert.equal(material.uniforms.closeBook.value,null,'unused detail is released');
  ground.set(print.id,false);
  art.update(print);
  mesh.getMatrixAt(0,actual);
  assert.ok(actual.equals(before));
  draw(); draw();
  art.dispose();
  pending.shift()!.resolve();
  assert.equal(scene.children.length,0);
  assert.equal(material.uniforms.closeBook.value,null,'late response is discarded');
  assert.equal(material.uniforms.portfolio.value,null);
});
