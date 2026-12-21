import * as T from 'three';
import { bones } from './rig';

type Swatch=readonly [number,number];
type Row=[number,number,number,number?,number?];
const drills:Swatch=[0x697956,1],blouse:Swatch=[0x405344,1],cover:Swatch=[0x737247,1],
 olive:Swatch=[0x484f32,2],web:Swatch=[0x8c885c,2],dark:Swatch=[0x202723,2],welt:Swatch=[0x30332b,2],
 armour:Swatch=[0x394737,3],steel:Swatch=[0x3f4544,3],rail:Swatch=[0x151b1b,3],
 chrome:Swatch=[0x8a928d,3],impact:Swatch=[0xd59f39,3],lens:Swatch=[0x593720,4],
 signal:Swatch=[0xff7139,5],trim:Swatch=[0xccc6a4,2],
 blaze:Swatch=[0xffcd6e,6],black:Swatch=[0x111618,2],bezel:Swatch=[0x394239,3];
const {sin,cos,PI}=Math;
const H=PI*.5;

export function pattern(kind:0|1|2,mobile:boolean){
 const heavy=kind===2,light=kind===1;
 const cloth=heavy?blouse:light?cover:drills;
 const peripheral=heavy?.044:light?-.011:0;
 const chest=heavy?.228:light?.18:.201;
 const xyz:number[]=[],triangles:number[]=[],normal:number[]=[],uv:number[]=[],col:number[]=[],bone:number[]=[],finish:number[]=[];
 const colour=new T.Color(),matrix=new T.Matrix4(),euler=new T.Euler();
 const P=new T.Vector3(),N=new T.Vector3();
 let group:number=0;
 function add(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,ink:Swatch,a=0,b=0,c=0){
  const pos=g.getAttribute('position'),ns=g.getAttribute('normal'),tex=g.getAttribute('uv');
  matrix.makeRotationFromEuler(euler.set(a,b,c)).setPosition(x,y,z);
  colour.setHex(ink[0]);
  const start=xyz.length/3;
  for(let i=0;i<pos.count;i++){
   P.set(pos.getX(i)*w,pos.getY(i)*h,pos.getZ(i)*d).applyMatrix4(matrix);
   N.set(ns.getX(i)/w,ns.getY(i)/h,ns.getZ(i)/d).transformDirection(matrix);
   xyz.push(P.x,P.y,P.z);
   normal.push(N.x,N.y,N.z);
   uv.push(tex?.getX(i)??0,tex?.getY(i)??0);
   col.push(colour.r,colour.g,colour.b);bone.push(group);finish.push(ink[1]);
  }
  if(g.index)for(let i=0;i<g.index.count;i++)triangles.push(start+g.index.getX(i));
  else for(let i=0;i<pos.count;i++)triangles.push(start+i);
 }
 const cube=new T.BoxGeometry();
 const ball=new T.SphereGeometry(.5,mobile?6:9,mobile?4:6);
 const barrel=new T.CylinderGeometry(.5,.5,1,mobile?6:9);
 function pad(x:number,y:number,z:number,w:number,h:number,d:number,ink:Swatch,a=0,b=0,c=0){
  add(cube,x,y,z,w,h,d,ink,a,b,c);
 }
 function oval(x:number,y:number,z:number,w:number,h:number,d:number,ink:Swatch,a=0,b=0,c=0){
  add(ball,x,y,z,w,h,d,ink,a,b,c);
 }
 function rod(x:number,y:number,z:number,width:number,h:number,ink:Swatch,a=0,b=0,c=0){
  add(barrel,x,y,z,width,h,width,ink,a,b,c);
 }
 const power=(u:number,e:number)=>Math.sign(u)*Math.abs(u)**e;
 function loft(x:number,y:number,z:number,rows:Row[],ink:Swatch,edge=.717,n=mobile?8:12){
  const v:number[]=[],indices:number[]=[];
  for(const [h,w,d,s=0,t=0] of rows){
   const f=v.length/3;
   for(let j=0;j<n;j++){
    const a=PI*2*(j+.5)/n;
    v.push(s+w*power(sin(a),edge),h,t+d*power(cos(a),edge));
    if(f>0){
     const u=f+j,l=f+(j+1)%n;
     indices.push(u-n,l-n,l,u-n,l,u);
    }
   }
  }
  const last=v.length/3-n;
  for(let j=2;j<n;j++)indices.push(0,j,j-1,last,last+j-1,last+j);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setIndex(indices);g.computeVertexNormals();
  add(g,x,y,z,1,1,1,ink);g.dispose();
 }

 // Load-bearing belt, harness and overlapping ballistic plates.
 group=bones.root;
 loft(0,0,.009,[[-.128,.128,.071],[-.072,.166,.113],[.038,.169,.118],[.134,.136,.104]],cloth);
 loft(0,0,.009,[[.045,.169,.116],[.053,.183,.126],[.117,.181,.126],[.128,.166,.12]],dark,.649);
 pad(0,.081,-.125,.074,.053,.021,chrome);
 for(const k of [-1,1]){
  pad(k*.162,.054,.03,.096,.135,.111,olive,0,0,k*.037);
  pad(k*.165,.092,.03,.101,.054,.119,web,0,0,k*.037);
 }
 group=bones.chest;
 loft(0,0,.003,[[.016,.134,.119],[.143,.161,.113],[.323,.189,.139],[.446,chest,.133],[.489,chest*.872,.117],[.533,.081,.087]],cloth,.89);
 const shell=heavy?.16:.131;
 loft(0,0,-.013,[[.12,chest*.834,shell*.82],[.171,chest*.863,shell],[.419,chest,shell],
  [.479,chest*.772,shell*.866],[.493,.126,.112]],armour,.481);
 const front=-shell-.011;
 pad(0,.355,front,.32,.174,.031,olive,-.076);
 for(const k of [-1,1]){
  pad(k*.136,.429,front+.011,.063,.193,.041,web,-.088,0,k*.169);
  pad(k*.148,.454,front-.01,.058,.047,.034,rail);
  pad(k*.133,.489,-.027,.073,.043,.249,olive,.053,0,k*.176);
  if(!mobile)pad(k*.142,.456,front-.031,.021,.017,.007,chrome);
 }
 for(let j=0;j<3;j++){
  const x=.091*(j-1);
  pad(x,.222,front-.018,.084,.144,.069,welt,-.08);
  pad(x,.248,front-.019,.082,.041,.087,olive,-.08);
  pad(x,.216,front-.054,.023,.121,.011,web,-.08);
  if(!mobile)rod(x,.211,front-.066,.011,.007,steel,H);
 }
 for(let j=0;j<3;j++)pad(0,.31+j*.034,front-.019,.221,.016,.017,dark,-.079);
 pad(-.076,.374,front-.041,.076,.036,.014,welt);
 pad(-.076,.374,front-.05,.056,.012,.008,signal);
 // Soft collar joins helmet and shoulder line under head motion.
 loft(0,.512,0,[[-.059,.132,.093],[-.009,.111,.111],[.027,.126,.117],[.051,.105,.094],[.087,.076,.078]],light?web:welt);
 rod(0,.566,0,.146,.119,dark);
 if(heavy){
  for(const k of [-1,1]){
   pad(k*.161,.318,-.131,.071,.237,.073,armour,-.211,0,-k*.081);
   pad(k*.131,.437,-.148,.074,.027,.049,impact,-.071);
   rod(k*.123,.373,.192,.1,.326,dark);
   pad(k*.127,.333,.222,.084,.039,.088,impact);
  }
  pad(0,.497,.015,.433,.076,.192,bezel);
 }
 group=bones.sling;
 const packWidth=light?.21:heavy?.336:.286;
 loft(0,0,.082,[[-.118,packWidth*.38,.05],[-.086,packWidth*.5,.087],[.19,packWidth*.5,.09],[.249,packWidth*.4,.074]],olive,.382);
 pad(0,.133,.154,packWidth*.886,.17,.069,blouse);
 for(const k of [-1,1]){
  pad(k*.276*packWidth,.059,.178,.028,.311,.024,dark);
  pad(k*.276*packWidth,.034,.189,.036,.047,.017,chrome);
 }
 if(!light)rod(.112,.328,.119,.008,.38,black,0,0,-.058);

 // Full-face helmet with an arched amber visor, brow rail and ear cups.
 group=bones.head;
 loft(0,-.033,0,[[-.123,.067,.053,0,-.024],[-.094,.088,.087,0,-.028],
  [-.019,.107,.115,0,-.002],[.066,.118,.123],[.128,.088,.08]],dark,.864);
 loft(0,.03,.004,[[-.057,.132,.143],[-.033,.143,.151],[.029,.146,.149],
  [.087,.129,.14],[.134,.078,.099],[.145,.037,.05]],light?olive:armour,.762);
 loft(0,0,0,[[-.014,.14,.151],[.005,.148,.156],[.021,.148,.157],[.031,.137,.15]],bezel,.658);
 const visor=heavy?.137:.115;
 loft(0,-.014,-.067,[[-.056,.072,.062,0,-.012],[-.033,visor,.088],
  [.021,visor+.006,.091],[.034,.095,.082]],rail,.53);
 loft(0,-.015,-.076,[[-.042,.073,.061,0,-.01],[-.021,visor-.009,.09],
  [.011,visor,.092],[.024,.088,.083]],lens,.62);
 pad(0,-.003,-.166,.149,.007,.003,signal);
 pad(0,.051,-.144,.063,.071,.03,steel,-.219);
 pad(0,.048,-.161,.04,.027,.02,black,-.219);
 for(const k of [-1,1]){
  rod(k*.128,-.023,.008,.106,.045,steel,0,0,H);
  rod(k*.151,-.022,.008,.073,.017,dark,0,0,H);
  pad(k*.133,.031,.011,.021,.026,.13,welt);
  pad(k*.074,-.096,-.09,.043,.063,.066,olive,.11,k*.32);
  pad(k*.114,.077,.056,.013,.018,.062,impact,0,0,k*.342);
 }
 pad(0,-.097,-.119,.097,.076,.045,black,.129);
 for(let i=0;i<3;i++)pad(0,-.113+i*.018,-.146,.074,.006,.009,steel);
 if(heavy){
  pad(0,.038,-.131,.286,.031,.109,armour,.14);
  for(const k of [-1,1])rod(k*.087,-.098,-.131,.072,.064,rail,H);
 }else if(light){
  pad(0,.024,-.122,.273,.014,.194,web,.156);
  pad(0,.081,-.139,.089,.03,.028,signal);
 }

 // Limb geometry is authored down its own +Y axis. The pose solver maps
 // each segment to the two measured joint positions, including strafe.
 for(let i=0;i<2;i++){
  const k=i===0?-1:1;
  group=bones.thigh+i;
  loft(0,0,0,[[-.033,.069,.075],[.029,.089,.111],[.099,.098,.107],[.204,.084,.093],
   [.262,.082,.084],[.282,.087,.089],[.313,.075,.078],[.379,.082,.088],[.447,.066,.074]],cloth,.826);
  pad(-k*.084,.188,.008,.057,.153,.127,olive,0,0,k*.041);
  pad(-k*.09,.14,.008,.061,.041,.14,web);
  loft(0,0,0,[[.281,.087,.094],[.313,.085,.092]],welt);
  group=bones.shin+i;
  loft(0,0,0,[[-.042,.075,.085],[.059,.082,.088],[.131,.077,.081],[.187,.07,.078],
   [.223,.077,.071],[.272,.062,.059],[.371,.053,.052]],cloth,.844);
  oval(0,.023,-.067,.142,.149,.081,welt,.018);
  pad(0,.025,-.103,.084,.067,.024,armour,.041);
  if(heavy){
   pad(0,.148,-.071,.11,.203,.048,armour,-.109);
   pad(0,.211,-.096,.083,.012,.013,impact,-.109);
  }
  loft(0,0,0,[[.233,.073,.079],[.26,.072,.077],[.271,.063,.071],[.342,.067,.068],[.416,.056,.071]],dark);
  group=bones.boot+i;
  loft(0,0,0,[[-.083,.062,.135,0,-.061],[-.062,.07,.142,0,-.058],[-.041,.066,.137,0,-.061]],black,.482);
  loft(0,0,0,[[-.046,.068,.134,0,-.061],[.006,.068,.12,0,-.052],[.023,.061,.079,0,-.009],[.081,.061,.064]],welt,.586);
  if(!mobile)for(let l=0;l<3;l++)pad(0,.012+l*.015,-.112+l*.017,.077,.013,.028,olive,-.489);
  group=bones.sleeve+i;
  loft(0,0,0,[[-.086,.034,.044],[-.043,.089,.087],[.04,.097,.097],[.095,.084,.084],[.193,.067,.076],
   [.224,.073,.082],[.273,.064,.071],[.34,.056,.066]],cloth,.938);
  oval(0,.04,0,heavy?.258:.21,heavy?.251:.203,heavy?.248:.19,armour);
  pad(-k*(.094+peripheral*.56),.045,-.014,.031,.086,.102,dark,.04,.16*k,.043);
  pad(-k*(.111+peripheral*.56),.049,-.015,.009,.019,.082,heavy?impact:trim);
  if(heavy)pad(0,.112,-.087,.162,.065,.037,impact,.187);
  group=bones.elbow+i;
  loft(0,0,0,[[-.061,.049,.051],[.011,.073,.066],[.083,.065,.076],[.17,.06,.062],
   [.186,.061,.069],[.227,.053,.056],[.281,.047,.045]],cloth,.748);
  oval(0,.004,.046,.128,.139,.088,bezel);
  loft(0,0,0,[[.148,.067,.069],[.174,.066,.067],[.228,.058,.06],[.24,.059,.059]],olive,.548);
  loft(0,0,0,[[.222,.06,.063],[.254,.054,.056],[.29,.047,.047]],welt,.786);
  group=bones.palm+i;
  oval(-.014*k,.001,.006,.097,.102,.127,welt,k*.14,.041,.016);
  for(let n=0;n<4;n++){
   const h=.035-n*.018;
   if(k<0)pad(-.011,h,-.024,.053,.016,.045,dark,0,k*.409,.017);
   else pad(-.032,-.004,.036-n*.022,.035,.077,.019,dark,0,-.162,-.177);
  }
  oval(k*.027,.031,.019,.047,.043,.083,dark,.261);
 }

 // Receiver, ventilated fore-end, optic, sloped stock, cheek weld,
 // charging handle, sights and the yellow recognition bands.
 group=bones.gun;
 const w=heavy?.094:.062,frontZ=-.628-.089*(heavy?1:light?-.61:0);
 pad(0,.026,.008,w,.096,.292,rail);
 pad(0,.066,.006,w+.005,.022,.354,steel);
 pad(0,-.072,.009,.038,.127,.067,rail,-.281);
 pad(0,-.084,-.116,heavy?.156:.056,.161,heavy?.111:.087,steel,.184);
 if(heavy){
  pad(0,-.088,-.117,.18,.114,.131,olive);
  pad(0,-.125,-.117,.192,.019,.14,web);
 }else{
  pad(0,-.142,-.134,.064,.032,.093,welt,.184);
  pad(0,-.103,-.126,.057,.012,.093,impact,.184);
 }
 rod(0,.042,.148,.053,.191,steel,H);
 pad(0,.006,.187,.055,.092,.139,dark,.049);
 pad(0,-.015,.259,.062,.123,.02,black,.107);
 const handguard=light?.21:heavy?.371:.306;
 pad(0,.035,-.127-.5*handguard,.069,.081,handguard,rail);
 pad(0,.081,-.125-.5*handguard,.047,.012,handguard,steel);
 for(const k of [-1,1]){
  pad(k*w*.517,.042,-.067,.012,.029,.131,steel);
  rod(k*w*.539,.036,.053,.019,.016,chrome,0,0,H);
  for(let i=0;i<(mobile?4:8);i++)pad(k*.036,.056,-.164-i*handguard/(mobile?4:8),.007,.014,.017,chrome);
 }
 pad(0,.034,-.131-handguard,.079,.089,.023,impact);
 rod(0,.031,frontZ*.5-.101,.032,-frontZ-.195,rail,H);
 rod(0,.03,frontZ+.036,.055,.086,steel,H);
 rod(0,.03,frontZ+.049,.056,.012,impact,H);
 rod(0,.03,frontZ-.009,.039,.014,black,H);
 pad(0,.102,-.109-handguard,.023,.058,.025,rail);
 pad(0,.081,.013,.047,.039,.123,steel);
 rod(0,.121,-.011,.071,.168,black,H);
 rod(0,.121,-.083,.082,.046,rail,H);
 rod(0,.121,-.106,.054,.009,lens,H);
 rod(.029,.121,.011,.036,.037,steel,0,0,H);
 rod(0,.158,.016,.038,.022,welt);
 if(heavy)rod(0,-.023,-.371,.069,.284,steel,H);
 group=bones.spark;
 for(let j=0;j<3;j++){
  const a=j*PI/3;
  pad(0,0,-.071,.013,.144+.02*j,.02,blaze,0,0,a);
 }
 oval(0,0,-.083,.103,.091,.216,blaze);
 cube.dispose();ball.dispose();barrel.dispose();
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 geo.setAttribute('joint',new T.Uint8BufferAttribute(bone,1));
 geo.setAttribute('coat',new T.Uint8BufferAttribute(finish,1));
 geo.setIndex(triangles);
 return geo;
}
