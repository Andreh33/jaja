import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { andresOutfit } from '../src/components/reflejo/paseantes/andres-outfit';
import { cristianOutfit } from '../src/components/reflejo/paseantes/cristian-outfit';
import { ivanOutfit, luisOutfit } from '../src/components/reflejo/paseantes/ivan-outfit';
import { Pattern } from '../src/components/reflejo/paseantes/model-pattern';
import { Pose } from '../src/components/reflejo/paseantes/motionPose';
import { joint, rest } from '../src/components/reflejo/paseantes/rig';

const cast={ivanOutfit,andresOutfit,cristianOutfit,luisOutfit};

for (const [name,draw] of Object.entries(cast)) {
  test(name+' conserva los pies en el suelo y los materiales del personaje en los tres niveles',()=>{
    let prev=Infinity;
    for(const level of [0,1,2] as const) {
      const m=new Pattern(level);
      draw(m);
      const g=m.bake();
      const { position,normal,joint:j,finish,dye,bend }=g.attributes;
      const tris=g.index!.count/3;
      assert.ok(tris<= [5200,1150,360][level] && tris<prev);
      prev=tris;
      for(const field of Object.values(g.attributes)){
        assert.equal(field.count,position.count);
        assert.ok(field.array.every(Number.isFinite));
      }
      const floor=[Infinity,Infinity], seen=new Set<number>(), bent=new Set<number>();
      const n=new Vector3();
      for(let i=0;i<position.count;i++){
        const bone=j.getX(i);
        seen.add(bone);
        const y=position.getY(i)+rest[bone][1];
        assert.ok(y>=-1e-6 && y<1.58);
        if(bone===joint.leftFoot)floor[0]=Math.min(floor[0],y);
        if(bone===joint.rightFoot)floor[1]=Math.min(floor[1],y);
        assert.ok(Math.abs(n.fromBufferAttribute(normal,i).length()-1)<1e-5);
        assert.equal(dye.getX(i),0);
        if(bone===joint.leftHand || bone===joint.rightHand)assert.equal(finish.getX(i),1);
        if(bend.getW(i))bent.add(bone);
      }
      assert.ok(floor.every(y=>Math.abs(y)<1e-6));
      for(const id of Object.values(joint))if(id!==joint.head)assert.ok(seen.has(id));
      assert.deepEqual(bent,new Set(level===0?[3,6,9,12]:[]));
      g.dispose();
    }
  });

  test(name+' mantiene codos y rodillas unidos al flexionar las extremidades',()=>{
    const m=new Pattern(0);
    draw(m);
    const g=m.bake();
    const {position:p,joint:j,bend}=g.attributes;
    const pose=new Pose();
    pose.point[0].set(0,.903,0);
    const pivots=[joint.leftArm,joint.rightArm,joint.leftThigh,joint.rightThigh] as number[];
    // Reproduce the mixed-parent pose of the vertex shader on every
    // triangle that crosses a joint. Both ends must stay within the cuff.
    for(const angle of [0,.82,1.71]){
      for(let k=1;k<rest.length;k++) {
        const hinge=pivots.includes(k-1);
        pose.local(k,hinge?(k<9?angle:-angle):0,0,0);
      }
      const covered=new Set<number>();
      for(let i=0;i<g.index!.count;i+=3){
        const ids=[0,1,2].map(n=>g.index!.getX(i+n));
        const bone=Math.min(...ids.map(id=>j.getX(id)));
        if(!pivots.includes(bone) || ids.every(id=>j.getX(id)===bone))continue;
        covered.add(bone);
        for(const id of ids){
          const k=j.getX(id);
          const vertex=new Vector3().fromBufferAttribute(p,id);
          const world=vertex.clone().applyQuaternion(pose.rotation[k]).add(pose.point[k]);
          if(bend.getW(id)>0){
            vertex.y+=bend.getY(id);
            world.lerp(vertex.applyQuaternion(pose.rotation[k+1]).add(pose.point[k+1]),bend.getW(id));
          }
          assert.ok(world.distanceTo(pose.point[bone+1])<.15);
        }
      }
      assert.deepEqual(covered,new Set(pivots));
    }
    g.dispose();
  });
}

test('El reloj de Cristian queda en la muñeca izquierda y Luis solo lleva hilo en la derecha',()=>{
  const counts=[];
  for(const draw of [cristianOutfit,luisOutfit,ivanOutfit]){
    const m=new Pattern(0);
    draw(m);
    const g=m.bake(), a=g.attributes;
    const red=new Set<number>(),silver=new Set<number>(),strap=new Set<number>();
    for(let i=0;i<a.joint.count;i++){
      const bone=a.joint.getX(i), finish=a.finish.getX(i);
      if(finish===6 && a.color.getX(i)>.3 && a.color.getY(i)<.08)red.add(bone);
      if(finish===4)silver.add(bone);
      if(finish===6 && (bone===4 || bone===7))strap.add(bone);
    }
    counts.push({red,silver,strap});
    g.dispose();
  }
  assert.deepEqual(counts[0].red,new Set([joint.leftForearm]));
  assert.deepEqual(counts[1].strap,new Set([joint.rightForearm]));
  assert.equal(counts[1].silver.size,0);
  assert.deepEqual(counts[2].strap,new Set([joint.leftForearm]));
  assert.ok(counts[2].silver.has(joint.rightForearm));
  assert.ok(counts[2].silver.has(joint.chest));
});
