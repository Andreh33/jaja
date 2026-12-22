import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Arena,validTurns} from '../src/components/reflejo/network/arena';
import {scorecard,duration} from '../src/components/reflejo/hunt/round';
import {aimAt,bushes,field} from '../src/components/reflejo/hunt/field';
import {reserves} from '../src/components/reflejo/hunt/reserves';
import {inventory} from '../src/components/reflejo/inventory';
import {account} from '../src/components/reflejo/vehicles/account';
import {fishFor} from '../src/components/reflejo/pesca-reglas';

test('La orografía, los arbustos y los límites de ambos cotos respetan el trayecto completo',()=>{
 for(const [index,c] of reserves.entries()){
  const a=field(index,()=>1),b=field(index,()=>1);
  let rabbits=0,partridges=0,shelter=0;
  for(let i=0;i<900;i++){
   const poses=a.step(i/10,0,c.sign,true);
   const other=b.step(i/10,0,c.sign,true);
   assert.deepEqual(poses,other);
   for(const p of poses){
    if(p.hidden){shelter++;continue}
    assert(Math.hypot(p.x-c.x,p.z-c.z)<=c.radius);
    if(p.kind==='rabbit'&&p.speed>7){assert.equal(p.y,1);rabbits++}
    if(p.kind==='partridge'&&p.y>4&&p.speed>=12)partridges++;
   }
  }
  assert(rabbits>0&&partridges>0&&shelter>0);
 }
});

test('El sigilo permite aproximarse y el objetivo tiene en cuenta pendiente, distancia y cobertura',()=>{
 const from=bushes(0)[0],player={x:from.x-9,z:from.z};
 const a=field(0,()=>0),b=field(0,()=>0);
 const jump=a.step(.31,0,player,false)[0];
 a.step(.8,0,player,false);
 const still=b.step(.8,0,player,true)[0];
 assert(jump.speed>7&&still.speed<2);
 const origin={x:still.x,y:2.21,z:still.z-15},dir={x:0,y:0,z:1};
 assert.equal(aimAt([still],origin,dir,43),undefined);
 assert.equal(aimAt([still],origin,dir,43,()=>2)?.id,0);
 assert.equal(aimAt([still],origin,dir,9,()=>2),undefined);
 assert(b.step(1,1,player,true)[0].hidden);
 assert.equal(aimAt([still],origin,dir,43,()=>2),undefined);
});

test('Dos jugadores, un disparo simultáneo y mensajes repetidos convergen en un único ganador',()=>{
 const left=scorecard(),right=scorecard(),a=new Arena(),b=new Arena(),clock=1780000000000;
 left.join(1,clock,0,true);right.join(1,clock+180,1,true);
 function send(now:number){
  const first=a.send(left.snapshot(now,true)!),second=b.send(right.snapshot(now,true)!);
  for(let i=0;i<2;i++){
   a.receive({id:'B',seat:1,connection:'b'},second);
   b.receive({id:'A',seat:0,connection:'a'},first);
  }
  for(const [arena,book] of [[a,left],[b,right]] as const){
   const turns=arena.read()!;
   assert.equal(turns.length,1);
   for(const {seat,event} of turns)if(event.kind==='hunt')book.receive(seat,event,now);
  }
 }
 send(clock+200);
 assert.equal(left.start,right.start);
 assert(!left.hit(8,clock+500));
 const now=clock+8200;
 assert(left.hit(7,now));assert(right.hit(7,now));assert(right.hit(11,now));
 send(now);
 assert(!right.hit(7,now+1));
 assert(right.hit(23,now+600));
 send(now+600);
 assert.deepEqual(left.board(),right.board());
 assert.equal(left.board().total,3);
 assert.deepEqual(left.board().board[0],{seat:1,count:2});
 assert(!left.hit(6,left.start+duration));
 const invalid=[{round:0},{mask:2**24},{site:4},{flush:24},{at:duration+1},{winner:0}];
 for(const x of invalid)assert(!validTurns([{seq:1,event:{...left.snapshot(now,true),...x}}]));
});

test('Partida individual, premio por única vez, transacción de tienda y mochila llena',()=>{
 const book=scorecard(),w=account();
 let store=false;
 const panel=inventory(w,()=>store);
 book.join(0,300,0,false);
 assert.equal(book.start,300);
 for(let i=0;i<15;i++)assert(book.hit(i,301+i));
 assert(w.award(book.board().total,'hunt-300'));
 assert(!w.award(15,'hunt-300'));
 assert.equal(panel.read().free,0);
 assert.equal(panel.read().pending,3);
 assert(!w.catchFish(fishFor(1,46,true)!));
 assert(panel.wear(1,'game'));
 assert(w.catchFish(fishFor(1,46,true)!));
 assert.equal(panel.sell(),0);
 store=true;
 const price=fishFor(1,46,false)!.price;
 assert.equal(panel.sell(),100*price);
 assert.equal(panel.sell(),0);
 assert.equal(panel.claim(),1);
 assert.equal(panel.read().free,0);
});
