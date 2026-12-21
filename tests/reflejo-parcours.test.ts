import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Frame } from '../src/components/reflejo/city/kit';
import { tower, stepAt } from '../src/components/reflejo/city/alto-cistern';
import { kilnCourse } from '../src/components/reflejo/city/alto-kilns';
import { parcours } from '../src/components/reflejo/city/parcours';
import { Ground, bodyAt, RUN_SPEED, WALK_SPEED } from '../src/components/reflejo/ground';

const sector = new Frame({parts:[],places:[]});
parcours(sector);
const {parts,places}=sector.city;

test('Los Altos y Cala del Faro tienen geometrías válidas y puntos de llegada practicables',()=>{
  const ground=new Ground(parts);
  for(const p of parts.concat(parts.flatMap(p=>p.extra??[]))){
    assert.ok([p.x,p.y,p.z,p.w,p.h,p.d,p.rx??0,p.ry??0,p.rz??0].every(Number.isFinite));
    assert.ok(Math.min(p.w,p.h,p.d)>0);
  }
  for(const id of ['parkour','cala']){
    const pl=places.find(p=>p.id===id)!;
    assert.ok(pl);
    const b=bodyAt();
    ground.recover(b,pl);
    assert.ok(ground.safe(b,true));
    assert.ok(Math.hypot(pl.x-b.x,pl.z-b.z)<.05,id);
  }
});

type Route = readonly [number,number,number,number,number,number];
function walk(ground: Ground, [x,z,y,tx,tz,level]: Route) {
  const b=bodyAt(x,z,y);
  const length=Math.hypot(tx-x,tz-z);
  for(let i=0;i<Math.floor(length*35+68);i++){
    const d=Math.hypot(tx-b.x,tz-b.z);
    if(d<.069)break;
    b.vx=WALK_SPEED*(tx-b.x)/d;
    b.vz=WALK_SPEED*(tz-b.z)/d;
    ground.advance(b,1/60);
  }
  assert.ok(Math.hypot(tx-b.x,tz-b.z)<.103,`(${x},${z}) hacia (${tx},${tz})`);
  assert.ok(Math.abs(level-b.y)<.167,`Altura ${b.y} en (${tx},${tz})`);
}

test('Ascenso y descenso por la escalera helicoidal a distintas velocidades y radios',()=>{
  const g=new Ground(parts);
  for(const offset of [-.61,0,.54])for(const direction of [1,-1]){
    for(const [tick,speed] of [[1/60,WALK_SPEED],[1/30,RUN_SPEED]]){
      const initial=stepAt(direction===1?-3:137,tower.radius+offset);
      const b=bodyAt(initial.x,initial.z,initial.y+.012);
      for(let i=direction===1?0:137;i>=0&&i<=139;i+=direction){
        const p=stepAt(i,tower.radius+offset);
        for(let n=0;n<75;n++){
          const d=Math.hypot(p.x-b.x,p.z-b.z);
          if(d<.106||d<speed*tick*.56)break;
          const v=Math.min(d/tick,speed);
          b.vx=v*(p.x-b.x)/d;
          b.vz=v*(p.z-b.z)/d;
          g.advance(b,tick);
        }
        assert.ok(Math.abs(b.y-p.y)<.497&&Math.hypot(b.x-p.x,b.z-p.z)<.37,`Peldaño ${i} a ${speed} m/s`);
      }
    }
  }
});

test('Doce saltos sobre los hornos y las cerchas desembocan en el mercado',()=>{
  const g=new Ground(parts);
  for(const tick of [1/30,1/60,1/120]){
    for(let i=0;i<kilnCourse.length-1;i++){
      const [x,z,y,w]=kilnCourse[i],[tx,tz,ty,tw]=kilnCourse[i+1];
      const b=bodyAt(x,z,y);
      let leap=false;
      for(let n=0;n<120;n++){
        const dx=tx-b.x,dz=tz-b.z,d=Math.hypot(dx,dz);
        if(!leap&&b.x>x+w*.5-.963){
          b.vy=6.9;
          b.grounded=false;
          leap=true;
        }
        const rate=Math.min(RUN_SPEED,d/tick);
        b.vx=rate*dx/Math.max(.00001,d);
        b.vz=rate*dz/Math.max(.00001,d);
        g.advance(b,tick);
        if(leap&&b.grounded&&b.x>x+w*.5)break;
      }
      assert.ok(Math.abs(b.y-ty)<.097&&b.x>tx-tw*.5-.26,`Salto ${i+1} a ${1/tick} fps`);
    }
  }
});

