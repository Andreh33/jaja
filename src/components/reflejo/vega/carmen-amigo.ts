import type * as T from 'three';
import { paintBar, roadInk } from '../road-wear';
import { edge, field, sector, type Valley, type Lane, type Block } from './data';
import { Yard } from './puebla';
import { tree } from './avenidas';
import { furnish, bark, zinc, stone, tile, type Spray } from './avenidas-acabados';
import { standard } from './avenidas-mobiliario';
import { board, fixture, groupAt, type Pose } from './mercoguadiana-kit';
import { nearPlot } from './bulevar';

export const carmenSections = [2050,2190,2330,2470,2610,2750];
type Furniture = Pose & { item: string; w: number; d: number; h: number };
const layouts = new WeakMap<Valley, ReturnType<typeof design>>();
const ink = 0x263031, white = 0xe7e1cf;
const base = (x: number) => 1261 - .094 * (x - 2360);

function clearance(x: number, z: number, row: Lane) {
  const u = x-row[0]*.01, v = z-row[1]*.01, dx = (row[2]-row[0])*.01, dz = (row[3]-row[1])*.01;
  const t = Math.max(0, Math.min(1, (u*dx+v*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(u-t*dx, v-t*dz)-row[4]*.005;
}

// Work in real cross sections. There is one carriageway at the west end,
// then two, then three at the wider promenade. Side streets cut the islands.
function design(data: Valley) {
  const tiles: Block[] = [];
  for (let i=field(1640); i<=field(3000); i++) for (let j=field(990); j<=field(1520); j++) {
    const tile=data.tiles[sector(i,j)];
    if (tile) tiles.push(tile);
  }
  const roads = tiles.flatMap(t=>t[1].filter(r=>r[5]<3 && Math.max(r[0],r[2])>178000 &&
    Math.min(r[0],r[2])<288000 && Math.max(r[1],r[3])>114000 && Math.min(r[1],r[3])<139000));
  const plots = tiles.flatMap(t=>t[0].filter(r=>r[6][0]>175000 && r[6][0]<290000 &&
    r[6][1]>110000 && r[6][1]<141000));
  const lanes = roads.filter(r=>r[6]===356 && Math.abs(r[2]-r[0])>3*Math.abs(r[3]-r[1]));
  const section = (x: number) => {
    const lines: number[] = [];
    for (const [a,b,u,v] of lanes) {
      if ((x-a*.01)*(x-u*.01)>0) continue;
      const z = b*.01+(x-a*.01)*(v-b)/(u-a);
      if (Math.abs(z-base(x))<31 && !lines.some(y=>Math.abs(y-z)<.1)) lines.push(z);
    }
    return lines.sort((a,b)=>a-b);
  };
  const safe = (x: number,z: number,r: number) => {
    for(const row of roads) {
      const pad = r+row[4]*.005;
      if(x+pad<Math.min(row[0],row[2])*.01 || x-pad>Math.max(row[0],row[2])*.01) continue;
      if(clearance(x,z,row)<r) return false;
    }
    return true;
  };
  const space = (x: number,z: number,r: number) => {
    if(!safe(x,z,r)) return false;
    for(let i=field(x)-1;i<=field(x)+1;i++) for(let j=field(z)-1;j<=field(z)+1;j++) {
      const tile=data.tiles[sector(i,j)];
      if(tile && tile[0].some(p=>nearPlot(p,x*100,z*100,r*100))) return false;
    }
    return true;
  };
  const items: Furniture[] = [];
  function put(item: string, x: number, side: 'north'|'south'|'median', w: number, d: number, h: number, offset = 4.65) {
    const line = (x: number) => {
      const row = section(x);
      return side==='north' ? row[0]-offset : side==='south' ? row[row.length-1]+offset : (row[0]+row[1])*.5;
    };
    const z = line(x), yaw = Math.atan((line(x-.5)-line(x+.5)));
    if (!Number.isFinite(z+yaw) || [1999,2214,2696].some(q=>Math.abs(x-q)<w*.5+2.35)) return;
    // Keep a footway between the white enclosure and the road. Sample the full
    // span of each rail instead of testing a bounding circle across the lane.
    const c=Math.cos(yaw), s=Math.sin(yaw);
    for(let i=-2;i<=2;i++) if(!space(x+i*w*.25*c,z-i*w*.25*s,Math.hypot(w/8,d/2)+.13)) return;
    if(items.some(p=>Math.abs(c*(x-p.x)-s*(z-p.z))<(w+p.w)/2+(item==='white'?.02:.15) &&
      Math.abs(c*(z-p.z)+s*(x-p.x))<(d+p.d)/2+.14)) return;
    items.push({item,x,z,yaw,w,d,h});
  }
  for(const x of [2195,2682]) for(const [i,t] of ['green','blue','yellow'].entries())
    put(t,x+i*2.25,'median',1.45,1.08,1.39);
  put('glass',2356,'median',1.53,1.53,1.67);
  for(let x=2508; x<2810; x+=26.69) put('pole',Math.abs(x-2696)<3 ? x+5:x,'median',.34,.34,7.77);
  for(let x=2516; x<2800; x+=13.345)
    if(Math.abs(x-2696)>3) put('cut',x,'median',.38,.38,2.4);
  for(let x=2293;x<2426;x+=12.9) put('tree',x,'north',.4,.4,2.6,5.63);
  for(const x of [2324,2342,2351,2368,2381,2394,2624,2640,2656,2677,2688,2704,2720,2736])
    put('palm',x,'south',.45,.45,2.2,5.36);
  for(const x of [2674,2710,2809]) put('seat',x,'north',1.92,.58,.94,5.24);
  for(let i=0;i<7;i++) {
    if (i===4) continue; // leave a break for the corner litter basket
    put(i%2 ? 'rail' : 'hedge',2796+i*3.07,'north',2.76,.65,.94,4.48);
  }
  for(const x of [2633,2649,2661,2681,2713,2729]) put('hedge',x,'south',3.24,.95,1.03,5.36);
  for(const x of [2019,2023,2027,2031,2046,2050,2054]) {
    put('white',x,'north',3.985,.23,1.55,7.5);
    put('hedge',x,'north',3.55,.83,.94,6.42);
  }
  return { section, items, plots, safe, space };
}

function plan(data: Valley) {
  let p = layouts.get(data);
  if (!p) layouts.set(data,p=design(data));
  return p;
}

export function carmenSolids(data: Valley) {
  return plan(data).items.map(p=>fixture(p,0,0,p.w,p.d,p.h));
}

function surfaces(f: Yard, p: ReturnType<typeof plan>, cx: number) {
  const z = base(cx);
  for(let x=cx-70; x<cx+70; x+=2) {
    const a=p.section(x), b=p.section(x+2);
    if (!a.length || a.length!==b.length) continue;
    // Keep the checkerboard continuous over changes of bearing. Narrow
    // stone borders finish each side before the asphalt shoulder.
    const slab=(lo:number,hi:number,v:number,t:number,y:number,color:number,coat=0)=>
      f.quad([x-cx,y,lo-z],[x-cx,y,hi-z],[x+2-cx,y,t-z],[x+2-cx,y,v-z],color,coat);
    if(x>=2280 && x<2434 && p.space(x+1,(a[0]+b[0])/2-5.64,2.13))
      slab(a[0]-7.73,a[0]-3.55,b[0]-7.73,b[0]-3.55,.085,0xc08675,tile);
    if(x>=2816 || Math.abs(x+1-2214)<3 || Math.abs(x+1-2696)<3) continue;
    for(let i=1;i<a.length;i++) {
      const u=(a[i]+a[i-1])/2,v=(b[i]+b[i-1])/2, r=Math.min(2.12,(Math.min(a[i]-a[i-1],b[i]-b[i-1])-7.2)*.5);
      if(r<.91 || Math.abs(u-v)>.73 || !p.safe(x+1,(u+v)/2,Math.hypot(1.18,r))) continue;
      // Keep the coping contiguous with the inset, even at grazing angles.
      for(const sign of [-1,1]) {
        const lo=sign*r, hi=sign*(r-.18);
        slab(u+Math.min(lo,hi),u+Math.max(lo,hi),v+Math.min(lo,hi),v+Math.max(lo,hi),.098,0xcdbca3,stone);
        f.quad([x-cx,.04,u+lo-z],[x-cx,.098,u+lo-z],[x+2-cx,.098,v+lo-z],[x+2-cx,.04,v+lo-z],0xa79c89,stone);
      }
      const h=r-.18;
      if(x>=2504) {
        const grass=0x82934f;
        slab(u-h,u+h,v-h,v+h,.098,grass);
        // Uneven blades at the edge catch light below the pruned trees.
        for(let j=0;j<2;j++) {
          const t=f.random(),dx=x-cx+2*t,dz=u-z+(v-u)*t+(j%2?1:-1)*h*(.57+.38*f.random());
          const tip=.129+.096*f.random();
          f.quad([dx-.035,.095,dz],[dx-.066,tip,dz+.015],[dx+.011,.115,dz+.018],[dx+.047,.096,dz],j%2?0xa4a85f:0x5c773f);
        }
      }
      else {
        for(let j=0;j<4;j++) {
          const s=h*(j*.5-1),e=s+h*.5;
          const m=(u+v)/2;
          for(let k=0;k<2;k++) {
            const l=k?m:u, t=k?v:m;
            f.quad([x+k-cx,.098,l+s-z],[x+k-cx,.098,l+e-z],[x+k+1-cx,.098,t+e-z],
              [x+k+1-cx,.098,t+s-z], (k+j)%2 ? 0xb06956 : 0xe1caaa,tile);
          }
        }
      }
    }
  }
  for(const [start,count] of [[2227,4],[2583,11]]) for(let i=0;i<count;i++) {
    const x=start+i*2.48;
    if(x<cx-70||x>=cx+70 || (start===2583 && i===8)) continue;
    const north=p.section(x)[0]-5.82;
    if(!Number.isFinite(north)||!p.space(x,north,2.58)) continue;
    f.place(x-cx,north-z,Math.atan((p.section(x+1)[0]-p.section(x-1)[0])*.5));
    f.box(0,.0565,0,2.486,.073,4.72,0x67696a);
    const box=i===2 && start>2500, color=box?0xe1ae3c:white;
    for(const s of [-1,1]) {
      paintBar(f,s*1.18,.106,0,.088,4.67,color);
      if (box) {
        paintBar(f,0,.106,s*2.31,2.42,.09,color);
        f.quad([-1.18,.107,s*2.29],[-1.07,.107,s*2.29],[1.18,.107,-s*2.29],[1.07,.107,-s*2.29],color,roadInk);
      }
    }
  }
}

function dress(f: Yard, heads: Spray[], prop: Furniture, cx: number, mobile: boolean) {
  const {item,w,h,d} = prop;
  const x = prop.x-cx, z = prop.z-base(cx);
  f.place(x,z,-prop.yaw);
  if (item==='pole') {
    standard(f,x,z,mobile);
  } else if (item==='tree') {
    // Young magnolias retain a full-size cast grate. Shorten only the living
    // part of the mature avenue tree, keeping the roots at grate level.
    const first=f.pos.length, crown=heads.length;
    tree(f,heads,x,z,false,mobile);
    const scale=.62+.049*Math.sin(x);
    for(let i=first;i<f.pos.length;i+=3) if(f.pos[i+1]>.145 && f.material[i/3]===bark) {
      f.pos[i]=x+(f.pos[i]-x)*scale;
      f.pos[i+1]=.146+(f.pos[i+1]-.146)*scale;
      f.pos[i+2]=z+(f.pos[i+2]-z)*scale;
    }
    for(let j=crown;j<heads.length;j++) {
      const t=heads[j];
      t[0]=x+(t[0]-x)*scale; t[1]=.146+(t[1]-.146)*scale; t[2]=z+(t[2]-z)*scale;
      t[3]*=scale; t[4]*=scale; t[5]*=scale;
    }
  } else if (item==='cut') {
    // Pollards rooted straight into the grass. Light exposed end grain,
    // a darker collar, then a short shoot beside each pruning cut.
    const fork=1.89+.15*Math.sin(x*2.7), n=mobile?5:7;
    f.rod([0,.058,0],[.04,fork,0],.158,0x948574,bark,.097,n);
    for(let i=0;i<3;i++) {
      const a=x+i*2.094, u=.51*Math.sin(a), v=.51*Math.cos(a), end=fork+.67+.169*Math.cos(a*1.6);
      f.rod([.04,fork-.14,0],[u,end,v],.089,0xa59376,bark,.063,n);
      f.rod([u*.931,end-.076,v*.931],[u,end,v],.081,0x70604a,bark,.095,n);
      f.rod([u,end,v],[u,end+.027,v],.082,0xd4b185,0,.001,n);
      if(!mobile) f.rod([u*.94,end-.071,v*.94],[u*1.48,end+.24,v*1.38],.026,0x695a41,bark,.009,4);
      if(i===1 && Math.cos(x)>.05) heads.push([x+u,end+.121,z+v,.53,.45,.61,a,0xbecf85]);
    }
  } else if (item==='palm') {
    const top=2.05+.43*Math.sin(x);
    f.rod([0,.01,0],[.09,top,0],.238,0x806044,bark,.16,8);
    f.rod([.09,top-.35,0],[.09,top+.15,0],.16,0x67452e,bark,.316);
    f.box(0,.067,0,1.31,.09,1.31,0xbfb49e,stone);
    f.box(0,.111,0,1.04,.02,1.04,0x544632);
    // Fold the opposing pinnae around a high rib with a hanging tip.
    for(let i=0;i<(mobile?11:17);i++){
      const a=i*2.399+x, dx=Math.sin(a), dz=Math.cos(a), upper=i%3===0;
      const l=upper?.87:1.55+.18*Math.cos(a*4), y=top+(upper?1.26:.61);
      for(const s of [-1,1]) {
        const c=upper ? 0x87964e : s>0 ? 0x536d35 : 0x627f42;
        const tip: [number,number,number]=[dx*l,y-(upper?.1:.82),dz*l];
        const stem: [number,number,number]=[dx*l*.61,y,dz*l*.61];
        const edge: [number,number,number]=[stem[0]+s*dz*.195,y-.155,stem[2]-s*dx*.195];
        f.quad([.09,top,0],stem,tip,edge,c);
      }
    }
  } else if (item==='seat') {
    for(const s of [-1,1]) {
      f.box(s*.68,.274,0,.088,.54,.445,ink,zinc);
      f.box(s*.68,.658,-.209,.067,.585,.062,ink,zinc);
    }
    for(let i=0;i<4;i++) f.box(0,.542,-.21+i*.14,w,.067,.124,i%2?0xa73a30:0xbd4837);
    for(let i=0;i<3;i++) f.box(0,.654+i*.129,-.267,w,.105,.05,0xbb4237);
  } else if (item==='hedge') {
    f.box(0,h*.48,0,w,h*.88,d,0x445d35);
    f.box(0,h*.924,0,w-.076,.155,d-.057,0x758840);
    for(let j=-1;j<=1;j++) heads.push([x+w*.31*j,h*.84,z-j*.097,w*.509,h*.535,d*1.16,j,0xadc07a]);
  } else if(item==='rail'||item==='white') {
    const paint=item==='rail'?ink:white;
    const half=w*.5,low=item==='rail'?.24:.42;
    for(const i of [-1,1]) f.box(i*half,h*.53,0,.071,h*1.06,.071,paint,zinc);
    for(const y of [low,h]) f.box(0,y,0,w,.052,.065,paint,zinc);
    if(item==='rail'){
      for(const i of [-1,1]) f.rod([i*half,low,0],[-i*half,h,0],.024,ink,zinc,.024,4);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,b=a+Math.PI/6;
        f.quad([.193*Math.cos(a),.59+.193*Math.sin(a),.025],[.219*Math.cos(a),.59+.219*Math.sin(a),.025],
          [.219*Math.cos(b),.59+.219*Math.sin(b),.025],[.193*Math.cos(b),.59+.193*Math.sin(b),.025],ink,zinc);
      }
    } else {
      f.box(0,.209,0,w,.422,.23,0xddcdb3,stone);
      for(let j=-9;j<=9;j++) {
        const centre=j*w/20;
        if(mobile) f.panel(centre,(h+low)*.5,0,.047,h-low,white,zinc);
        else f.box(centre,(h+low)*.5,0,.038,h-low,.045,white,zinc);
      }
    }
  } else if(item==='glass') {
    const c=0x248655;
    f.rod([0,.067,0],[0,.928,0],.77,c,0,.749,12);
    f.rod([0,.928,0],[0,1.411,0],.749,c,0,.542,12);
    f.rod([0,1.411,0],[0,1.66,0],.542,0x379263,0,.137,12);
    f.box(0,1.649,0,.301,.067,.301,ink,zinc);
    for(const s of [-1,1]) {
      f.rod([0,1.2,s*.567],[0,1.202,s*.754],.189,ink,0,.169,12);
      f.box(0,.59,s*.77,.36,.404,.027,white);
      f.box(0,.59,s*.79,.157,.223,.027,c);
    }
  } else {
    const tint=item==='blue'?0x2967ab:item==='yellow'?0xe2ac30:0x398465;
    for(const i of [-1,1]) for(const j of [-1,1]) f.box(i*.57,.155,j*.418,.102,.164,.125,ink);
    f.box(0,.704,0,w-.07,.947,d-.06,tint);
    f.box(0,1.21,0,w,.117,d,ink);
    f.box(0,1.327,0,w-.03,.146,d-.049,tint);
    for (const s of [-1,1]) {
      f.box(0,.894,s*.517,.562,.258,.025,white);
      f.box(0,.934,s*.534,.395,.068,.015,tint);
      f.box(0,1.311,s*.526,.656,.077,.034,ink);
    }
  }
}

function frontage(p: ReturnType<typeof plan>,id: number,side: number,canopy: T.Texture,mobile: boolean) {
  const shell=p.plots.find(r=>r[4]===id);
  if(!shell) return;
  const face=edge(shell,side,(side+1)%shell[5][0]);
  const g=groupAt('Carmen Amigo · '+id,face,id), f=new Yard();
  if(id===15780) {
    const blue=0x125396;
    f.box(0,3.027,.149,face.w-.17,.863,.337,blue,zinc);
    f.box(0,2.561,.209,face.w-.11,.083,.46,white,zinc);
    f.box(0,3.468,.178,face.w-.08,.078,.405,white,zinc);
    for(const s of [-1,1]) {
      f.box(s*(face.w*.5-.211),1.324,.102,.303,2.57,.246,blue,zinc);
      f.box(s*5.617,3.014,.327,2.32,.179,.046,white);
    }
    board(g,0,3.021,.33,5.23,.816,ctx=>{
      ctx.fillStyle='#135198';
      ctx.fillRect(0,0,1024,256);
      ctx.fillStyle='white';
      ctx.fillRect(25,41,134,48);
      ctx.fillRect(153,64,15,66);
      ctx.fillRect(87,119,81,12);
      ctx.fillRect(87,119,14,103);
      ctx.font='bold 118px Arial';
      ctx.fillText('PINTURAS',225,173,762);
    });
  } else {
    for(const y of [3.01,6.21,9.42]) f.box(0,y,.046,face.w-.113,.183,.114,0xad463b);
  }
  furnish(g,f,[],canopy,mobile);
  g.userData.carmenRange=mobile?142:211;
  return g;
}

export function carmenAmigo(data: Valley,cx: number,mobile: boolean,canopy: T.Texture) {
  const p=plan(data),f=new Yard(),heads: Spray[]=[];
  const group=groupAt('Carmen Amigo · paseo '+cx,{x:cx,z:base(cx),yaw:0});
  surfaces(f,p,cx);
  for(const item of p.items) if(item.x>=cx-70 && item.x<cx+70) dress(f,heads,item,cx,mobile);
  const groups:T.Group[]=[];
  if(f.pos.length) {
    furnish(group,f,heads,canopy,mobile);
    group.userData.carmenRange=mobile?230:319;
    groups.push(group);
  }
  const front=cx===2190?frontage(p,14625,0,canopy,mobile):cx===2750?frontage(p,15780,4,canopy,mobile):undefined;
  if(front) groups.push(front);
  return groups;
}
