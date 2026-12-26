import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { leon } from '../src/components/reflejo/vega/leon';
import { solares } from '../src/components/reflejo/vega/solares';
import type { Valley } from '../src/components/reflejo/vega/data';
import { masking } from '../src/components/reflejo/vega/masking';
import { foundations } from '../src/components/reflejo/vega/solid';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { alignStreets, furnitureSurvey } from '../src/components/reflejo/vega/replanteo';
import { localCircular, sample, schedules } from '../src/components/reflejo/vega/rush-routes';
import { horseGap } from '../src/components/reflejo/vega/rush';
import { circularState, dwellSeconds } from '../src/components/reflejo/vega/circular';
import { passengerPhase } from '../src/components/reflejo/vega/circulantes';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
supplement(data);
alignStreets(data);
const track=localCircular()!;
const trip={id:574,phase:0,track,bus:true};
const empty=()=>({x:0,z:0,speed:0,yaw:0,arc:0,steer:0});

test('Circular · tres llamadas con parada real y la compra solo en vueltas alternas',()=>{
  const calls=track.calls!;
  assert.deepEqual(calls.map(c=>c.id),['salud','arenal','molino']);
  for(const stop of calls)for(let age=-2;age<12;age+=.04) {
    const t=stop.time+age,p=sample(trip,t,empty());
    const state=circularState(trip,t)!;
    assert.ok(Number.isFinite(p.x+p.z+p.speed+p.steer+p.yaw));
    if(age>0 && age<dwellSeconds){
      assert.ok(Math.hypot(p.x-stop.x,p.z-stop.z)<1e-8);
      assert.ok(p.speed<1e-8);
    }
    if(age<0 || age>dwellSeconds)assert.equal(state.door,0);
    if(age>2 && age<8)assert.equal(state.door,1);
  }
  const phase=(t:number,bag:boolean)=>passengerPhase(trip,circularState(trip,t)!,bag);
  assert.ok(phase(calls[0].time+18,false));
  assert.ok(phase(calls[1].time+18,true));
  assert.equal(phase(calls[1].time+18+track.period,true),undefined);
  assert.equal(phase(calls[2].time+18,false),undefined);
  assert.equal(phase(calls[2].time+18,true),undefined);
  const registry=(d:Valley)=>Array.from(new Set(Array.from(schedules(d).values()).flat()))
    .sort((a,b)=>a.id-b.id).map(t=>[t.id,t.bus]);
  const slots=registry(data);
  assert.deepEqual(slots,registry(furnitureSurvey(data)));
  assert.deepEqual(slots.slice(-3),[[574,true],[575,true],[576,true]]);
});

test('Circular · barrido de carrocería en la vuelta completa y los giros corregidos de Puebla',()=>{
  const ground=new Ground([]), foundationsAt=foundations(data,ground,masking());
  const props=furniture(new Scene(),ground,data,true);
  const spec=trafficSpec({...empty(),id:0,y:0,lights:0},0);
  assert.deepEqual([spec.width,spec.length],[2.46,9.82]);
  const drive=vehiclePhysics(ground,spec);
  function check(x:number,z:number,yaw:number) {
    foundationsAt.focus(x,z);
    props.focus(x,z);
    assert.ok(drive.free(x,z,yaw,ground.surfaceHeight(x,z,0)),x+', '+z);
  }
  for(let t=0;t<track.period;t+=.08) {
    const {x,z,yaw}=sample(trip,t,empty());
    check(x,z,yaw);
  }
  for(const d of [-1,1])for(const [x0,z0,r] of [[3079.21,1036.8,6.5],[3081.92,946.51,d<0?7.5:6.5]])
    for(let a=0;a<Math.PI/2;a+=.025)
      check(x0+r-r*Math.sin(a),z0+d*r*(1-Math.cos(a)),Math.atan2(-Math.cos(a),d*Math.sin(a)));
  props.dispose();
  foundationsAt.dispose();
});

test('León XIII y Europa · el paseo deja 3,24 m de paso y el solar admite un turismo por el hueco de la valla',()=>{
  const ground=new Ground([]),walls=foundations(data,ground,masking());
  const props=furniture(new Scene(),ground,data,true);
  const car=vehiclePhysics(ground,trafficSpec({...empty(),id:5,y:0,lights:0},5));
  const europa=solares.find(p=>p.name==='Solar · Europa')!;
  try{
    for(const site of [leon,europa]){
      walls.focus(site.x,site.z);
      props.focus(site.x,site.z);
      const a=site.yaw,c=Math.cos(a),s=Math.sin(a);
      const foot=site===leon;
      for(const off of foot?[-1.62,0,1.62]:[-.31,0,.31]){
        for(let i=foot?-41:-5;i<(foot?41:16);i+=.15){
          const u=foot?off:5.84-.0095*Math.max(0,i)**2+off;
          const v=foot?i:-i;
          const x=site.x+u*c+v*s,z=site.z-u*s+v*c;
          const y=ground.surfaceHeight(x,z,0);
          assert.ok(ground.safe(bodyAt(x,z,y)));
          if(foot)assert.equal(y,.094);
          else assert.ok(car.free(x,z,Math.PI+a-.019*Math.max(0,i),y));
        }
      }
    }
  }finally{props.dispose();walls.dispose()}
});

test('Tráfico · el jinete transversal ocupa más carril, un paso inferior no bloquea la calzada',()=>{
  const car={p:empty(),s:0,c:1,d:2.11,w:.9};
  const horse={x:2.1,z:10,y:0,yaw:0};
  assert.equal(horseGap(car,0,horse),Infinity);
  horse.yaw=Math.PI/2;
  assert.ok(horseGap(car,0,horse)<8);
  assert.equal(horseGap(car,5,horse),Infinity);
});
