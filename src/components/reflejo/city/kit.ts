import { projects } from '../../../lib/projects';
import type { City, Part, Place, Surface } from './types';

const businessNames=new Map(projects.map(({id,name})=>[id,name]));
export type Paint = readonly [Surface, string];
export type Detail = Partial<Pick<Part, 'automobile'|'breakaway'|'carrier'|'detail'|'shape'|'tread'|'roof'|'rope'|'canvas'|'annulus'|'solid'|'fixed'|'rx'|'ry'|'rz'|'group'|'text'|'ink'|'brand'|'entrance'|'showroom'|'decal'|'opaque'|'foliage'|'map'|'serif'>>;
export const Q = Math.PI / 2;
export const sides = [-1, 1] as const;
export const trim = {solid:false} as const;
export const ground = {solid:false, fixed:true} as const;

// Pigment swatches are intentionally quieter than the illuminated surfaces.
// Colours are shared across scales, from city silhouettes to a cut sill.
export const p = {
  chalk:['lime','#d8cbb1'], white:['lime','#f0eadc'], cream:['lime','#c9b797'],
  ochre:['lime','#ba8551'], sand:['stone','#bca78d'], stone:['stone','#857b71'],
  dust:['stone','#b5a28c'], road:['slate','#444948'], salt:['stone','#c6bdab'],
  brick:['brick','#934e36'], clay:['brick','#944a32'], rust:['brick','#774332'],
  terracotta:['tile','#ac654b'], coral:['steel','#b7402c'], pink:['lime','#bd8569'],
  pinkTile:['tile','#bd7c66'], ivory:['tile','#e8dec8'], weed:['plant','#344932'],
  olive:['plant','#7d8247'], leaf:['plant','#4e6432'], pine:['plant','#273e33'],
  timber:['wood','#65432b'], oak:['wood','#94623d'], maple:['wood','#b78b59'],
  walnut:['wood','#40291c'], blue:['steel','#3e5460'], steel:['steel','#343e40'],
  iron:['steel','#1f2726'], dark:['slate','#384240'], shadow:['slate','#222b29'],
  zinc:['steel','#718184'], nickel:['steel','#b8c2bc'], rubber:['rubber','#202223'],
  glass:['glass','#779297'], sea:['glass','#415e62'], mirror:['glass','#acbec2'],
  aqua:['tile','#608d86'], sky:['lime','#90a5a1'], mint:['tile','#9caf9e'],
  teal:['tile','#315851'], petrol:['steel','#213f40'], cobalt:['tile','#27496a'],
  gold:['gold','#a27941'], sun:['steel','#da982f'], brass:['gold','#cfa55f'],
  light:['light','#ffd69b'], red:['steel','#87362e'], redAwning:['cloth','#ae4a37'],
  linen:['cloth','#e4dcc8'], yellow:['cloth','#bd8336'], sage:['cloth','#627968'],
  lead:['steel','#596261'], verdigris:['steel','#3c5a53'], patina:['steel','#476a63'],
  cornice:['stone','#d6cbb6'], limestone:['stone','#d2c4a9'], dressed:['lime','#c6bda8'],
  brickDark:['brick','#723a2d'], putty:['lime','#d5d0be'], soot:['slate','#212823'],
  ironBlue:['steel','#243333'], bronze:['gold','#8c622f'], bronzeDark:['steel','#4a4134'],
  paving:['stone','#a7a194'], curb:['stone','#8b877d'], asphalt:['slate','#434446'],
  slate:['slate','#515758'], paper:['cloth','#e1d6b8'], russet:['wood','#673929'],
  plaster:['lime','#b9ac9d'], ash:['lime','#8e8d86'], coal:['slate','#333936'],
} as const satisfies Record<string,Paint>;

