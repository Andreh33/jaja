import * as T from 'three';
import type { Part } from '../city';
import type { Front } from './facades';
import { floorY } from './hogar-pisos';
import { Room, fittingsMaterial, ink, nickel, paper, brushed, grain, glass, lamp, floor, pegboard } from './retail-room';

export const donoso = 7146;
const red = 0xb71e19, crimson = 0x7d1b19, beige = 0xe9dfc8;
const colours = [
  [0x345677,0x457568,0xd19351,0xbd422c,0xddddcd],
  [0xad2921,0x236e9a,0xf2bd3c,0x85a359,0xf2e5cf],
  [0xd4c293,0xe2e6d6,0x77938b,0x9b624c,0x41494b],
  [0x33949e,0x8db250,0xe78247,0x4863ab,0xeeeeee],
];

// Shop coordinates follow the real doorway. Leave a cross aisle at the
// front, the centre clear all the way in, and a landing for the staircase.
export function chinaHao(f: Front, mobile: boolean) {
  const r = new Room(f, f.w, 8.18, mobile, {
    trim:red, face:paper, wall:beige, tile:beige, words:['CHINA','HAO'],
  });
  const parts: Part[] = [];
  const c=Math.cos(f.yaw), s=Math.sin(f.yaw);
  function fixture(x:number,z:number,w:number,d:number,h:number) {
    parts.push({x:f.x+c*x+s*z,z:f.z-s*x+c*z,y:floorY+h*.5,ry:f.yaw,
      w,d,h,surface:'steel',color:'#b8b2a7',group:'vega-casa',fixed:true});
  }
  // The rear party wall is oblique to the windows. Carry the tiled floor
  // behind the stairs and up to both corners of the measured footprint.
  r.quad([-15.42,.009,0],[15.42,.009,0],[19.95,.009,-8.11],[-15.83,.009,-8.87],0xe3dbc9,floor);
  r.quad([15.42,.009,0],[18.54,.009,.99],[20,.009,-7.72],[19.95,.009,-8.11],0xe3dbc9,floor);
  r.box(0,.013,-.6,1.67,.008,1.07,0x373a38,7);
  for(const side of [-1,1]){
    r.box(side*1.35,1.077,-.115,.884,2.127,.074,0x42565b,glass);
    for(const z of [.12,1.45,2.1])r.box(side*1.35,z,-.17,.912,.046,.048,nickel,brushed);
    r.box(side*.905,1.077,-.17,.043,2.154,.043,ink);
  }
  // Opposing gondolas. A single solid per row includes its end display.
  const sections=['HOGAR','PAPELERÍA','COCINA','LIMPIEZA','BAÑO','JUGUETES','JARDÍN','BRICOLAJE'];
  function rack(x:number, section:number, length:number) {
    const front=-2.09, z=front-length/2, palette=colours[section%4];
    fixture(x,z,.884,length,1.89);
    r.box(x,.104,z,.86,.19,length,0x514f48,brushed);
    r.box(x,1.02,z,.052,1.79,length,0x9f9e96,pegboard);
    for(const pos of [front-.036,z,front-length+.036])
      r.box(x,1.038,pos,.084,1.88,.063,0x616664,brushed);
    const rows=mobile?4:5, step=1.65/rows;
    const count=Math.floor(length/(mobile?.49:.362)), pitch=(length-.1)/count;
    for(let i=0;i<rows;i++){
      const y=.224+i*step;
      r.box(x,y,z,.865,.044,length,paper,brushed);
      for(const side of [-1,1]){
        r.box(x+side*.435,y,z,.013,.047,length,red);
        for(let j=0;j<count;j++){
          const a=front-.05-(j+.5)*pitch;
          const k=(section*7+i*3+Math.floor(j/2))%palette.length;
          const tint=palette[k], px=x+side*.23, h=step*(.55+.255*r.random());
          if((section===2||section===3||section===6)&&i%2){
            const u=y+.025, radius=Math.min(.127,pitch*.313);
            r.rod([px,u,a],[px,u+h*.79,a],radius,tint,glass,radius*.92,7);
            r.rod([px,u+h*.79,a],[px,u+h,a],radius*.57,paper,0,radius*.59,7);
            r.rod([px,u+h*.25,a],[px,u+h*.58,a],radius*1.016,beige,0,radius*.99,7);
          }else{
            r.box(px,y+.023+h/2,a,.332,h,pitch*.929,tint);
            r.box(px+side*.169,y+.024+h*.55,a,.009,h*.34,pitch*.63,paper);
            if(!mobile)r.box(px+side*.175,y+.027+h*.55,a,.005,.023,pitch*.47,ink);
          }
          if(!(j%2))r.box(x+side*.444,y,a,.009,.038,.112,0xffdc72);
        }
      }
    }
    r.box(x,1.02,front,.862,1.815,.076,beige,pegboard);
    // Hooked packets on the ends are visible from the street.
    for(let i=0;i<4;i++)for(let j=-1;j<2;j++){
      const u=x+j*.244,y=.361+i*.407;
      r.box(u,y,front+.086,.204,.285,.087,palette[(section+i+j+1)%5]);
      r.panel(u,y+.081,front+.132,.181,.067,paper);
      r.box(u,y-.037,front+.139,.124,.099,.026,0x394550,brushed);
      r.box(u,y+.153,front+.103,.018,.02,.146,nickel);
    }
    r.box(x,1.927,front,.94,.228,.11,red);
    r.sign(x,1.927,front+.057,.891,.197,sections[section],red);
  }
  [-13.48,-10.65,-7.82,-4.99,-2.16,2.16,5.08,7.99,10.9,13.81].forEach((x,i)=>{
    rack(x,[6,3,7,2,0,1,5,4,2,6][i],x===2.16?2.36:4.18);
  });
  // Back stock on the left of the stairs, facing the door.
  for(const x of [-12.87,-9.41,-5.95,-2.49,6.52,9.98,13.44]){
    const z=-7.733;
    fixture(x,z,3.396,.541,2.18);
    r.box(x,1.113,z-.262,3.39,2.2,.051,0x6f7774,pegboard);
    for(let j=0;j<5;j++){
      const y=.161+.45*j;
      r.box(x,y,z,3.392,.053,.552,paper);
      for(let i=-3;i<=3;i++){
        const u=x+i*.476, h=.212+.168*r.random();
        r.box(u,y+.028+h*.5,z,.451,h,.445,colours[j%4][Math.abs(i+j)%5]);
        r.panel(u,y+.125,z+.224,.264,.07,beige);
      }
    }
  }
  const till=-2.64;
  fixture(till,-.84,2.94,.85,1.003);
  r.box(till,.492,-.84,2.81,.953,.759,red,brushed);
  r.box(till,.967,-.84,2.94,.085,.85,beige,grain);
  r.box(till,.127,-.84,2.86,.187,.79,ink);
  r.box(till+.635,1.059,-.79,.477,.086,.36,ink);
  r.box(till+.635,1.234,-.84,.077,.372,.088,ink);
  r.box(till+.635,1.414,-.87,.526,.338,.081,ink);
  r.panel(till+.635,1.414,-.825,.478,.281,0x4f898d,glass);
  for(let i=0;i<5;i++)r.box(till-.781,1.052+.051*i,-.885,.53,.048,.29,i%2?beige:crimson);
  r.box(till,2.416,-.821,1.5,.4,.095,red);
  r.sign(till,2.416,-.77,1.436,.369,'CAJA',red);
  for(const side of [-1,1])r.box(till+side*.566,2.967,-.821,.02,.735,.02,nickel);
  for(let i=-5;i<=5;i++)for(const z of [-1.23,-4,-6.78]){
    if(z< -6&&i>=0&&i<2)continue;
    const x=i*2.85;
    r.box(x,3.322,z,1.933,.097,.238,nickel,brushed);
    r.box(x,3.261,z,1.842,.032,.17,paper,lamp);
  }
  const group=new T.Group();
  group.position.set(f.x,floorY,f.z);
  group.rotation.y=f.yaw;
  group.name='China Hao · tienda de Donoso Cortés';
  group.add(new T.Mesh(r.finish(),fittingsMaterial(r)));
  const art=r.printMesh();
  if(art)group.add(art);
  return {group,parts};
}
