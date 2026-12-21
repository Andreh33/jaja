import {test} from 'node:test';
import assert from 'node:assert/strict';
import {model} from '../src/components/reflejo/paseantes/model';
import {joint,rest} from '../src/components/reflejo/paseantes/rig';

for(const level of [0,1,2] as const){
 test('paseantes, geometría indexada y atributos de pose en nivel '+level,()=>{
  for(let style=0;style<8;style++){
   const g=model(style,level),a=g.attributes;
   const count=a.position.count;
   assert.ok(g.index&&g.index.count%3===0&&g.index.count<=[7000,1600,500][level]*3);
   for(const i of g.index.array)assert.ok(i>=0&&i<count);
   const fields={position:3,normal:3,uv:2,joint:1,finish:1,dye:1,color:3,bend:4,expression:1};
   for(const [name,size] of Object.entries(fields)){
    assert.equal(a[name].itemSize,size);
    assert.equal(a[name].count,count);
    assert.ok(a[name].array.every(Number.isFinite));
   }
   const bends=new Set<number>();
   let bottom=2,top=0;
   for(let i=0;i<count;i++){
    const j=a.joint.getX(i),dye=a.dye.getX(i),finish=a.finish.getX(i);
    assert.ok(Number.isInteger(j)&&rest[j]);
    assert.ok(Number.isInteger(dye)&&dye>=0&&dye<=4);
    assert.ok(Number.isInteger(finish)&&finish>=0&&finish<=6);
    const y=a.position.getY(i)+rest[j][1];
    top=Math.max(top,y);
    bottom=Math.min(bottom,y);
    const length=Math.hypot(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
    assert.ok(Math.abs(1-length)<.00001);
    const weight=a.bend.getW(i);
    assert.ok(weight>=0&&weight<=1);
    if(weight){
     bends.add(j);
     assert.ok(Math.abs(a.bend.getY(i)-rest[j][1]+rest[j+1][1])<.00001);
    }
    const e=a.expression.getX(i);
    if(e)assert.ok(e>=-1&&e<=1&&j===joint.head);
   }
   assert.ok(top>1.69&&top<1.8&&Math.abs(bottom)<.00001);
   if(level===0)assert.deepEqual(bends,new Set([joint.leftArm,joint.rightArm,joint.leftThigh,joint.rightThigh]));
   g.dispose();
  }
 });
}
