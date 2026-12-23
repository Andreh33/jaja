import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Scene } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import type { Person } from '../src/components/reflejo/paseantes/rig';
import { addresses, getValley, type Valley } from '../src/components/reflejo/vega/data';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { foundations } from '../src/components/reflejo/vega/solid';
import { neighbours } from '../src/components/reflejo/vega/neighbours';

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const places=addresses(data);
const expected=[
  ['ivan','vega-calle-0-29',1.03], // Colón
  ['andres','vega-calle-1-356',1.02], // Carmen Amigo
  ['cristian','vega-plaza-0',1.02], // Montijo
  ['luis','vega-plaza-1',1.029], // Puebla
] as const;

test('Las rutas de vecinos no tienen marcador ni nombres públicos',()=>{
  assert.equal(places.some(p=>p.id==='vega-vecinos-montijo'||p.name==='Amigos de la plaza'),false);
});

for (const mobile of [false,true]) test('Cuatro paseantes únicos en aceras y plazas · '+(mobile?'móvil':'PC'),async t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>data}));
  await getValley();
  const scene=new Scene(), ground=new Ground([]);
  const base=foundations(data,ground), props=furniture(scene,ground,data,mobile);
  const crowd=neighbours(scene,ground,mobile);
  t.after(()=>{crowd.dispose(); props.dispose(); base.dispose()});
  const camera=new PerspectiveCamera(65,mobile?.49:1.8,.05,1100);
  const actors=new Set<Person>();
  let time=1800000000000;
  function visit(id:string) {
    const place=places.find(p=>p.id===id)!;
    base.focus(place.x,place.z);
    props.focus(place.x,place.z);
    camera.position.set(place.x,(place.y??0)+1.55,place.z);
    camera.rotation.set(0,place.yaw,0,'YXZ');
    time+=3000;
  }
  function tick() {
    crowd.update(time+=125,camera);
    return crowd.people.filter(p=>p.resident);
  }
  for(const [name,id,scale] of expected){
    visit(id);
    const [person]=tick();
    assert.equal(person.resident,name);
    assert.equal(person.scale,scale);
    actors.add(person);
    let distance=0;
    for(let i=0;i<560;i++){
      const {x,z}=person.body;
      const present=tick();
      assert.equal(present.length,1);
      assert.equal(present[0],person);
      assert.ok(ground.safe(person.body,true));
      const step=Math.hypot(person.body.x-x,person.body.z-z);
      assert.ok(step<.65,'Sin saltos al girar, frenar o esquivar al jugador');
      distance+=step;
    }
    assert.ok(distance>55,name+' debe recorrer su ruta');
  }
  assert.equal(new Set([...actors].map(p=>p.id)).size,4);
  crowd.reset();
  visit('vega-local-patos-montijo');
  assert.equal(tick().length,0);
  for(const [name,id] of expected){
    visit(id);
    const present=tick();
    assert.equal(present.length,1);
    assert.equal(present[0].resident,name);
    assert.ok(actors.has(present[0]),'Reciclar la calle conserva el personaje');
  }
});
