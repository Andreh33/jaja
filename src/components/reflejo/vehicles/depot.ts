import * as T from 'three';
import type {Ground} from '../ground';
import {Yard} from '../vega/puebla';
import {depot} from './depot-site';

export function towYard(scene:T.Scene,ground:Ground){
 const f=new Yard(),root=new T.Group();
 root.name='Vegas Bajas · Depósito municipal';root.position.set(depot.x,0,depot.z-5);
 const concrete=0xa7a192,blue=0x203550,paint=0xeee7d3,steel=0x788281,amber=0xf5b431;
 f.box(0,.009,-.2,19.5,.04,18.3,0x676968);
 for(const side of [-1,1]){
  f.box(side*9.65,.21,-.2,.18,.42,18.34,concrete);
  for(let i=0;i<10;i++){
   const z=-9.2+i*2;
   f.box(side*9.65,1.1,z,.082,2.18,.082,steel);
   if(i<9)for(let k=0;k<8;k++)f.box(side*9.65,1.29,z+k*.25,.022,1.8,.022,steel);
  }
  for(const y of [.53,2.08])f.box(side*9.65,y,-.2,.054,.044,18.34,steel);
  for(let i=0;i<4;i++)f.box(side*(3.92+i*1.13),.04,-1.48,.065,.016,5.25,i===0||i===3?paint:0x676968);
  f.box(side*5.61,.043,-4.05,3.43,.017,.09,paint);
  f.box(side*5.61,.112,-3.65,2.24,.15,.22,concrete);
  for(const n of [-1,1])f.box(side*5.61+n*.7,.19,-3.65,.36,.025,.23,amber);
 }
 f.box(0,1.1,-9.31,19.51,2.2,.165,concrete);
 f.box(0,1.32,-4.55,5.68,2.6,4.22,paint);
 for(let i=0;i<38;i++)f.box(-2.775+i*.15,1.28,-2.433,.048,2.53,.031,0xd7d3c7);
 f.box(0,1.64,-2.39,4.94,1.31,.1,blue);
 for(let i=0;i<4;i++)f.box(-1.805+i*1.206,1.65,-2.317,1.142,1.16,.05,0x59818c);
 f.box(0,.957,-2.29,5.13,.098,.36,steel);
 f.box(0,2.715,-4.49,6.45,.24,5.24,blue);
 f.box(0,2.612,-1.854,6.46,.071,.061,amber);
 for(let i=0;i<5;i++){
  f.box((i-2)*1.12,.47,-1.21,.098,.92,.106,amber);
  f.box((i-2)*1.12,.691,-1.21,.102,.136,.11,blue);
 }
 const detach=ground.fixtures([[0,-4.55,5.68,4.22,2.77],[0,-9.31,19.51,.165,2.2],
   [9.65,-.2,.18,18.34,2.18],[-9.65,-.2,.18,18.34,2.18],[0,-1.21,4.6,.12,.92]]
   .map(([x,z,w,d,h])=>({x:x+root.position.x,z:z+root.position.z,y:h/2,w,d,h,ry:0,color:'#314050',surface:'steel' as const,fixed:true})));
 const mesh=new T.Mesh(f.finish(),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88}));
 mesh.receiveShadow=true;root.add(mesh);
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=128;
 const ctx=sheet.getContext('2d')!;
 ctx.fillStyle='#192e42';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#f6d590';ctx.font='bold 43px sans-serif';ctx.textAlign='center';
 ctx.fillText('DEPÓSITO   /   MONTIJO',512,57);ctx.font='bold 27px sans-serif';ctx.fillStyle='#ffffff';ctx.fillText('INFORMACIÓN     ·     ENTREGA   P1   →',512,103);
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(5.4,.675),new T.MeshBasicMaterial({map}));
 board.position.set(0,2.88,-1.784);root.add(board);root.visible=false;scene.add(root);
 return {update(x:number,z:number){root.visible=(depot.x-x)**2+(depot.z-z)**2<270**2},
  dispose(){detach();root.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();board.geometry.dispose();board.material.dispose();map.dispose()}};
}
