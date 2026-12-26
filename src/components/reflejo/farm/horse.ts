import * as T from 'three';
import type { Ground } from '../ground';
import { nameTag } from '../casa/tag';
import { blankets } from './state';
import { hoofCycle, type MountPosition } from './motion';

const {sin,cos,min,max,hypot,PI}=Math;
const {clamp,smoothstep,damp}=T.MathUtils;
const tau=2*PI;
type Ring = [along:number,center:number,width:number,depth:number,offset?:number];
type Vector = [number,number,number];
const black='#1e1918', leather='#513223',brass='#ddb87d',ivory='#fff1d2';

// One indexed, vertex-coloured mesh per moving mass. Rings run along Z
// for the barrel and along Y for the poll, muzzle, neck and ears.
function sculpt(material:T.Material,compact:boolean) {
  const pos:number[]=[],colors:number[]=[],faces:number[]=[];
  const point=new T.Vector3(),rot=new T.Euler();
  function profile(rings:Ring[],tint:string,upright=false,sides=compact?10:16,transform?:(p:T.Vector3)=>void) {
    const color=new T.Color(tint),start=pos.length/3;
    rings.forEach(([along,center,width,depth,offset=0],n)=>{
      for(let j=0;j<sides;j++){
        const a=tau*j/sides,x=offset+width*cos(a);
        if(upright)point.set(x,along,center-depth*sin(a));
        else point.set(x,center+depth*sin(a),along);
        transform?.(point);
        pos.push(point.x,point.y,point.z);
        const shade=.91+.085*sin(a);
        colors.push(color.r*shade,color.g*shade,color.b*shade);
        if(!n)continue;
        const i=start+n*sides+j,k=start+n*sides+(j+1)%sides;
        faces.push(i-sides,k-sides,i,k-sides,k,i);
      }
    });
  }
  function oval(tint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0) {
    rot.set(rx,0,rz);
    const rings:Ring[]=[];
    for(let i=0;i<7;i++){
      const a=i/6*PI;
      rings.push([-d*cos(a),0,w*sin(a),h*sin(a)]);
    }
    profile(rings,tint,false,compact?7:10,p=>{p.applyEuler(rot);p.x+=x;p.y+=y;p.z+=z;});
  }
  function cord(tint:string,a:Vector,b:Vector,r:number) {
    const [x,y,z]=a,[u,v,w]=b;
    const axis=new T.Vector3(u-x,v-y,w-z),length=axis.length();
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis.normalize());
    profile([[0,0,r,r],[length,0,r,r]],tint,false,6,p=>{p.applyQuaternion(q);p.x+=x;p.y+=y;p.z+=z;});
  }
  function finish() {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(faces);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,material);
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
  return {profile,oval,cord,finish};
}

