import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, MeshBasicMaterial } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { firstStopMs,visitMs } from '../src/components/reflejo/metro-tags';
import { departure } from '../src/components/reflejo/metro';
import { railJourney } from '../src/components/reflejo/rail-journey';
import { canBoard, surfaceDoors } from '../src/components/reflejo/vega/boarding';
import { stops } from '../src/components/reflejo/vega/rail-corridor';
import { railPlaces } from '../src/components/reflejo/vega/rail-stops';
import { railNotice, service, regional } from '../src/components/reflejo/vega/rail-service';

test('Fenfe · cuenta el tiempo útil de embarque y muestra el sentido de cada llamada',()=>{
  assert.equal((10-surfaceDoors.opening-surfaceDoors.closing).toFixed(1),'7.4');
  assert.equal((24-surfaceDoors.opening-surfaceDoors.closing).toFixed(1),'21.4');
  for(const [id,arrive,leave,destination] of [
    ['molino',92,102,'Montijo'],['montijo',148,172,'El Molino'],['molino',218,228,'Central']
  ] as const) for(const offset of [0,150000,visitMs*6000000]) {
    const base=firstStopMs+offset;
    for(let ms=arrive*1000;ms<leave*1000;ms+=17){
      const epoch=base+ms;
      const notice=railNotice(id,epoch);
      assert.ok(notice.startsWith('→ '+destination+' · '),notice);
      assert.equal(notice.includes('Cierra'),canBoard(service(epoch,offset===150000?1:0).open));
      assert.ok(!notice.includes('en 0 s'));
    }
  }
});
test('Fenfe · salir en el último instante comprueba el andén antes de soltar el asiento',()=>{
  for (let seat=0;seat<5;seat++) {
    let blocked=true;
    const journey=railJourney(departure,{safe:()=>!blocked});
    const place=railPlaces()[0];
    const body=bodyAt(place.x,place.z,place.y);
    const at=(age:number)=>journey.update(firstStopMs+age,body,true,seat,[]);
    at(94000);
    assert.ok(journey.use(body,seat));
    const last=Math.floor(102000-1000*surfaceDoors.closing);
    at(last);
    assert.ok(journey.cue(body));
    const before={...body};
    assert.equal(journey.use(body,seat),false);
    assert.deepEqual(body,before);
    assert.equal(journey.active,true);
    blocked=false;
    assert.ok(journey.use(body,seat));
    assert.equal(body.y,.608);
    at(last+1);
    assert.equal(journey.cue(body),'');
    assert.equal(journey.active,false);
  }
});
test('Fenfe · volver a un mismo andén no repite puertas ni arranque dentro del coche',t=>{
  const root=new Group(), main=new MeshBasicMaterial();
  const events:string[]=[];
  const train=regional(root,new Ground([]),main,true,{value:1},g=>g.removeFromParent(),{emit(s){events.push(s)}});
  t.after(()=>{train.dispose();main.dispose()});
  const sample=(ms:number)=>train.update(stops[0].x,stops[0].z,firstStopMs+ms,true);
  for (let i=0;i<2;i++){
    sample(92000);sample(94000);sample(101999);
    assert.ok(root.getObjectByName('Fenfe · luz sobre el carril')?.visible);
    train.update(0,0,firstStopMs+102000);
  }
  assert.deepEqual(events,['door','door']);
});
