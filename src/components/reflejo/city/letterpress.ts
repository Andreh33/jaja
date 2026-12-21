import { Frame, Q, p, sides, trim, type Paint } from './kit';

// The marquees and projecting signs are measured in metres; only the panel
// carries text so sign artwork follows the breakable face in local +Z.
export function marquee(f:Frame,project:string,label:string,w:number,h:number,paint:Paint=p.ironBlue,address=true){
  const face=f.sign(0,0,0,w,h,label,paint,p.white);
  face.brand=project;
  if(address)face.entrance=true;
  const housing=f.trimOn(face);
  housing.box(0,0,-.153,w+.133,h+.114,.195,paint,{map:'esmalte'});
  for(const s of sides){
    housing.box(0,h*.5*s,-.044,w+.201,.068,.254,paint);
    housing.box((w*.5+.027)*s,0,-.044,.056,h+.09,.254,paint);
    housing.box(0,(h*.5+.026)*s,.079,w+.172,.019,.016,p.nickel);
  }
  return face;
}

export function blade(f:Frame,project:string,label:string,span:number,h:number,paint:Paint=p.ironBlue){
  const stem=f.box(0,h*.5+.201,span*.5+.191,.138,.146,span+.672,paint);
  const a=f.trimOn(stem);
  a.box(0,h*.5+.03,.016,.25,.627,.176,paint);
  a.box(0,h*.5+.024,.308,.095,.105,.692,paint,{rx:-.524});
  for(const z of [.371,span+.131])a.box(0,h*.5+.07,z,.054,.243,.059,p.bronze);
  const support=f.box(0,0,span*.5+.247,.124,h+.112,span+.128,paint);
  const m=f.trimOn(support);
  for(const s of sides){
    m.box(0,s*(h+.098)*.5,span*.5+.247,.222,.044,span+.119,paint);
    const face=f.at(.039*s,0,span*.5+.247,s);
    face.sign(0,0,0,span,h,label,paint,p.ivory).brand=project;
  }
}

// A display has just one physics ID. The rebate and its spot have no depth
// fighting with the photo painted on the front. Behind is a mounting box.
export function exhibit(f:Frame,project:string,slot:number,w=2.783,h=1.69,paint:Paint=p.ironBlue,lit=true){
  const front=f.box(0,0,0,w,h,.146,p.paper,{...trim,showroom:{project,slot}});
  const m=f.trimOn(front);
  m.box(0,0,-.099,w+.148,h+.149,.089,paint);
  for(const s of sides){
    m.box((w*.5+.035)*s,0,.033,.059,h+.159,.164,paint);
    m.box(0,(h*.5+.036)*s,.033,w+.169,.059,.165,paint);
  }
  if(lit){
    m.box(0,h*.5+.19,.122,.069,.059,.518,p.ironBlue);
    m.box(0,h*.5+.154,.376,w*.544,.083,.15,paint,{rx:.29});
    m.box(0,h*.5+.109,.359,w*.51,.033,.108,p.light,{rx:.29});
  }
  return front;
}

/** Street-side identity monolith on its own plinth, not a floating UI marker. */
export function post(f:Frame,project:string,label:string,w:number,h:number,paint:Paint=p.iron,address=false){
  const pier=f.box(0,h*.5+.44,0,w+.142,h+.88,.277,paint);
  const casework=f.trimOn(pier);
  casework.box(0,.134,0,w+.283,.273,.498,p.curb);
  casework.box(0,.291,0,w+.198,.061,.377,p.ironBlue);
  casework.box(0,h+.871,0,w+.192,.056,.323,p.nickel);
  for(const s of sides)casework.box((w*.5+.054)*s,h*.5+.612,.139,.032,h+.416,.038,p.light);
  const face=f.sign(0,h*.5+.701,.208,w,h,label,paint,p.ivory);
  face.brand=project;
  if(address)face.entrance=true;
  return face;
}

export function railLight(f:Frame,w:number,n:number){
  const spine=f.box(0,0,0,w,.082,.094,p.ironBlue,trim);
  const lamps=f.trimOn(spine);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*w/n;
    lamps.pole(x,-.081,0,.046,.179,p.iron);
    lamps.pole(x,-.2,.051,.157,.262,p.iron,{rx:-.422});
    lamps.pole(x,-.314,.103,.124,.022,p.light,{rx:-.422});
  }
}

/** Sloping hood on a narrow ribbon with a concealed filament. */
export function linearLight(f:Frame,w:number,paint:Paint=p.ironBlue){
  const body=f.box(0,0,0,w,.112,.218,paint);
  const a=f.trimOn(body);
  a.box(0,-.058,0,w-.173,.041,.124,p.light);
  for(const s of sides)a.box((w*.5-.169)*s,.077,-.13,.098,.179,.379,p.zinc);
}

export function stud(f:Frame,paint:Paint=p.nickel){
  f.pole(0,0,0,.056,.049,paint,{rx:Q});
}