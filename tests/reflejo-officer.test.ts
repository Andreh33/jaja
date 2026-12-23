import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene,SkinnedMesh,Vector3} from 'three';
import {Ground} from '../src/components/reflejo/ground';
import type {VehiclePose} from '../src/components/reflejo/network/types';
import {motorsport} from '../src/components/reflejo/vehicles/motorsport';
import type {OfficerPose} from '../src/components/reflejo/vehicles/pursuit';

for(const side of [1,-1])test('Patrulla · salida por el lateral '+side+', carrera y detención',t=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'document',{configurable:true,value:{
  createElement:()=>({getContext:()=>({fillRect(){},fillText(){},save(){},restore(){},translate(){},rotate(){},beginPath(){},lineTo(){},moveTo(){},fill(){}})})
 }});
 t.after(()=>{
  if(original)Object.defineProperty(globalThis,'document',original);
  else Reflect.deleteProperty(globalThis,'document');
 });
 const scene=new Scene(),ground=new Ground([]);
 const display=motorsport(scene,ground,side<0);
 const car:VehiclePose={x:22,y:0,z:30,yaw:0,speed:0,damage:0,steer:0,lights:3,id:-3};
 const pose:OfficerPose={x:car.x+.4*side,y:0,z:car.z+.06,yaw:0,speed:0,side,exit:0,arrest:0};
 let clock=0;
 function draw(officer?:OfficerPose){
  display.draw([car],undefined,car,1/60,clock+=1/60,officer);
  scene.updateMatrixWorld(true);
 }
 draw();
 assert.equal(scene.children.length,1);
 const patrol=scene.children[0],driver=patrol.getObjectByName('Conductor')!;
 const hinge=patrol.getObjectByName('Puerta')!.parent!.parent!;
 assert.ok(driver.visible);
 pose.exit=.5;pose.x=car.x+.95*side;
 draw(pose);
 const agent=scene.children.find(o=>o instanceof SkinnedMesh);
 assert.ok(agent instanceof SkinnedMesh&&agent.visible&&patrol.visible&&!driver.visible);
 assert.ok(hinge.rotation.y<-1&&patrol.scale.x===side);
 assert.ok(Math.abs(agent.skeleton.bones[0].position.x-pose.x)<.001);
 pose.exit=1;pose.x=car.x+1.5*side;pose.z=car.z-.2;
 draw(pose);
 assert.ok(hinge.rotation.y===0);
 assert.ok(!driver.visible);
 const bones=agent.skeleton.bones;
 for(const i of [11,14])assert.ok(Math.abs(bones[i].position.y-.085)<.002);
 pose.speed=5;
 const flex=bones[10].quaternion.clone();
 for(let i=0;i<42;i++){pose.z+=pose.speed/60;draw(pose)}
 assert.ok(bones[10].quaternion.angleTo(flex)>.05);
 pose.speed=0;
 for(let i=0;i<60;i++){pose.arrest=(i+1)/60;draw(pose)}
 for(const hand of [5,8])assert.ok(bones[hand].position.z>pose.z+.38);
 const position=new Vector3(),geometry=agent.geometry;
 for(let i=0;i<geometry.attributes.position.count;i++){
  agent.getVertexPosition(i,position);
  assert.ok(Number.isFinite(position.y)&&position.y>-.005&&position.y<1.88);
 }
 draw();
 assert.ok(driver.visible&&!agent.visible&&patrol.visible);
 display.dispose();
 assert.equal(scene.children.length,0);
});
