import type { Group } from 'three';
import { Joinery, chrome, ivory, flat, stock } from './interiors-shared';
import { mural, paintBox } from './surfaces';
import type { Workshop } from './studio';
import type { XYZ } from './vehicles-kit';

const { PI, sin, cos }=Math;
const iron='#465264', orange='#ff841f', yellow='#ffc630';
const primer='#3b5392', grease='#242834', zinc='#adb4b5';
const alongZ:XYZ=[PI/2,0,0], alongX:XYZ=[0,0,PI/2];

function coil(c:Joinery,x:number,r:number,tone:string) {
  const centre=r+.176;
  const metal=c.finishPaint('roll',.262,.18);
  // Wrapped strip, hollow core, end winding and a pair of steel support wedges.
  const tube=(r:number,z:number,depth:number,fill:string)=>
    c.patch(metal,44,1,(u,v)=>[x+r*cos(u*PI*2),centre+r*sin(u*PI*2),z+depth*v],false,fill);
  tube(r,-2.496,1.176,tone);
  tube(r*.437,-2.503,1.186,'#606775');
  for(const z of [-2.496,-1.32]){
    c.patch(c.brass,44,1,(u,v)=>{
      const rad=r*(.437+.563*v);
      return [x+rad*cos(u*PI*2),centre+rad*sin(u*PI*2),z];
    },true,zinc);
  }
  for(const z of [-2.393,-1.427])tube(r+.003,z,.049,'#313845');
  for(let n=0;n<6;n++)c.trim([x,centre,-1.32],r*(.441+.106*n),.003,iron,c.brass);
  for(const d of [-1,1]) {
    c.block([x+d*r*.534,.195,-1.96],[.137,.256,1.594],yellow,c.matte,0,[0,0,-.619*d]);
    c.block([x+d*r*.452,.066,-1.96],[.256,.112,1.641],iron,c.brass);
  }
}

function helmet(c:Joinery,x:number,z:number,color:string) {
  const y=1.048;
  const shell=c.finishPaint('hard hat',.284,.03);
  c.patch(shell,24,9,(u,v)=>{
    const theta=u*PI*2;
    const r=cos(v*PI*.498);
    return [x+.169*r*cos(theta),y+.216*sin(v*PI*.492),z+.209*r*sin(theta)];
  },false,color);
  c.bead([x,y,z+.031],[.192,.02,.262],color,shell);
  c.bead([x,y+.131,z],[.045,.102,.164],color,shell);
  for(const d of [-1,1]){
    c.line(shell,[[x+.06*d,y+.082,z-.179],[x+.075*d,y+.195,z],[x+.06*d,y+.147,z+.136]],.013,8,false,color);
    for(let i=0;i<4;i++)c.block([x+.124*d,y+.145,z-.062+i*.036],[.008,.014,.026],grease);
  }
}

function sample(c:Joinery,w:number,length:number,color:string) {
  const coat=c.finishPaint('coated-aluminium',.384,.288);
  const foam=stock(c.studio,'pu','linen');
  c.block([0,.061,0],[w,.122,length],'#e8c479',foam);
  c.block([0,.005,0],[w+.025,.014,length+.025],ivory,coat,.006);
  c.block([0,.123,0],[w+.012,.013,length+.022],color,coat,.005);
  c.block([0,.123,-length*.5],[w,.021,.036],color,coat);
  for(let j=0;j<7;j++){
    const x=(j-3)*(w-.116)/6;
    // The ridge sides slope into the valley, with insulating foam visible where the panel is cut.
    c.block([x,.143,0],[.079,.044,length],'#ecc87d',foam);
    for(const d of [-1,1]){
      c.block([x+.051*d,.146,0],[.008,.061,length+.022],color,coat,0,[0,0,d*.521]);
      c.block([x+.136*d,.131,0],[.027,.007,length+.022],color,coat);
    }
    c.block([x,.171,0],[.081,.011,length+.023],color,coat);
    for(const v of [-1,1]) {
      c.pipe([x,.183,v*length*.384],.019,.008,zinc);
      c.pipe([x,.192,v*length*.384],.012,.013,chrome,c.brass,flat,1,6);
    }
  }
}