test('Galerías del acueducto, escaleras del café, pasarela y acceso del teatro',()=>{
  const g=new Ground(parts);
  const paths: Route[] = [
    [202,-80.64,10.5,202,-102,10.5],
    [202,-102,10.5,146,-102,10.415],
    [146,-102,10.415,202,-102,10.5],
    [202,-102,10.5,202,-80.64,10.5],
    [188,-76,0,197.36,-76,.1575],
    [202,-71.36,6.3,202,-68.93,6.3],
    [211.716,-19.47,0,211.716,-30.83,6.3],
    [192.284,-69.84,0,192.284,-58.72,6.3],
    [202,-27.1,0,202,-69.42,0],
    [202,-71.36,6.3,202,-60.17,6.3],
    [150.526,-102,10.415,150.526,-116,10.5],
    [150.526,-116,10.5,150.526,-102,10.415],
    [146.101,-130.701,0,154.84,-130.701,3.5],
    [154.84,-128.087,3.5,146.135,-128.087,7],
    [146.135,-130.701,7,154.84,-130.701,10.5],
    [154.84,-130.701,10.5,154.84,-121,10.5],
    [150.526,-109.51,0,150.526,-126.801,0],
    [169.612,-106.14,0,169.612,-105.39,0],
    [176,30,0,176,6.424,0],
    [176,6.424,0,176,30,0],
    [200.59,21,0,200.59,11.774,2.894],
    [169.424,9,0,169.424,2.23,1.073],
    [176,-6,0,176,-3.401,1.073],
  ];
  for(const route of paths)walk(g,route);
  for(const s of [-1,1]){
    const a=.161*s*4.5;
    walk(g,[176+Math.sin(a)*7,2.286+7*Math.cos(a),0,176+Math.sin(a)*17.89,2.286+17.89*Math.cos(a),.346*8]);
  }
});

test('Cuatro sectores de cada rosetón independientes y paso por el cristal de la galería',()=>{
  const g=new Ground(parts);
  for(const side of ['n','s']){
    const sectors=[...g.groups.entries()].filter(([name])=>name.startsWith('vidriera-rosa-'+side+'-'));
    assert.equal(sectors.length,4);
    for(const [,group] of sectors){
      assert.ok(group.length>0&&group.length<=5);
      const picked=group[0];
      const ids=g.cluster(new Vector3(picked.part.x,picked.part.y,picked.part.z),0,false,picked);
      assert.ok(group.every(piece=>ids.includes(piece.id)));
      for(const id of ids)g.set(id,true);
      assert.equal(sectors.filter(([,row])=>row.some(o=>o.dead)).length,1);
      for(const id of ids)g.set(id,false);
    }
  }
  const pane=g.groups.get('vidriera-galeria-norte')!;
  assert.ok(pane.length);
  for(const piece of pane)g.set(piece.id,true);
  walk(g,[202,-71.36,6.3,202,-50.5,6.3]);
  walk(g,[202,-51.85,6.3,211.71,-51.85,6.3]);
  walk(g,[202,-51.85,6.3,192.31,-51.85,6.3]);
});

test('Entrada y salida de la mar, escaleras por ambos lados del muelle y salto a la balsa',()=>{
  const g=new Ground(parts);
  const paths: Route[] = [
    [-112,143,0,-94.62,143,-1.68],
    [-87.04,143,-1.68,-110.52,143,0],
    [-98.14,132.14,0,-72,132.14,-1.68],
    [-72,132.14,-1.68,-98.14,132.14,0],
    [-99.9,149.632,0,-74.434,149.632,.553],
    [-74.23,149.632,.553,-99.7,149.632,0],
    [-78.017,141.372,-1.68,-78.017,147.387,.105],
    [-78.017,156.61,-1.68,-78.017,152.783,.105],
    [-71.147,149.818,-1.68,-72.294,149.818,-1.68],
    [-68,142.776,-1.68,-69.771,149.632,-.621],
    [-70.44,149.632,-.621,-66.741,149.632,-1.68],
  ];
  for(const route of paths)walk(g,route);
  for(const tick of [1/30,1/60,1/120]){
    const b=bodyAt(-75.262,149.632,.554);
    for(let i=0;i<40&&b.x< -73.711;i++){
      b.vx=RUN_SPEED;
      g.advance(b,tick);
    }
    assert.ok(b.x>= -73.711&&b.grounded&&Math.abs(b.y-.554)<.006);
    b.vy=6.9;
    b.grounded=false;
    for(let i=0;i<150;i++){
      b.vx=RUN_SPEED;
      g.advance(b,tick);
      if(b.grounded)break;
    }
    assert.ok(b.grounded&&!b.swimming&&Math.abs(b.y+.62)<.03);
  }
});
