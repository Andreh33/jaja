import * as T from 'three';
import {montijoCentre} from './vega/montijo-palms';
import {assembly} from './pistas-formas';

const {sin,cos,PI}=Math;
const [mx,mz]=montijoCentre;
const angle=-Math.atan2(12.96,1.97);
const spacing=2.86;
// In the local frontage frame of puebla.ts, 2.45 m from the café windows.
export const casino={x:2722.25+30.701+2.45*sin(angle)-1.17*cos(angle),
 z:876.75-10.591+2.45*cos(angle)+1.17*sin(angle),yaw:angle};
export const top=.861;
type Seat={x:number;y:number;z:number;yaw:number;pitch:number;cx:number;cz:number;name:string};
export const seats:Seat[]=[];
function pair(cx:number,cz:number,yaw:number,name:string){
 for(const d of [-1,1]){
  seats.push({x:cx+d*.705*sin(yaw),z:cz+d*.705*cos(yaw),y:1.291,
   yaw:yaw+(d===1?0:PI),pitch:-.39,cx,cz,name});
 }
}
for(const i of [-1,0,1])pair(casino.x+i*spacing*cos(angle),casino.z-i*spacing*sin(angle),angle,'Café Bar El Casino');
// Existing twin tables under each umbrella of montijo.ts.
function umbrella(x:number,z:number,yaw:number,name='Terraza de la plaza'){
 for(const k of [-1,1])pair(mx+x+k*.702*cos(yaw),mz+z-k*.702*sin(yaw),yaw,name);
}
for(let i=0;i<4;i++){
 umbrella(3.21+3.269*i,20.204,.014);
 umbrella(-30.8+1.77*i,-7.278+2.811*i,.564,'Nuevo Plaza');
 umbrella(25.239+.344*i,-20.408+3.411*i,1.672);
}
export function cafe(mobile:boolean){
 const f=assembly(),enamel=0x1d544d,brass=0xc58b49,oak=0xb36a38,stone=0xffeed3;
 const n=mobile?18:32;
 for(const i of [-1,0,1]){
  const x=i*spacing;
  f.bar([x,.061,0],[x,.114,0],.212,enamel,n,.146);
  f.bar([x,.097,0],[x,.807,0],.043,enamel,10);
  f.bar([x,.806,0],[x,.839,0],.403,enamel,n);
  f.bar([x,.839,0],[x,top,0],.392,stone,n);
  f.ring(x,.821,0,.402,.0055,brass,n);
  for(const s of [-1,1]){
   const z=s*.706;
   f.bar([x,.483,z],[x,.519,z],.234,enamel,n);
   f.bar([x,.519,z],[x,.533,z],.212,oak,n);
   f.ring(x,.274,z,.193,.011,enamel,n);
   for(const k of [-1,1]){
    f.bar([x+.175*k,.048,z-.15*s],[x+.15*k,.51,z-.13*s],.015,enamel);
    f.bar([x+.175*k,.048,z+.15*s],[x+.18*k,.895,z+.174*s],.016,enamel);
    f.bar([x+.173*k,.861,z+.172*s],[x+.173*k,.887,z+.172*s],.021,brass);
   }
   for(let j=0;j<3;j++){
    const h=.729+.066*j;
    for(let k=-2;k<2;k++){
     const a=k*.106,b=a+.106;
     f.bar([x+a,h,z+s*(.217-1.11*a*a)],[x+b,h,z+s*(.217-1.11*b*b)],.029,j===2?oak:0x9a512d,8);
    }
   }
  }
 }
 const mesh=f.mesh('Café Bar El Casino · hierro y castaño',.471,.124);
 mesh.position.set(casino.x,0,casino.z);mesh.rotation.y=angle;
 mesh.castShadow=!mobile;
 return mesh;
}

export const drinks=[
 {name:'Limonada',color:0xffdb51,fruit:0xe1b614},
 {name:'Zumo de naranja',color:0xff831d,fruit:0xfe740c},
 {name:'Té de frutos rojos',color:0xa62240,fruit:0xea5d41},
 {name:'Agua con lima',color:0x9bdade,fruit:0x81be21},
];

