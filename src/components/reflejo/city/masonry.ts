import { Frame, Q, p, sides, type Paint } from './kit';

// The small mouldings are expressed in the elevation's local XY plane.
// Their parent is a physical voussoir, pier, sash, lintel or sill.
export function stroke(f:Frame,x0:number,y0:number,x1:number,y1:number,z:number,width:number,depth:number,paint:Paint){
  const dx=x1-x0,dy=y1-y0;
  return f.box((x0+x1)/2,(y0+y1)/2,z,Math.hypot(dx,dy),width,depth,paint,{rz:Math.atan2(dy,dx)});
}

export function arc(f:Frame,rx:number,ry:number,z:number,gauge:number,d:number,paint:Paint,n=12,start=0,end=Math.PI){
  for(let i=0;i<n;i++){
    const a=start+i*(end-start)/n,b=start+(i+1)*(end-start)/n;
    stroke(f,rx*Math.cos(a),ry*Math.sin(a),rx*Math.cos(b),ry*Math.sin(b),z,gauge,d,paint);
  }
}

export function escutcheon(f:Frame,r:number,dark:Paint=p.ironBlue){
  f.pole(0,0,0,2*r,.075,dark,{rx:Q});
  f.pole(0,0,.044,1.76*r,.049,p.brass,{rx:Q});
  f.pole(0,0,.075,1.54*r,.029,dark,{rx:Q});
  for(let j=0;j<4;j++){
    const a=Q*j;
    f.box(.32*r*Math.sin(a),.32*r*Math.cos(a),.098,.39*r,.39*r,.024,p.cornice,{rz:Q*.5});
  }
  f.pole(0,0,.118,.3*r,.026,p.gold,{rx:Q});
}

export function cornice(f:Frame,w:number,projection:number,shade:Paint=p.limestone){
  for (const [y,h,extend] of [
    [-.18,.068,.36],[-.111,.074,.56],[-.022,.114,.73],[.052,.049,.85],[.128,.104,1],
  ]){
    const d=projection*extend;
    f.box(0,y,d*.47,w+d*.26,h,d,shade);
  }
  f.box(0,.202,projection*.486,w+projection*.3,.044,projection*1.12,p.lead);
}

export function pilaster(f:Frame,w:number,h:number,paint:Paint,fluted=false){
  f.box(0,h*.5,.014,w*.86,h,.085,paint);
  f.box(0,h-.19,.063,w*1.08,.245,.21,paint);
  f.box(0,h-.319,.09,w*.99,.058,.17,p.dressed);
  f.box(0,h+.016,.081,w*1.24,.142,.27,p.cornice);
  for(const s of sides)f.box(w*.35*s,h*.5,.083,w*.11,h-.22,.075,p.limestone);
  if(fluted){
    for(let i=-1;i<=1;i++)f.box(w*.155*i,h*.5,.064,w*.083,h-.98,.062,p.dressed);
  }
}

export function plinth(f:Frame,w:number,h:number,paint:Paint=p.stone){
  for(const [relY,relH,d] of [[.11,.22,.21],[.248,.064,.183],[.553,.572,.119],[.853,.071,.173],[.916,.061,.14],[.968,.057,.225]]){
    f.box(0,relY*h,.01,w+.56*d,h*relH,d,paint);
  }
}

export function ironSconce(f:Frame){
  // Back plate set into stone, a forged arm and a weathered metal lantern.
  const brace=f.box(0,.093,.025,.225,.766,.121,p.ironBlue);
  const a=f.trimOn(brace);
  a.box(0,.27,.25,.088,.092,.592,p.iron);
  a.box(0,.049,.227,.072,.062,.61,p.iron,{rx:-.802});
  for(const j of sides)a.pole(0,.11+.295*j,.099,.063,.071,p.bronze,{rx:Q});
  const light=f.pole(0,.622,.513,.349,.565,p.light);
  const casing=f.trimOn(light);
  for(const x of sides)for(const z of sides)casing.box(.155*x,.609,.513+.155*z,.031,.629,.031,p.iron);
  casing.pole(0,.306,.513,.505,.087,p.iron);
  casing.pole(0,.948,.513,.562,.078,p.iron);
  casing.box(0,.964,.513,.536,.364,.536,p.verdigris,{shape:'dome'});
  casing.pole(0,1.179,.513,.11,.14,p.bronzeDark);
  casing.orb(0,1.262,.513,.096,.096,.096,p.brass);
}

export function shutter(f:Frame,w:number,h:number,paint:Paint,count=9){
  f.box(0,0,0,w,h,.064,paint);
  for(const s of sides){
    f.box(w*.446*s,0,.041,w*.11,h,.061,paint);
    f.box(0,h*.477*s,.041,w,.103,.069,paint);
    f.box(-w*.36,h*.321*s,.085,w*.27,.062,.023,p.iron);
  }
  if(count===10){
    f.box(0,0,.041,w*.83,(h-.191)*.973,.087,paint,{shape:'louver'});
    return;
  }
  for(let j=0;j<count;j++)f.box(0,(h-.191)*((j+.5)/count-.5),.041,w*.83,(h-.19)*.683/count,.064,paint,{rx:-.39});
}

export function railing(f:Frame,w:number,h:number,n:number){
  const g=p.ironBlue;
  const courses=Math.max(1,Math.round(n/8));
  for(let i=0;i<courses;i++){
    const span=w/courses;
    f.box(((i+.5)/courses-.5)*w,h*.49,0,span*.811,h,.043,g,{shape:'pickets'});
  }
  for(const i of [-1,0,1]){
    const x=i*w*.5;
    f.box(x,h*.49,0,.084,h,.052,g);
    f.box(x,h-.16,0,.119,.065,.119,p.bronze);
    f.box(x,.12,0,.125,.186,.12,g);
  }
  f.box(0,.094,0,w+.12,.072,.062,g);
  f.box(0,h-.235,0,w+.13,.036,.053,g);
  f.box(0,h-.043,0,w+.14,.094,.084,g);
  f.box(0,h+.012,0,w+.157,.044,.116,p.bronzeDark);
}

export function ridge(f:Frame,len:number,paint:Paint=p.rust){
  const n=Math.ceil(len/.44);
  for(let i=0;i<n;i++)f.pole(0,0,len*((i+.5)/n-.5),.214,len/n-.008,i%3?paint:p.clay,{rx:Q});
}
