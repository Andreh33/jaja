import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {center,poolSite,poolGate,campGate,campSite} from '../src/components/reflejo/farm/land';
import {locate} from '../src/components/reflejo/farm/locations';
import {changeFarm,stage,validFarm,type FarmSave,type FarmCommand} from '../src/components/reflejo/farm/state';
import {vegetables,vegetablesInfo,growTime,quantity,extensionPrices} from '../src/components/reflejo/farm/produce';
import {isFarmEvent,type Estate} from '../src/components/reflejo/farm/protocol';
import {recreation} from '../src/components/reflejo/farm/leisure';

const now=1786300000000;
const built={pool:true,camp:true,lit:true,picnicUntil:0};
function play(cmd:FarmCommand,save?:FarmSave,time=now){
  const updated=changeFarm(save,undefined,cmd,time);
  if(typeof updated==='string')throw new Error(updated);
  assert.ok(validFarm(JSON.parse(JSON.stringify(updated.farm))));
  return updated;
}

test('Cuatro variedades mantienen tiempos y precios independientes sin alterar la partida anterior',()=>{
  let {farm}=play({kind:'buy',plot:0});
  assert.equal(farm.produce,undefined);
  farm=play({kind:'bed',action:'harvest',bed:0},farm).farm;
  assert.equal(farm.carrots,6);
  farm=play({kind:'irrigate'},farm).farm;
  for(const [bed,variety] of vegetables.entries()){
    farm=play({kind:'bed',bed,action:'dig'},farm).farm;
    farm=play({kind:'bed',bed,action:'seed',variety},farm).farm;
    assert.equal(stage(farm.beds[bed],now+growTime(variety)-1),'leaves');
    assert.equal(stage(farm.beds[bed],now+growTime(variety)),'ready');
    assert.equal(typeof changeFarm(farm,undefined,{kind:'bed',bed,action:'harvest'},now),'string');
    farm=play({kind:'bed',bed,action:'harvest'},farm,now+growTime(variety)).farm;
    const sale=play({kind:'deliver',variety,amount:4},farm);
    assert.equal(sale.charge,-vegetablesInfo[variety].unit*4);
    assert.equal(sale.farm.lastSale,variety);
    assert.equal(quantity(sale.farm,variety),variety==='carrot'?8:2);
    farm=sale.farm;
  }
  assert.equal(farm.sold,16);
  assert.equal(typeof changeFarm(farm,undefined,{kind:'deliver',variety:'pumpkin',amount:4},now),'string');
  assert.equal(typeof changeFarm(farm,undefined,{kind:'cook'},now),'string');
  for(const feature of ['camp','pool'] as const){
    const build=play({kind:'extend',feature},farm);
    assert.equal(build.charge,extensionPrices[feature]);farm=build.farm;
    assert.equal(typeof changeFarm(farm,undefined,{kind:'extend',feature},now),'string');
  }
  assert.equal(typeof changeFarm(farm,undefined,{kind:'cook'},now),'string');
  farm=play({kind:'fire'},farm).farm;
  farm=play({kind:'cook'},farm).farm;
  assert.equal(farm.produce?.pumpkin,1);
  assert.equal(farm.produce?.tomato,1);
  assert.equal(farm.carrots,7);
  assert.equal(typeof changeFarm(farm,undefined,{kind:'cook'},now),'string');
  assert.equal(play({kind:'cook'},farm,now+300000).farm.produce?.pumpkin,0);
});

test('El paquete rural admite invitados antiguos, cultivos y ampliaciones, rechaza inventario privado',()=>{
  const before:Estate={kind:'farm',op:'state',roof:'none',plot:1,stages:['ready','ready','bare','bare'],last:['','','',''],grants:[0,0,0,0,0],revision:3,horses:[]};
  const after:Estate={...before,leisure:built,varieties:[...vegetables]};
  assert.ok(isFarmEvent(before));
  assert.ok(isFarmEvent(after));
  assert.ok(!isFarmEvent({...after,varieties:['carrot']}));
  assert.ok(!isFarmEvent({...after,leisure:{...built,camp:false}}));
  assert.ok(!isFarmEvent({...after,leisure:{...built,picnicUntil:-1}}));
  assert.ok(!isFarmEvent(Object.assign({produce:{},balance:88},after)));
});

test('La escalera de la piscina permite pasar del camino al agua y salir sin saltar en las tres fincas',()=>{
  const ground=new Ground([]);
  ground.extension={blocked:()=>false,roof:()=>0};
  for(const plot of [0,1,2]){
    const p=center(plot,1),pool=poolSite(p),gate=poolGate(p);
    const scene=recreation(p,built),clean=scene.mount(ground);
    const body=bodyAt(gate.x,gate.z);
    assert.equal(locate(body,1)?.here,'pool');
    assert.equal(locate(campGate(p),1)?.here,'camp');
    assert.equal(ground.inWater(campSite(p).x,campSite(p).z,0),false);
    assert.equal(ground.inWater(gate.x,gate.z,0),false);
    for(let i=0;i<148;i++){body.vx=3;ground.advance(body,1/60);}
    assert.ok(body.swimming,JSON.stringify(body));
    assert.ok(Math.abs(body.x-pool.x)<.17);
    scene.tick(now,built,false,body);
    for(let i=0;i<150;i++){body.vx=-3;ground.advance(body,1/60);}
    assert.ok(body.x<gate.x+.14,JSON.stringify(body));
    assert.equal(body.swimming,false);
    assert.equal(body.y,0);
    clean();scene.dispose();
    assert.equal(ground.inWater(pool.x,pool.z,0),false);
    assert.equal(ground.local(pool.x,pool.z,8).length,0);
  }
});
