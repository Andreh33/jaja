import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { shower } from '../src/components/reflejo/rain';
import { lowTide } from '../src/components/reflejo/pools';
import { wetContact, rainCover, rainSide, rainCell } from '../src/components/reflejo/weather-contact';

test('La ropa, el audio y el contacto de la suela responden al mismo techo, incluso tras repararlo',()=>{
  const ground=new Ground([]);
  let roof=4;
  ground.extension={paving:()=>.626,canopy:x=>x>2000?roof:0,roof:()=>.626,blocked:()=>false};
  const camera=new T.PerspectiveCamera(),scene=new T.Scene();
  const rain=shower(scene,ground,true);
  const pools=lowTide(ground,true,{value:1});
  try{
    camera.position.set(2000,2.4,50);rain.update(1,1,camera,true);
    assert.equal(rain.exposure(1999,.626,50),1);
    assert.equal(rain.exposure(2001,.626,50),0);
    assert.equal(wetContact(ground,1999,.626,50),true);
    assert.equal(wetContact(ground,1999,.655,50,true),true);
    assert.equal(wetContact(ground,1999,2,50),false);
    assert.equal(wetContact(ground,2001,.626,50),false);
    assert.equal(rain.exposure(2001,4,50),1);
    roof=0;
    assert.equal(rain.exposure(2001,.626,50),1);
    assert.equal(wetContact(ground,2001,.626,50),true);
    let maximum=0;
    for(let i=0;i<160;i++)maximum=Math.max(maximum,pools.contact(2001+i*.11,.626,50,1,1));
    assert.ok(maximum>.23);
    roof=4;
    for(let i=0;i<160;i++)assert.equal(pools.contact(2001+i*.11,.626,50,2,1),0);
    assert.equal(rain.exposure(2001,.626,50),0);
    assert.equal(wetContact(ground,5,.626,50),false);
  }finally{rain.dispose();pools.dispose()}
});

test('La lluvia actualiza únicamente la franja nueva al avanzar, y vuelve a leer un techo destruido',()=>{
  const ground=new Ground([]);
  let version=0,calls=0;
  ground.extension={canopy:(x,z)=>{calls++;return version?0:x>2010&&z< -32?3:6},
    get canopyVersion(){return version},roof:()=>0,blocked:()=>false};
  const cover=rainCover(ground),area=rainSide*rainSide;
  assert.equal(cover.update(2010,-35),true);
  assert.equal(calls,area);
  assert.equal(cover.update(2010,-35),false);
  assert.equal(calls,area);
  cover.update(2010+rainCell,-35);
  assert.equal(calls,area+rainSide);
  cover.update(2010,-35-rainCell);
  assert.equal(calls,area+3*rainSide-1);
  assert.ok(cover.data.some(Boolean));
  version++;
  cover.update(2010,-35-rainCell);
  assert.equal(cover.data.some(Boolean),false);
});
