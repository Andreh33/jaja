import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {Scene} from 'three';
import {exhibicion,expo} from '../src/components/reflejo/exhibicion';
import {match,mirrors,period,rose,rounds,signal,station} from '../src/components/reflejo/exhibicion/partida';

const body = {...expo,y:.11,grounded:true,swimming:false,vx:0,vy:0,vz:0};
const pose = {...body,pitch:.1,action:0};
const sound = {hit(){}};
function centre(beat:number) {
  const ms = beat*period;
  return ms - signal(ms).error;
}
test('Pulso · radio, reloj y puntuación tienen el mismo instante óptimo',()=>{
  const game=match(0);
  for(let i=0;i<rounds;i++){
    const ms=centre(i);
    assert.equal(signal(ms).radius,1);
    assert.equal(signal(ms).gauge,1);
    assert.equal(game.tap(ms,0),100+10*Math.min(i,4));
    assert.equal(game.tap(ms+2,0),undefined);
  }
  assert.equal(game.view(centre(rounds)).score,1020);
  assert.equal(game.view(centre(rounds)).hits,rounds);
  assert.equal(game.view(centre(rounds)).done,true);
});
test('Pulso · llegada tardía, fallos y saltos del reloj no conceden puntos',()=>{
  const game=match(centre(0));
  assert.equal(game.tap(centre(0),0),undefined);
  assert.equal(game.tap(centre(1)-370,0),0);
  assert.equal(game.tap(centre(1),0),undefined);
  game.tick(centre(4));
  assert.equal(game.tap(centre(4),1),110);
  game.tick(centre(12));
  assert.equal(game.view(centre(12)).hits,1);
  assert.equal(game.view(centre(12)).done,true);
});
test('Pulso · cinco plazas y compañeros orientados hacia la instalación',()=>{
  for(const sign of [-1,1]) for(const lane of [0,1,2])
    assert.ok(station({...body,x:sign*1.14*lane,z:body.z-lane*.21}));
  const peer = {pose,online:true};
  assert.equal(mirrors([peer,{...peer,online:false},{...peer,pose:{...pose,y:-4}},
   {...peer,pose:{...pose,pitch:1}},{...peer,pose:{...pose,yaw:Math.PI}}]),1);
  assert.equal(station({...body,z:rose.z}),false);
});
test('Pulso · dos clientes, misma señal, bonus, una sola crónica por éxito y salida de sala',()=>{
  let t=0, stories=0;
  const session={id:'a',sample:()=>[{pose,id:'other',online:true,avatar:{kind:0 as const,color:0},seat:1}],
    story:(kind:string)=>{assert.equal(kind,'feria');stories++;},serverTime:()=>t};
  let connected=true;
  const scene=new Scene();
  const games=[true,false].map(touch=>exhibicion(scene,touch,sound,()=>{},()=>connected? session:null));
  for(const game of games)assert.ok(game.start(body));
  for(let i=0;i<rounds;i++){
    t=centre(i);
    for(const g of games){
      g.update(.016,0,body);
      g.pulse(true);g.pulse(false);
    }
    assert.deepEqual(games[0].status(),games[1].status());
  }
  assert.equal(stories,2);
  assert.match(games[0].status().score,/1100 pts/);
  assert.equal(scene.children.length,2);
  for(const g of games){g.pulse(true);assert.equal(g.button,'Otra vez');}
  assert.equal(stories,2);
  connected=false;
  for(const g of games){
    g.update(.016,0,body);assert.equal(g.active,false);
    g.dispose();g.dispose();assert.equal(g.cue(body),undefined);
  }
  assert.equal(scene.children.length,0);
});
test('Pulso · se puede jugar sin red y se libera la escena al abandonar la plaza',()=>{
  const scene=new Scene();
  const g=exhibicion(scene,true,sound,()=>{},()=>null);
  g.update(0,0,{...body,x:3000});
  assert.equal(scene.children.length,0);
  assert.equal(g.start({...body,y:-6}),undefined);
  assert.ok(g.start(body));
  g.update(.81,0,body);g.pulse(true);
  assert.match(g.status().score,/100 pts/);
  g.stop();g.update(0,0,{...body,x:3000});
  assert.equal(scene.children.length,0);
  g.dispose();
});