export function service(mobile:boolean){
 const root=new T.Group(),glass=new T.Group();
 const f=assembly(),r=assembly(),n=mobile?22:34;
 f.box(-.11,.0015,.07,.111,.002,.147,0xfffcf4);
 for(const a of [-1,1])f.box(-.11,.003,.07+a*.057,.111,.0008,.004,0x458881);
 for(const [w,y,col] of [[.067,.003,0x384d49],[.063,.004,0xe3cb9c],[.054,.005,0x2d8076]]){
  f.bar([.095,y-.002,.091],[.095,y,.091],w,col,n);
 }
 f.ring(.095,.005,.091,.047,.001,0xe3cb9c,n);
 root.add(f.mesh('Servilleta y posavasos'));
 const shell=new T.LatheGeometry([[.001,0],[.034,0],[.037,.005],[.04,.144],[.037,.144],[.034,.009],[.001,.009]]
  .map(([x,y])=>new T.Vector2(x,y)),n);
 const crystal=new T.Mesh(shell,new T.MeshStandardMaterial({roughness:.096,color:0xbbf6ff,transparent:true,
  opacity:.21,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}));
 crystal.name='Cristal soplado';glass.add(crystal);
 r.ring(0,.144,0,.0385,.00155,0xd2f5ee,n);
 r.ring(0,.0057,0,.036,.00191,0x93bcc2,n);
 for(let i=0;i<3;i++){
  const a=.31+i*2.39;
  r.bar([.0369*cos(a),.024,.0369*sin(a)],[.0398*cos(a),.134,.0398*sin(a)],.00052,0xfffdf4,4);
 }
 glass.add(r.mesh('Borde pulido',.122,.18));
 const fluid=new T.Mesh(new T.CylinderGeometry(.035,.033,.116,n).translate(0,.058,0),
  new T.MeshStandardMaterial({roughness:.158}));
 fluid.name='Bebida';fluid.position.y=.009;glass.add(fluid);
 const wedge=new T.Mesh(new T.CylinderGeometry(.026,.026,.008,n).rotateX(PI/2),
  new T.MeshStandardMaterial({roughness:.518}));
 wedge.position.set(-.031,.137,.005);wedge.rotation.set(-.23,-.52,.083);
 const pulp=assembly();
 pulp.bar([0,0,.0041],[0,0,.0046],.021,0xffe6a4,n);
 for(let i=0;i<9;i++){
  const a=i*PI*2/9;
  pulp.bar([0,0,.005],[.021*sin(a),.021*cos(a),.005],.00061,0xfffaf1,4);
 }
 wedge.add(pulp.mesh('Gajos de fruta'));glass.add(wedge);
 const ice=assembly();
 for(let i=0;i<3;i++){
  const a=2.094*i;
  ice.put(new T.BoxGeometry(.019,.017,.021).rotateY(a).rotateZ(.292*i),.017*cos(a),-.004,.017*sin(a),0xd9f4f3);
 }
 for(const side of [-1,1])ice.put(new T.SphereGeometry(1,8,5).scale(.009,.002,.017).rotateX(-.72).rotateY(.836*side),side*.009,.011,-.012,0x67a541);
 const garnish=ice.mesh('Hielo y hierbabuena',.275,.011);
 glass.add(garnish);root.add(glass);
 function select(k:number){
  const d=drinks[k];wedge.material.color.setHex(d.fruit);
  fluid.material.color.setHex(d.color);
  fluid.material.transparent=true;fluid.material.opacity=k===3?.59:.952;
  fluid.material.depthWrite=false;fluid.renderOrder=1;crystal.renderOrder=2;
 }
 function pose(time:number,fill:number,u:number,yaw:number,pitch:number){
  fluid.visible=fill>.002;fluid.scale.y=Math.max(.001,fill);
  garnish.position.y=.018+fill*.107+.0016*sin(3.33*time);
  garnish.rotation.y=.136*sin(2.42*time);
  const tilt=u*(.563+.681*(1-fill)+.025*sin(9.9*time));
  glass.rotation.set(tilt,0,-.088*u);
  const reach=.166+.144*sin(tilt);
  glass.position.set(.095-.069*u+.06*sin(PI*u)-u*reach*sin(yaw),
   .006+u*(1.291-top-.072-.144*cos(tilt)+.156*sin(pitch+.39))+.044*sin(PI*u),
   .091+u*(.705-reach*cos(yaw)-.091));
  glass.rotation.order='YXZ';glass.rotation.y=Math.atan2(sin(yaw),cos(yaw))*u;
 }
 return {root,select,pose};
}