// Local coordinates are in metres. +Z is always the outer face of a shop.
// Blocks are quarter-turned as a whole, keeping the collision boxes of doors exact.
export class Frame {
  private readonly c:number;
  private readonly s:number;
  constructor(readonly city:City, readonly x=0, readonly y=0, readonly z=0, readonly yaw=0,private readonly detail?:Part['detail']){
    this.c=Math.round(Math.cos(yaw));
    this.s=Math.round(Math.sin(yaw));
  }
  private locate(x:number,z:number){
    return {x:this.x+x*this.c+z*this.s, z:this.z+z*this.c-x*this.s};
  }
  /** Build a visual-only layer on one physical part. */
  trimOn(host:Part,detail?:Part['detail']){
    host.extra??=[];
    return new Frame({parts:host.extra,places:[]},this.x,this.y,this.z,this.yaw,detail);
  }
  at(x:number,y:number,z:number,turn=0){
    const t=this.locate(x,z);
    return new Frame(this.city,t.x,y+this.y,t.z,this.yaw+turn*Q,this.detail);
  }
  business(id:string,zone:string,hint:string,project:string,x=0,z=8):Place{
    const name=businessNames.get(project);
    if(!name) throw new Error('Distrito sin proyecto: '+project);
    return this.visit(id,name,zone,hint,project,x,z);
  }
  visit(id:string,name:string,zone:string,hint:string,project?:string,x=0,z=8):Place{
    const place={id,name,zone,hint,project,...this.locate(x,z),yaw:this.yaw};
    this.city.places.push(place);
    return place;
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,paint:Paint,detail:Detail={}){
    const part:Part={
      ...this.locate(x,z), y:this.y+y,w,h,d,
      surface:paint[0],color:paint[1],...detail,
    };
    // Flexible leaves move aside. Their trunk, planter and supporting rails
    // keep their own full collision, even after the canopy has been removed.
    if(part.foliage)part.solid=false;
    if(this.detail&&!part.detail)part.detail=this.detail;
    // XYZ Euler: a quarter turn maps local pitch onto the opposite roll axis.
    if(this.yaw){
      const pitch=detail.rx||0;
      const tilt=detail.ry||0;
      if(pitch && tilt) throw new Error('Compound pitch must be authored in world coordinates');
      part.ry=this.yaw+tilt;
      if(pitch){
        if(!this.s)part.rx=pitch*this.c;
        else {
          part.rx=Q*Math.sign(pitch);
          part.ry=this.s*(Q-Math.abs(pitch));
          part.rz=(detail.rz||0)-part.rx*this.s;
        }
      }
    }
    this.city.parts.push(part);
    return part;
  }
  animate(part:Part,x:number,y:number,z:number,axis:'x'|'y'|'z',rate:number,swing?:number,phase?:number){
    const t=this.locate(x,z);
    part.solid=false;
    part.motion={pivot:[t.x,this.y+y,t.z],axis,rate,swing,phase};
  }
  pole(x:number,y:number,z:number,w:number,h:number,paint:Paint,detail:Detail={}){
    const shape=w<.129?'dowel':'cylinder';
    return this.box(x,y,z,w,h,w,paint,{shape,...detail});
  }
  orb(x:number,y:number,z:number,w:number,h:number,d:number,paint:Paint,detail:Detail={}){
    const shape=Math.max(w,h,d)<.199?'bead':'sphere';
    return this.box(x,y,z,w,h,d,paint,{shape,...detail});
  }
  sign(x:number,y:number,z:number,w:number,h:number,text:string,bg:Paint=p.petrol,ink:Paint=p.ivory){
    return this.box(x,y,z,w,h,.14,bg,{...trim,text,ink:ink[1]});
  }
  pave(x:number,z:number,w:number,d:number,paint:Paint,top=.035,angle=0){
    return this.box(x,top-.025,z,w,.05,d,paint,{...ground,ry:angle});
  }
}

/** Staircase starts at the origin and goes north, landing at -run. */
export function stairs(f:Frame,width:number,rise:number,count:number,run:number,paint:Paint=p.sand){
  for(let i=0;i<count;i++){
    const h=(i+1)*rise/count;
    f.box(0,h/2,-(i+.5)*run/count,width,h,run/count,paint,{tread:rise/count});
  }
}

/** Flat slab with seams. Slabs can be broken into independently accessible holes. */
export function slab(f:Frame,w:number,d:number,cols:number,rows:number,paint:Paint,h=.24){
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    f.box(((i+.5)/cols-.5)*w,-h/2,((j+.5)/rows-.5)*d,w/cols,h,d/rows,paint);
  }
}
