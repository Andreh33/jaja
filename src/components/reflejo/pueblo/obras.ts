import * as T from 'three';
import {assembly,recycle} from '../pistas-formas';
import {figura} from './figura';
import {apoyo} from './apoyo';
import {gestures} from './gestos';
import type {Persona} from './sitios';
import type {Site} from './brigada';

const {sin,cos,PI}=Math;
const iron=0x46525a, zinc=0x999fa3, rubber=0x232b30, ivory=0xf5ebd7, gold=0xffac20;
type Parts=ReturnType<typeof assembly>;

function fence(a:Parts,x:number){
 const z=.655;
 for(const direction of [-1,1]){
  const u=x+.46*direction;
  a.box(u,.031,z,.102,.062,.357,rubber);
  a.bar([u,.048,z],[u,.88,z],.021,gold);
  a.bar([u,.879,z],[u,.901,z],.022,iron);
 }
 for(let i=0;i<8;i++){
  const u=x+(i-3.5)*.117;
  a.bar([u,.157,z],[u,.722,z],.011,gold,6);
 }
 for(const y of [.15,.714,.882])a.bar([x-.466,y,z],[x+.466,y,z],.018,gold);
 a.box(x,.8,z,.914,.138,.025,ivory);
 for(let i=0;i<5;i++){
  const stripe=new T.BoxGeometry(.091,.152,.029).rotateZ(.45);
  a.put(stripe,x+(i-2)*.174,.8,z,0xb42e27);
 }
}
function mixer(a:Parts){
 const x=.844,z=.006;
 for(const s of [-1,1]){
  const u=x+.323*s;
  a.bar([u,.114,z-.219],[u,.803,z],.026,iron);
  a.bar([u,.046,z+.236],[u,.803,z],.026,iron);
  a.bar([u-.029,.122,z-.219],[u+.029,.122,z-.219],.121,rubber,16);
  a.bar([u-.031,.122,z-.219],[u+.031,.122,z-.219],.071,zinc,12);
  a.bar([u-.038,.122,z-.219],[u+.038,.122,z-.219],.031,iron,10);
  a.bar([u,.795,z],[u,.982,z],.035,iron);
 }
 a.bar([x-.335,.122,z-.219],[x+.335,.122,z-.219],.026,iron);
 a.bar([x-.335,.04,z+.236],[x+.335,.04,z+.236],.025,iron);
 a.bar([x-.371,.942,z],[x+.371,.942,z],.041,iron);
 a.box(x+.405,.856,z,.157,.211,.253,gold);
 for(let i=0;i<5;i++)a.box(x+.408,.83+.02*i,z+.129,.107,.008,.006,rubber);
 const hand=x-.397;
 a.put(new T.TorusGeometry(.181,.012,6,20).rotateY(PI/2),hand,.94,z,iron);
 for(let i=0;i<3;i++){
  const w=i*2*PI/3;
  a.bar([hand,.94,z],[hand,.94+.177*cos(w),z+.177*sin(w)],.01,iron);
 }
 const b=assembly();
 b.bar([0,-.272,0],[0,-.116,0],.122,gold,24,.288);
 b.bar([0,-.116,0],[0,.13,0],.288,0xe68c14,24,.281);
 b.bar([0,.13,0],[0,.31,0],.281,gold,24,.173);
 b.bar([0,.31,0],[0,.312,0],.162,0x443b32,24);
 b.ring(0,.307,0,.172,.013,zinc);
 b.ring(0,.115,0,.285,.018,iron);
 b.ring(0,-.098,0,.283,.011,gold);
 for(let i=0;i<4;i++){
  const w=i*PI/2;
  b.bar([.281*sin(w),-.121,.281*cos(w)],[.281*sin(w),.095,.281*cos(w)],.017,0xfbaf36);
 }
 const axle=new T.Group(),drum=b.mesh('Cuba de amasado',.54,.18);
 axle.position.set(x,.94,z);axle.rotation.x=1.008;axle.add(drum);
 return {axle,drum};
}
function worker(kind:'mason'|'foreman',mobile:boolean){
 const mason=kind==='mason';
 const person:Persona={role:'pregunton',x:mason?.23:4.7,y:0,z:0,yaw:0};
 const human=figura(person,mobile,kind),step=gestures(person);
 const hand=assembly(),bones=human.skeleton.bones;
 if(mason){
  hand.bar([0,-.042,.042],[0,-.042,-.201],.015,0x805536,8);
  hand.box(0,-.042,-.176,.168,.044,.054,iron);
  hand.box(-.08,-.042,-.176,.023,.052,.059,zinc);
 }else{
  hand.box(.02,-.074,.042,.212,.025,.307,0x7a6046);
  hand.box(.02,-.06,.042,.201,.006,.272,ivory);
  hand.box(.02,-.057,-.09,.091,.006,.022,zinc);
 }
 bones[8].add(hand.mesh(mason?'Maceta de obra':'Parte de obra'));
 function animate(t:number,running:boolean){
  const gesture=step(t,mason?.28:-.3,20,false,false,true,false);
  const work=Number(running),beat=sin(5.36*t),strike=(.5+.5*beat)**2;
  gesture.lean=mason?work*(.7+.55*beat):.15;
  gesture.nod=mason?-.23-.19*strike:-.29+.17*cos(1.43*t);
  gesture.reach=0;
  human.pose(t,gesture,0);
  bones[6].rotation.x=mason?.8+work*(.52-.72*strike):.34;
  bones[7].rotation.x=mason?1.12-.43*strike*work:1.04;
  bones[8].rotation.x=mason?-.29:-.99;
  bones[8].rotation.z=mason?.79:.24;
  bones[3].rotation.x=mason?.48:running?.57+.28*cos(t*2.8):.24;
  bones[4].rotation.x=mason?.78:1.11;
  bones[3].rotation.z=mason?-.24:.27;
  human.root.rotation.y=mason?-.31+.076*work*beat:-2.34+.16*sin(.96*t);
 }
 return {...human,animate};
}

