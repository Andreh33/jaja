import * as T from 'three';
import type { figure } from '../figures';
import type { Service } from './shift';

export function uniformKit(camera:T.Camera){
  const coat=new T.Group(),cap=new T.Group(),load=new T.Group(),near=new T.Group();
  const cloth=new T.MeshStandardMaterial({roughness:.72});
  const shell=new T.MeshStandardMaterial({roughness:.31});
  const navy=new T.MeshStandardMaterial({color:'#162d45',roughness:.54});
  const tape=new T.MeshStandardMaterial({color:'#d7f0ef',metalness:.37,roughness:.34});
  const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,20,14),stick=new T.CylinderGeometry(.013,.018,.5,12);
  function add(root:T.Group,material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry=box){
    const part=new T.Mesh(geometry,material);
    part.position.set(x,y,z);part.scale.set(w,h,d);part.castShadow=true;root.add(part);return part;
  }
  add(coat,cloth,0,.112,0,.223,.23,.174,ball);
  add(coat,cloth,0,.014,0,.184,.128,.153,ball);
  add(coat,navy,0,.065,0,.205,.048,.17,ball);
  add(coat,tape,0,.089,0,.224,.018,.179,ball);
  for(const s of [-1,1]){
    add(coat,tape,s*.092,.19,.148,.029,.215,.012).rotation.z=s*.16;
    add(coat,navy,s*.079,.174,-.16,.093,.052,.025);
  }
  add(cap,shell,0,.042,0,.151,.146,.173,ball);
  add(cap,navy,0,.026,-.074,.146,.087,.157,ball);
  add(cap,tape,0,.065,-.151,.194,.009,.071);
  add(cap,navy,0,-.038,.033,.146,.077,.136,ball);
  const parcel=new T.Group(),baton=new T.Group();
  const paper=new T.MeshStandardMaterial({color:'#c58a52',roughness:.9});
  add(parcel,paper,0,0,0,.29,.164,.208);
  add(parcel,cloth,0,0,0,.038,.166,.21);
  add(parcel,tape,.078,.084,0,.082,.003,.119);
  for(let i=0;i<7;i++)add(parcel,navy,.052+i*.008,.086,0,i%3?.004:.002,.002,.058);
  add(baton,navy,0,.145,0,1,1,1,stick);
  add(baton,tape,0,.063,0,.023,.011,.023,ball);
  for(let i=0;i<5;i++)add(baton,navy,0,-.077+i*.023,0,.023,.014,.023,ball);
  camera.add(near);
  let frame:ReturnType<typeof figure>['frame']|undefined,role:Service|undefined;
  function update(model:ReturnType<typeof figure>,kind:Service|undefined,driving:boolean,first:boolean,swing:number){
    if(model.frame!==frame){
      frame=model.frame;frame.chest.add(coat);frame.head.add(cap);frame.arms[1].hand.add(load);
    }
    if(kind!==role){
      role=kind;
      cloth.color.set(kind==='correos'?'#ffcd15':kind==='guardia'?'#0c604a':'#2466af');
      shell.color.copy(cloth.color);
    }
    cap.visible=coat.visible=!!role;
    load.visible=!!role&&!driving&&!first;near.visible=!!role&&!driving&&first;
    if(!role||driving)return;
    const post=role==='correos',item=post?parcel:baton,root=first?near:load;
    if(item.parent!==root){load.clear();near.clear();root.add(item)}
    const arc=Math.sin(Math.PI*Math.min(1,swing/.32));
    if(first){
      root.position.set(post?.18:.24,post?-.23:-.24+arc*.065,post?-.51:-.43);
      root.rotation.set(post?.09:-.36-arc*1.41,post?-.17:0,post?0:.19+arc*.6);
    }else{
      root.position.set(.03,-.08,-.05);root.rotation.set(post?0:-1.6-arc*.9,0,0);
    }
  }
  return {update,dispose(){
    for(const node of [cap,coat,near,load])node.removeFromParent();
    for(const res of [cloth,shell,navy,tape,paper,box,ball,stick])res.dispose();
  }};
}
