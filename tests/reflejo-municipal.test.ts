import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {foundations} from '../src/components/reflejo/vega/solid';
import {outerLanes,type Valley} from '../src/components/reflejo/vega/data';
import {plots,distance} from '../src/components/reflejo/farm/land';
import {municipal,caravan,recreationArea} from '../src/components/reflejo/farm/municipal';
import {municipalVisit,publicSpot} from '../src/components/reflejo/farm/public-baths';

test('Parcela libre, acceso público, 24 m a nado, caravana sin puerta y descarga al alejarse',()=>{
  const scene=new Scene(),ground=new Ground([]),messages:string[]=[];
  const body=bodyAt(municipal.x,municipal.z);
  const read=(name:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+name,'utf8'));
  const data:Valley=read('valle.json');
  outerLanes(data,read('vias-v1.json'));
  const town=foundations(data,ground),{x,z}=recreationArea;
  town.focus(x,z);
  for(const plot of plots)for(const [x,z] of plot.centers)assert.ok(distance({x,z},recreationArea)>124);
  for(let px=x-18;px<=x+18;px++)for(let pz=z-15;pz<=z+15;pz++){
    assert.ok(ground.safe({x:px,y:0,z:pz},true));
    assert.equal(ground.floor(px,pz),0);
    assert.equal(ground.inWater(px,pz,0),false);
  }
  const visit=municipalVisit(scene,ground,body,undefined,msg=>messages.push(msg));
  let time=0;
  function walk(vx:number,vz:number,steps:number){
    for(let i=0;i<steps;i++){
      body.vx=vx;body.vz=vz;
      ground.advance(body,1/60);
      visit.update(time+=1000/60,false,true,1/60);
    }
  }
  visit.update(0,false,true,1/60);
  assert.equal(publicSpot(body),municipal);
  assert.ok(ground.safe(body,true));
  walk(3,0,352);
  assert.ok(body.swimming,JSON.stringify(body));
  assert.ok(body.x>x+12.5);
  assert.match(messages.at(-1)!,/Media vuelta/);
  walk(-3,0,352);
  assert.equal(body.swimming,false);
  assert.equal(body.y,0);
  assert.ok(distance(body,municipal)<.01);
  assert.match(messages.at(-1)!,/24 m a nado/);
  assert.equal(messages.length,3);
  walk(-3,0,110);
  walk(0,-3,20);
  assert.ok(distance(body,caravan)<.01);
  assert.equal(publicSpot(body),caravan);
  walk(0,-3,117);
  assert.ok(Math.abs(body.z-(z-6.85))<.1,JSON.stringify(body));
  assert.ok(Math.abs(body.y-.54)<.01);
  assert.ok(ground.safe(body,true));
  walk(0,3,117);
  assert.ok(distance(body,caravan)<.01,JSON.stringify(body));
  assert.equal(body.y,0);
  body.x=x+300;visit.update(time,false,true,.05);
  assert.equal(ground.inWater(x+6.5,z,0),false);
  assert.equal(scene.children.length,0);
  visit.dispose();town.dispose();
});