// A single, reusable worksite. Static roadside props share a single draw.
// The moving drum and both workers keep their local pivots inside the plot.
export function obras(scene:T.Scene,mobile:boolean){
 const root=new T.Group(),a=assembly();
 root.name='Brigada de obras · La Vega';root.visible=false;
 fence(a,-.736);fence(a,.649);
 const {axle,drum}=mixer(a);
 const mason=worker('mason',mobile),foreman=worker('foreman',mobile);
 mason.root.position.set(-.119,0,-.213);
 foreman.root.position.set(-.877,0,.098);
 for(let i=0;i<5;i++){
  a.box(-.928,.101,-.514+(i-2)*.069,.647,.022,.059,0xae8057);
 }
 for(const s of [-1,1])a.box(-.928+.231*s,.046,-.514,.081,.093,.341,0x986c40);
 for(let i=0;i<7;i++)for(let j=0;j<3;j++){
  const u=-.922+(j-1)*.201,v=.152+i*.079;
  a.box(u,v,-.511,.197,.075,.296,(i+j)%3===0?0xb85e3f:0xcb7653);
  for(let k=0;k<4;k++)a.box(u+(k-1.5)*.044,v,-.361,.03,.044,.006,0x773620);
 }
 const fixed=a.mesh('Vallas, palé de ladrillos y hormigonera',.63,.19);
 const shadows=apoyo([.844,0,.617,.469],[-.119,-.23,.36,.33],[-.87,.091,.36,.33],[-.92,-.49,.56,.339],
  [-.73,.65,.82,.22],[.64,.65,.82,.22]);
 root.add(fixed,shadows,axle,mason.root,foreman.root);scene.add(root);
 function update(site:Site,running:boolean,progress:number,clock:number){
  root.visible=true;
  root.position.set(site.x,site.y,site.z);
  root.rotation.y=site.yaw;
  root.scale.x=site.span;
  drum.rotation.y=progress*39;
  axle.rotation.x=1.008+.246*sin(progress*PI*4);
  mason.animate(clock,running);foreman.animate(clock,running);
 }
 function dispose(){
  mason.skeleton.dispose();foreman.skeleton.dispose();recycle(root);
 }
 return {update,hide(){root.visible=false},dispose};
}