export function panels(s:Workshop,p:Group) {
  const room=new Joinery(s,'panelex/room');
  for(const [x,r,pigment] of [[-3.277,.817,'#ededec'],[-1.661,.774,'#b43634'],[-.068,.691,'#d7e1e9'],[1.406,.747,primer]] as const) {
    coil(room,x,r,pigment);
    s.shadow(p,x,.011,-1.908,2.654,3.825,.943);
  }
  for(const x of [-4.127,2.719]){
    room.block([x,1.551,-2.581],[.087,3.068,.144],yellow);
    room.block([x,1.551,-2.578],[.144,3.068,.055],yellow);
    room.block([x,1.91,-2.091],[.057,.072,1.151],yellow);
    for(let i=0;i<8;i++)room.block([x,.397+.338*i,-1.271],[.042,.042,1.946],yellow);
    for(const z of [-2.082,-.317])room.pipe([x,1.395,z],.032,2.65,yellow);
  }
  room.block([-.702,2.979,-2.394],[6.939,.285,.289],yellow);
  for(let j=0;j<13;j++){
    room.block([-4+j*.554,2.981,-2.243],[.151,.249,.012],iron,room.matte,0,[0,0,-.33]);
  }
  // Roller demonstration stand with telescoping guides and a sample work surface.
  const stand=s.group(p,-1.323,0,.579);
  stand.rotation.y=-.246;
  const base=new Joinery(s,'panelex/trolley');
  for (const x of [-1.992,1.992]){
    for (const z of [-.676,.676]){
      base.pipe([x,.101,z],.102,.089,grease,base.matte,alongX);
      base.pipe([x,.1,z],.061,.12,chrome,base.brass,alongX);
      base.block([x,.148,z],[.084,.188,.067],iron);
      base.block([x,.32,z],[.122,.236,.127],primer);
    }
    base.block([x,.274,0],[.101,.062,1.618],primer);
    base.block([x,.498,0],[.108,.069,1.618],primer);
    for(const v of [-1,1]){
      base.pipe([x,.497,v*.761],.048,.033,zinc,base.brass,alongZ);
      base.block([x,1.522,v*.689],[.078,2.041,.091],iron);
      base.block([x,1.509,v*.747],[.032,2.001,.039],chrome,base.brass);
      base.block([x,2.576,v*.681],[.138,.102,.164],orange);
      base.pipe([x,2.583,v*.769],.027,.017,iron,base.brass,alongZ);
    }
  }
  for(const d of [-1,1]){
    base.block([0,.314,d*.745],[4.042,.266,.104],primer);
    base.block([0,.431,d*.797],[4.101,.045,.024],orange);
  }
  base.attach(stand,true);
  s.shadow(stand,0,.016,.144,7.36,3.887,.927);
  mural(s,stand,'/district/brands/panelex.webp',.002,.306,.808,.349,.212,1.573,.993);
  s.text(stand,-1.125,.298,.813,1.357,.132,'CUBIERTA','#dde5fa','700 102px Arial');
  s.text(stand,1.121,.298,.813,1.317,.132,'FACHADA','#dde5fa','700 102px Arial');
  [primer,'#858d93','#a33933','#e9ebe6'].forEach((color,index)=>{
    const rail=new Joinery(s,'panelex/tray'+index);
    const strip=new Joinery(s,'panelex/sheet'+index);
    sample(strip,3.597,1.529,color);
    for(const x of [-1.992,1.992]){
      rail.block([x,-.013,0],[.202,.059,1.521],iron);
      for(const z of [-.656,.656]){
        rail.block([x,-.021,z],[.233,.132,.247],orange);
        rail.pipe([x,-.021,z+.127],.031,.02,zinc,rail.brass,alongZ);
        rail.block([x*.857,-.028,z],[.452,.041,.117],iron);
      }
    }
    const tray=rail.attach(stand,true);
    const sheet=strip.attach(tray,true);
    s.turns.push(()=>{
      const a=s.action('panelex');
      const t=a*a*(3-2*a);
      tray.position.y=.564+index*(.276+t*.289);
      sheet.rotation.x=.034+t*.057;
      sheet.position.y=.042+t*.029;
    });
  });
  const x=1.893;
  // Bench, tape measure, site plans and helmets.
  room.block([x,.954,.474],[1.781,.077,1.107],ivory,room.matte,.012);
  for(const d of [-1,1])for(const v of [-1,1])room.block([x+.754*d,.477,.473+v*.444],[.067,.928,.088],iron);
  room.block([x,.529,.446],[1.639,.766,.859],iron);
  for(let i=0;i<5;i++){
    room.block([x,.245+.141*i,.891],[1.492,.133,.119],primer);
    room.block([x,.277+.141*i,.962],[1.338,.034,.057],chrome,room.brass);
  }
  helmet(room,x-.412,.458,yellow);
  helmet(room,x+.272,.324,ivory);
  room.block([x+.369,1.052,.759],[.137,.099,.063],yellow,room.matte,.02);
  room.block([x+.357,1.064,.777],[.071,.048,.048],iron,room.matte,.009);
  for(const z of [.188,.309,.423])room.pipe([x-.638,1.046,z],.049,.621,ivory,room.matte,alongX);
  room.pipe([1.943,2.597,-2.047],.032,.918,grease);
  room.block([1.943,2.598,-2.214],[.057,.042,.361],iron);
  room.attach(p,true);
  s.shadow(p,x,.019,.376,3.124,2.784,.912);
  const panel=s.group(p,1.951,2.211,-1.989);
  s.box(panel,0,0,0,1.32,.877,.052,paintBox(s,'#293b6c'));
  mural(s,panel,'/district/brands/panelex.webp',0,0,.031,1.204,.769,1.573,1.099);
}
