import { Frame, Q, p, sides, type Paint } from '../kit';

// The civic palace spans two offices either side of the council hall. All
// elevations, galleries and stair arrivals share the same structural grid.
export const first = .96, storey = 5.56, terrace = first + storey * 3;
export const bay = 5.86, span = 5.525, wing = 14, outer = wing + 4 * bay;
export const south = -3.2, north = south - 8 * span;
export const sideDoor = south - 3.5 * span;
export const aisle = 11.76;
export const ink: Paint=['steel','#1e3940'];
export const biscuit: Paint=['stone','#cab69b'];
export const alabaster:Paint=['stone','#ddd2bd'];
export const breccia:Paint=['stone','#998673'];
export const maroon:Paint=['tile','#874636'];
export const copper:Paint=['steel','#446d61'];
export const moss:Paint=['tile','#345749'];
export const porcelain:Paint=['tile','#ded8bd'];
export const gilt:Paint=['gold','#bb9247'];
export const pale:Paint=['lime','#e5d7b8'];
export const stucco:Paint=['lime','#bc815a'];
export const walnut:Paint=['wood','#543424'];

export function tablet(f:Frame,width:number,height:number,text:string,colour:Paint=ink){
  const face=f.sign(0,0,0,width,height,text,colour,porcelain);
  face.serif=true;
  const border=f.trimOn(face,'medium');
  border.box(0,0,-.076,width+.19,height+.145,.183,alabaster,{map:'losa',shape:'ashlar'});
  for(const s of sides)border.box(0,s*(height*.5+.036),.016,width+.186,.038,.071,gilt);
}

// Every landing is a separate breakable piece with its own underside. Foils
// sit on the stone itself so a missing piece opens a hole in both surfaces.
export function landing(f:Frame,w:number,d:number,thickness=.28,paint:Paint=alabaster){
  const b=f.box(0,-thickness*.5,0,w,thickness,d,paint,{map:'plaza'});
  return f.trimOn(b,'medium');
}

export function ashlars(f:Frame,w:number,d:number,cols:number,rows:number,h:number,paint:Paint=alabaster){
  const dx=w/cols,dz=d/rows;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=landing(f.at((i+.5-cols*.5)*dx,0,(j+.5-rows*.5)*dz),dx,dz,h,paint);
    if(h<=.3){
      a.box(0,-h-.046,0,dx-.135,.124,dz-.137,p.cream,{map:'cal',shape:'ashlar'});
      a.box(0,-h-.122,0,dx-.276,.063,dz-.286,p.chalk,{map:'cal'});
    }
  }
}

export function balusters(f:Frame,w:number,ornate=true){
  const hand=f.box(0,.558,0,w,1.103,.294,biscuit,{map:'losa',shape:'balustrade'});
  const t=f.trimOn(hand,'medium');
  for(const s of sides){
    const x=(w*.5-.135)*s;
    t.box(x,.541,0,.259,1.095,.283,alabaster,{map:'losa'});
    if(ornate){
      t.box(x,.508,.146,.121,.437,.048,breccia,{map:'losa',shape:'ashlar'});
      t.box(x,1.106,0,.293,.123,.338,alabaster,{shape:'moulding'});
    }
  }
  t.box(0,1.081,0,w,.072,.336,p.cornice,{map:'losa',shape:'ashlar'});
}

// Double-acting aprons of cut stone. Material bands and polished copper
// trim are independent of the metric collision shape, a quarter ellipse.
export function portal(f:Frame,w:number,h:number,d:number,paint:Paint=stucco){
  for(const s of sides){
    const bay=f.at(s*w*.25,h*.5,0);
    const ry=s<0?2*Q:0;
    const block=bay.box(0,0,0,w*.5,h,d,paint,{ry,shape:'spandrel'});
    const a=bay.trimOn(block,'medium');
    for(const dir of sides){
      a.box(s*w*.009,-h*.019,d*.5*dir,w*.515,h*.951,.187,alabaster,{ry,map:'losa',shape:'voussoir'});
      a.box(-s*w*.005,-h*.064,d*.512*dir,w*.489,h*.863,.241,biscuit,{ry,map:'losa',shape:'voussoir'});
    }
  }
  const boss=f.box(0,h*.868,0,w*.074,h*.333,d+.311,alabaster,{map:'losa',shape:'keystone'});
  const mould=f.trimOn(boss,'near');
  for(const s of sides)mould.pole(0,h*.862,s*(d*.5+.172),w*.051,.076,gilt,{rx:Q});
}
