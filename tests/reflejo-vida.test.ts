import test,{type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {account} from '../src/components/reflejo/vehicles/account';
import {decodeStyle} from '../src/components/reflejo/vehicles/custom/catalog';
import {commerce,empty,transact,usedPrice} from '../src/components/reflejo/barrio/vida';
import {issues,monday,printStory} from '../src/components/reflejo/barrio/hemeroteca';
function memory(t:TestContext){
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const records=new Map<string,string>();
 const store={getItem(key:string){return records.get(key)??null},setItem(key:string,text:string){records.set(key,text)}};
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store});
 t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else Reflect.deleteProperty(globalThis,'localStorage')});
 return store;
}
test('puesto, bolsas y turno se mantienen al volver y una venta no se cobra dos veces',t=>{
 memory(t);const w=account(),now=123000000;
 w.welcomeCredit();
 const start=w.balance;
 w.order({kind:'cash',goods:[0,1,2]},now);
 w.order({kind:'open'},now);
 w.order({kind:'supply'},now);
 w.order({kind:'hire'},now);
 assert.equal(w.balance,start-12-1250-340);assert.equal(w.shop.bolsas,0);
 const b=account();assert.equal(b.shop.unidades,10);
 const turno=now+120000*4;
 b.order({kind:'collect'},turno);assert.equal(b.balance,w.balance+48);assert.equal(b.shop.unidades,6);
 assert.equal(typeof b.order({kind:'collect'},turno),'string');assert.equal(b.shop.unidades,6);
 assert.equal(typeof w.order({kind:'collect'},turno),'string');assert.equal(w.shop.unidades,10);
 b.order({kind:'collect'},turno+99*120000);assert.equal(account().shop.unidades,0);
});
test('un fallo de guardado revierte dinero, propiedad y existencias',t=>{
 const store=memory(t);const w=account();w.welcomeCredit();const start=w.balance;
 store.setItem=()=>{throw Error('quota')};
 assert.equal(typeof w.order({kind:'open'}),'string');
 assert.equal(w.used(1,decodeStyle(undefined,1),4109),false);
 assert.equal(w.owns(1),false);assert.equal(w.balance,start);assert.deepEqual(w.shop,empty());
});
test('ocasión, registro y ofertas duplicadas',t=>{
 memory(t);const w=account();w.welcomeCredit();const start=w.balance;
 assert.equal(w.used(1,decodeStyle(undefined,1),3430),true);
 assert.equal(w.used(1,decodeStyle(undefined,1),3431),false);
 assert.equal(account().balance,start-usedPrice(1));assert.equal(account().owns(1,3430),true);
});
test('cesta, ventas, carreras y datos fuera de rango',()=>{
 assert.equal(commerce({...empty(),plantilla:4}),undefined);
 assert.equal(commerce({...empty(),ticket:99}),undefined);
 for(const goods of [[],[5],[-1],[1.5],Array(9).fill(0)])assert.equal(typeof transact(empty(),{kind:'cash',goods},123),'string');
 assert.equal(typeof transact(empty(),{kind:'game',points:1001},123),'string');
 assert.equal(typeof transact(empty(),{kind:'delivery'},123),'string');
 const ticket=transact(empty(),{kind:'load'},123);assert.notEqual(typeof ticket,'string');
 if(typeof ticket==='string')return;
 assert.equal(typeof transact(ticket.state,{kind:'load'},124),'string');
 const done=transact(ticket.state,{kind:'delivery'},125);assert.ok(typeof done!=='string'&&done.delta===320&&done.state.ticket===0);
});
test('ediciones semanales y deduplicación del informativo',t=>{
 memory(t);const sun=new Date(2026,11,27,23,59);
 assert.equal(new Date(monday(+sun)).getDate(),21);
 assert.equal(new Date(monday(+sun+60000)).getDate(),28);
 printStory('El puesto abre','Plaza de España');
 printStory('El puesto abre','Plaza de España');
 const editions=issues();assert.equal(editions[0][1].length,1);assert.equal(editions[0][1][0].title,'El puesto abre');
});
test('la plantilla nueva no borra los turnos pendientes ni vende a cuenta del nuevo stock',t=>{
 memory(t);const w=account(),now=123000000;
 w.welcomeCredit();
 w.order({kind:'cash',goods:[0]},now);
 w.order({kind:'open'},now);
 w.order({kind:'hire'},now);
 w.order({kind:'hire'},now+2*120000);
 assert.equal(w.shop.caja,24);
 w.order({kind:'supply'},now+20*120000);
 assert.equal(w.shop.caja,48);assert.equal(w.shop.unidades,6);
 const start=w.balance;
 w.order({kind:'collect'},now+20*120000);
 assert.equal(w.balance,start+48);assert.equal(w.shop.unidades,6);
});