export type HorseLook = {breed:number;name:string;blanket:number;brushed:boolean};
export type HorsePose = MountPosition & {speed:number;mounted:boolean;graze:number;turn:number};
export function horse(look:HorseLook,compact:boolean) {
  const root=new T.Group();
  root.name='Vegas Bajas · '+look.name;
  const bay=look.breed===1;
  const coat=bay?'#af5933':'#bcb9af',shade=bay?'#864126':'#81838a';
  const nose=bay?'#673121':'#3e4148', hair=bay?'#56281c':'#efe7d5', mane=bay?'#7b371f':'#c6c1b6';
  const fabric=blankets[look.blanket]??blankets[0];
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:.012});
  const mass=sculpt(finish,compact);
  mass.profile([[-.83,1.22,.002,.001],[-.784,1.23,.145,.22],[-.69,1.23,.225,.312],[-.54,1.23,.291,.36],
    [-.4,1.21,.305,.382],[-.24,1.19,.309,.359],[-.07,1.187,.335,.325],[.125,1.196,.345,.328],
    [.3,1.231,.311,.319],[.42,1.26,.303,.324],[.56,1.285,.321,.315],[.692,1.27,.302,.288],
    [.821,1.263,.239,.221],[.891,1.259,.125,.14],[.92,1.25,0,0]],coat);
  for(const s of [-1,1]) {
    mass.oval(coat,.19*s,1.215,.586,.172,.322,.279,-.19);
    mass.oval(coat,.157*s,1.202,-.521,.142,.318,.24,.31);
    if(!look.brushed)for(let j=0;j<7;j++){
      const t=j*2.47;
      mass.oval(j%2?'#7b5839':'#65472c',.327*s,1.126+.049*sin(t),.586+.089*cos(t),.027,.049,.044);
    }
    // Shaped saddle blanket, piped edge and leather fender.
    mass.oval(fabric,.281*s,1.343,.037,.065,.201,.365,0,-s*.156);
    mass.oval(brass,.303*s,1.347,.037,.052,.186,.344,0,-s*.156);
    mass.oval(fabric,.313*s,1.36,.037,.049,.177,.339,0,-s*.156);
    mass.oval(leather,.327*s,1.348,-.123,.046,.179,.147,.31);
    mass.cord(leather,[.313*s,1.405,-.134],[.386*s,.919,-.075],.018);
    mass.cord(brass,[.386*s,.946,-.075],[.386*s,.864,-.168],.011);
    mass.cord(brass,[.386*s,.946,-.075],[.386*s,.864,.013],.011);
    mass.cord(brass,[.386*s,.864,-.168],[.386*s,.864,.013],.012);
  }
  mass.oval(leather,0,1.517,.007,.255,.073,.331);
  mass.oval('#39251d',0,1.552,.217,.22,.102,.127,-.19);
  mass.oval('#694431',0,1.576,-.217,.166,.057,.086,.18);
  const torso=mass.finish();
  // Dapples are variations in the coat, flush with the hindquarters.
  if(!bay){
    const position=torso.geometry.getAttribute('position'),tint=torso.geometry.getAttribute('color');
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(z<.38||Math.abs(x)<.23||y<.93)continue;
      const light=.88+.16*sin(z*31+x*11)*cos(y*37-z*19);
      tint.setXYZ(i,tint.getX(i)*light,tint.getY(i)*light,tint.getZ(i)*light);
    }
  }
  root.add(torso);

  const n=sculpt(finish,compact);
  // Pivot at the withers. Negative Z is the avatar's forward axis.
  n.profile([[-.276,-.035,.112,.155],[-.127,.012,.235,.316],[.04,-.033,.247,.346],[.227,-.128,.193,.318],
    [.365,-.227,.153,.258],[.514,-.325,.123,.216],[.635,-.432,.107,.166],[.696,-.476,.052,.094],[.724,-.502,.001,.001]],coat,true);
  n.profile([[.16,.172,.01,.01],[.28,.116,.067,.08],[.438,-.015,.064,.083],[.565,-.162,.059,.089],
    [.684,-.319,.043,.115],[.735,-.451,.032,.066],[.74,-.506,.001,.001]],hair,true);
  for(let i=0;i<13;i++){
    const t=i/12;
    n.oval(i%3?hair:mane,.084,.625-.439*t,-.463+.635*t,.042,.118,.074,.53,-.37);
  }
  // Rounded jaw and tapered bridge, a darker soft muzzle and a blaze on Canelo.
  n.profile([[-1.064,.196,.001,.001],[-1.041,.205,.083,.061],[-.983,.232,.123,.112],
    [-.922,.304,.125,.137],[-.843,.41,.122,.129],[-.748,.494,.151,.184],[-.64,.52,.176,.208],
    [-.53,.55,.16,.172],[-.416,.563,.082,.084],[-.389,.56,.001,.001]],coat);
  n.oval(nose,0,.225,-.986,.135,.112,.118,-.58);
  n.oval('#3d2523',0,.159,-.956,.109,.039,.096,-.47);
  n.oval(nose,0,.154,-.94,.104,.048,.095,-.47);
  if(bay) {
    n.oval(ivory,0,.548,-.786,.041,.219,.04,.717);
    n.oval(ivory,0,.377,-.934,.029,.139,.032,.683);
    n.oval(ivory,0,.673,-.673,.062,.047,.068,.62);
  }
  for(const s of [-1,1]){
    n.oval(coat,.094*s,.429,-.647,.083,.129,.143,-.11);
    n.oval(black,.152*s,.513,-.741,.024,.036,.043,-.3);
    n.oval('#c6bad0',.173*s,.524,-.752,.007,.009,.007);
    n.oval(black,.098*s,.239,-1.053,.023,.032,.021,-.51);
    n.profile([[.621,-.548,.024,.021,.079*s],[.74,-.542,.049,.063,.099*s],
      [.83,-.547,.035,.037,.116*s],[.91,-.586,0,0,.126*s]],coat,true,9);
    n.oval(shade,.111*s,.797,-.585,.023,.074,.021,-.094,-s*.148);
    n.cord(leather,[.133*s,.288,-.926],[.182*s,.423,-.624],.014);
    n.cord(leather,[.182*s,.423,-.624],[.116*s,.715,-.51],.016);
    n.oval(brass,.137*s,.285,-.939,.023,.033,.031);
    n.oval(brass,.184*s,.427,-.622,.017,.024,.022);
    n.cord(leather,[.133*s,.288,-.926],[0,.415,-.947],.015);
    n.cord(leather,[.133*s,.288,-.926],[0,.179,-.837],.014);
    n.cord(leather,[.137*s,.285,-.939],[.242*s,.158,-.389],.009);
    n.cord(leather,[.242*s,.158,-.389],[.134*s,.426,.062],.008);
  }
  const neck=n.finish();
  neck.position.set(0,1.325,-.455);
  torso.add(neck);
  const t=sculpt(finish,compact);
  for(let i=0;i<8;i++){
    const x=sin(i*2.39)*.047,z=cos(i*2.39)*.042;
    t.profile([[-1.155,.347+z,.004,.004,x*1.61],[-1.08+.042*i,.319+z,.024,.039,x*1.57],
      [-.67,.223+z,.047,.05,x*1.32],[-.29,.188+z,.046,.066,x],[-.161,.148+z,.036,.064,x],
      [-.063,.073,.053,.09,x],[.022,0,.033,.056,x*.46]],i%2?mane:hair,true,7);
  }
  const tail=t.finish();
  tail.position.set(0,1.432,.796);
  torso.add(tail);
  const limbs=new T.InstancedMesh(new T.SphereGeometry(1,compact?7:10,7),new T.MeshStandardMaterial({roughness:.83}),40);
  limbs.castShadow=limbs.receiveShadow=true;
  limbs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  limbs.frustumCulled=false;
  root.add(limbs);
  const shadows=new T.InstancedMesh(new T.SphereGeometry(1,10,5),new T.MeshBasicMaterial({transparent:true,opacity:.27,color:'#2a1812',depthWrite:false}),5);
  shadows.frustumCulled=false;
  root.add(shadows);
  const stamp=new T.Object3D(),rgb=new T.Color(),up=new T.Vector3(0,1,0),dir=new T.Vector3();
  const hip=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3(),sole=new T.Vector3();
  const scratch=new T.Vector3(),axis=new T.Vector3();
  let idx=0;
  function segment(a:T.Vector3,b:T.Vector3,w:number,d:number,tint:string,overlap:number) {
    dir.subVectors(a,b);
    stamp.position.copy(a).lerp(b,.5);
    stamp.scale.set(w,dir.length()*.5+overlap,d);
    stamp.quaternion.setFromUnitVectors(up,dir.normalize());
    stamp.updateMatrix();
    limbs.setMatrixAt(idx,stamp.matrix);limbs.setColorAt(idx++,rgb.set(tint));
  }
  function spot(j:number,x:number,y:number,z:number,width:number,depth:number,alpha:number) {
    stamp.position.set(x,y+.017,z);stamp.scale.set(width*alpha,.008,depth*alpha);
    stamp.quaternion.identity();stamp.updateMatrix();
    shadows.setMatrixAt(j,stamp.matrix);
  }
  const feet=Array.from({length:4},()=>({x:0,z:0,planted:false,step:0}));
  let phase=0,weight=0,dip=0,bob=0,tilt=0,previousX=Infinity,previousZ=Infinity;
  const tag=new T.Group();
  root.add(tag);
  const freeTag=nameTag(tag,look.name,2.4);
  function update(ground:Ground,at:HorsePose,dt:number,time:number,contact?:(i:number)=>void) {
    const {x,y,z,yaw,speed}=at,s=sin(yaw),c=cos(yaw);
    root.position.set(x,y,z);root.rotation.y=yaw;
    tag.visible=!at.mounted;
    const gait=hoofCycle(speed),moving=speed>.065;
    const jump=hypot(x-previousX,z-previousZ)>.95;
    previousX=x;previousZ=z;
    const rate=gait.rate*(bay?.977:1.04)*clamp(speed/1.3,.57,1.2);
    weight=damp(weight,moving?1:0,10,dt);
    if(moving)phase=(phase+dt*rate)%1;
    const beat=phase*tau;
    const stride=clamp(speed/Math.max(.5,rate)*gait.support,.02,1.02);
    const upstroke=speed<2.55?.024*sin(2*beat):speed<5.55?-.047*cos(2*beat):-.071*sin(beat-.4);
    bob=upstroke*weight+.006*cos(time*2.1);
    tilt=(speed>5.55?.073:.032)*sin(beat)*weight;
    torso.position.y=bob;
    torso.rotation.z=clamp(at.turn,-1,1)*-.021*weight+.008*sin(beat)*weight;
    dip=damp(dip,at.mounted?0:at.graze,2.79,dt);
    neck.rotation.x=tilt-.975*dip+.022*sin(time*1.35);
    neck.rotation.y=sin(time*.61)*.049+at.turn*.161;
    tail.rotation.x=-.089-.23*weight-.061*cos(beat);
    tail.rotation.z=.09*sin(time*2.8)+.234*Math.pow(max(0,sin(time*1.7)),6);
    spot(0,0,0,0,.456,1.17,1);
    idx=0;
    for(let i=0;i<4;i++){
      const foot=feet[i],front=i%2===1,side=i<2?-1:1;
      const t=(phase+1-gait.offset[i])%1,plant=t<gait.support;
      const swinging=clamp((t-gait.support)/(1-gait.support),0,1);
      const reach=plant?(t/gait.support-.5):(.5-smoothstep(swinging,0,1));
      const hx=side*(front?.175:.184),hz=front?-.502:.542;
      const initial=hz+(front?-.021:.055)+side*.037;
      let fx=hx,fz=initial+reach*stride*weight;
      // A stance hoof remains at its world contact while the pelvis moves.
      // Reset the anchor after a teleport or a sharp turn, never stretch it.
      if(moving&&plant&&foot.planted&&!jump) {
        const a=(foot.x-x)*c-(foot.z-z)*s,b=(foot.x-x)*s+(foot.z-z)*c;
        fx=clamp(a,hx-.154,hx+.154);
        fz=clamp(b,initial-.56,initial+.56);
      } else {
        foot.x=x+fx*c+fz*s;foot.z=z-fx*s+fz*c;
        if(moving&&plant&&!foot.planted&&!jump&&time-foot.step>.165) {contact?.(i);foot.step=time;}
      }
      foot.planted=moving&&plant;
      const floor=clamp(ground.footHeight(x+fx*c+fz*s,z-fx*s+fz*c,y)-y,-.22,.22);
      const height=gait.lift*sin(PI*swinging)*weight;
      sole.set(fx,floor+.075+height,fz);
      hip.set(hx,1.171+bob,hz);
      ankle.set(fx,floor+.195+height,fz+.048);
      // The front knee folds towards the muzzle. The hock folds back.
      axis.subVectors(ankle,hip);
      const fold=Math.sqrt(max(.002,.522**2-axis.lengthSq()*.25));
      const bend=fold*(front?.19+.75*weight:.71+.25*weight);
      knee.copy(hip).lerp(ankle,.5);
      scratch.set(0,axis.z, -axis.y).normalize().multiplyScalar((front?1:-1)*bend);
      knee.add(scratch);knee.x+=side*.014;
      const sock=bay&&i===0?ivory:shade;
      const joint=scratch.copy(hip).lerp(knee,.76);
      segment(hip,joint,front?.111:.131,front?.126:.165,coat,.153);
      segment(hip,knee,.077,.081,coat,.051);
      segment(knee,knee,.071,.068,shade,.077);
      segment(knee,ankle,.049,.055,sock,.047);
      segment(ankle,ankle,.056,.055,sock,.062);
      segment(ankle,sole,.045,.045,sock,.038);
      segment(sole,sole,.078,.099,'#383532',.073);
      spot(i+1,fx,floor,fz,.143,.169,1-min(.85,height*3.1));
    }
    limbs.count=idx;
    limbs.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
    if(limbs.instanceColor)limbs.instanceColor.needsUpdate=true;
    return bob;
  }
  function dispose() {
    root.removeFromParent();freeTag?.();
    for(const mesh of [torso,neck,tail])mesh.geometry.dispose();
    finish.dispose();
    for(const mesh of [limbs,shadows]){mesh.dispose();mesh.geometry.dispose();(mesh.material as T.Material).dispose();}
  }
  return {root,update,dispose};
}
