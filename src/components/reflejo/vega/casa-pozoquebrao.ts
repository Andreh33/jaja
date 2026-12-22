import type { Front, Part } from './facades';
import type { Batch } from './geometry';
import type { Shell } from './data';

export const casaPozoquebrao = (id?: number) => id===16759 || id===16760 || id===16761;
export const cal = 0xf9f8f6;
const granito = 0xa5a5a2, grafito = 0x24282c, vierteaguas = 0xe9e9e5;

// Preserve the survey, party walls and portal cuts underneath the individual
// street details. Both returns of the recessed corner have the same skirting.
export function muroPozo(b: Batch, x: number, z: number, u: number, v: number, base: number, top: number) {
  if (base < .65) b.wall(x,z,u,v,base,.65,granito,14,.62,.97);
  b.wall(x,z,u,v,Math.max(base,.65),top,cal,0,base<.65?.87:.78,1.04);
}

export function azoteaPozo(b: Batch, row: Shell) {
  const [height,,,,id,,xy,tri] = row, h=height*.01;
  const start=b.pts.length/3, n=xy.length/2;
  for (let i=0;i<xy.length;i+=2) {
    const x=xy[i]*.01, z=xy[i+1]*.01;
    b.point(x,h,z,0xe9e7e0,x*.44,z*.44,0);
  }
  for (let i=0;i<tri.length;i+=3) b.ids.push(start+tri[i],start+tri[i+2],start+tri[i+1]);
  // One continuous mitred coping around each footprint, including the recess.
  const top = h+(id===16761?.28:id===16759?.68:.72);
  const corners=Array.from({length:n},(_,i)=>{
    const x=xy[i*2]*.01,z=xy[i*2+1]*.01;
    const axis=(j:number)=>{
      const dx=xy[j*2]*.01-x, dz=xy[j*2+1]*.01-z, len=Math.hypot(dx,dz);
      return [dx/len,dz/len];
    };
    const [a,c]=axis((i+n-1)%n), [d,e]=axis((i+1)%n);
    const t=.153/(1-a*d-c*e);
    return {x,z,u:x+(c-e)*t,v:z+(d-a)*t};
  });
  for (const [i,corner] of corners.entries()) {
    // At the two party lines the higher walls close the roof. The fascia
    // of the cantilever replaces the recessed perimeter on the street.
    if ((id===16760 && i===1) || (id===16759 && i===2)) continue;
    const q=corners[(i+1)%n];
    let a=corner;
    if (id===16760 && (i===2 || i===4)) {
      // Only part of the rear edge is shared with the taller volume.
      const dx=q.x-corner.x, dz=q.z-corner.z;
      const t=(i===2 ? 1.24 : 9.02)/Math.hypot(dx,dz);
      a={x:corner.x+dx*t,z:corner.z+dz*t,u:corner.u+dx*t,v:corner.v+dz*t};
      b.wall(a.x,a.z,a.u,a.v,h,top,cal);
    }
    b.wall(a.x,a.z,q.x,q.z,h,top,cal,0,1.04,1.07);
    b.wall(q.u,q.v,a.u,a.v,h,top,cal,0,.68,.98);
    const k=b.pts.length/3;
    for (const [x,z] of [[a.x,a.z],[a.u,a.v],[q.u,q.v],[q.x,q.z]])
      b.point(x,top,z,vierteaguas,x,z,0);
    b.ids.push(k,k+1,k+2,k,k+2,k+3);
  }
}

// Distances in the frame of each cadastral edge. z is the exposed face.
// The central cuts are left to openStore, as for the other playable homes.
export function fachadaPozo(f: Front, mobile: boolean): Part[] {
  const parts: Part[] = [], half=f.w/2;
  function put(x:number,y:number,z:number,w:number,h:number,d:number,colour:number,code=1,seed=.45) {
    const p: Part={x,y,z,w,h,d,colour,code,seed,bottom:.86,top:1.02,rx:0,rz:0};
    parts.push(p);
    return p;
  }
  const sill=.65, face=.125;
  const band=(l:number,r:number,base:number,top:number)=>{
    if (r-l<.002 || top-base<.002) return;
    put((l+r)*.5,(top+base)*.5,face,r-l,top-base,face-.004,cal);
  };
  put(0,sill*.5,face+.015,f.w,sill,.136,granito,2);
  put(0,sill-.009,face+.033,f.w,.018,.052,0xbebebb,15);
  function light(x:number,w:number,base:number,top:number,barred:boolean) {
    const y=(base+top)/2,h=top-base, salt=.183+Math.abs(x)*.167;
    put(x,y,.036,w,h,.032,0x15191e,9);
    put(x,y,.046,w-.061,h-.076,0,barred?0x253036:0x688193,0);
    put(x,y,.052,w-.064,h-.079,0,0xffffff,30,salt);
    for (const s of [-1,1]) {
      put(x+s*(w/2-.014),y,.065,.028,h,.054,grafito,13);
      put(x,y+s*(h/2-.016),.066,w-.048,.032,.054,grafito,13);
    }
    put(x,base-.014,.166,w+.029,.028,.157,vierteaguas,15);
    if (!barred) return;
    const rails = Math.floor(h/.119);
    for (let j=1;j<=rails;j++)
      put(x,base+h*j/(rails+1),.101,w,.018,mobile?0:.026,0x202426,9);
    if (w>.85) for (let i=-3;i<=3;i++)
      put(x+i*w/8,y,.111,.017,h,mobile?0:.021,grafito,9);
  }
  function course(base:number,top:number,centres:number[],w:number,barred:boolean) {
    let last=-half;
    for (const x of centres) {
      band(last,x-w/2,base,top);
      light(x,w,base,top,barred);
      last=x+w/2;
    }
    band(last,half,base,top);
  }
  if (f.shellId===16761) {
    const top=f.h+.28;
    band(-half,half,sill,.737);
    course(.737,2.095,[half-.87],.475,true);
    band(-half,half,2.095,3.825);
    course(3.825,5.463,[-3,-1,1,3].map(i=>i*f.w/8),.462,false);
    band(-half,half,5.463,top);
    // Upper return in the shade of a short visor. The two leaves face the
    // terrace, perpendicular to the four fixed panes on the street.
    for (const s of [-1,1]) {
      const z=-1.24+s*.472;
      put(half+.016,4.87,z+.017,.936,2.255,.034,grafito,13).ry=Math.PI/2;
      put(half+.038,4.87,z,.858,2.156,0,0x455662,6).ry=Math.PI/2;
    }
    put(half+.665,6.91,.124,1.34,.546,2.85,cal).roof=true;
    put(half+.68,6.615,.12,1.31,.05,2.78,0xe0ded8,15).roof=true;
    for (const z of [-.47,-1.98])
      put(half+.34,6.575,z,.087,.022,.087,0xffefd5,27).roof=true;
  } else if (f.shellId===16759) {
    band(-half,half,sill,.782);
    course(.782,2.103,[-1.425,1.425],1.057,true);
    band(-half,half,2.103,f.h+.68);
  } else if (f.edgeId===1) {
    // The survey already recesses this wall 2 m behind the neighbouring bay.
    band(-half,half,sill,.831);
    course(.831,2.104,[-.979,.979],.46,true);
    band(-half,half,2.104,2.976);
    put(0,2.414,.198,.087,.115,.084,grafito,13);
    put(0,2.374,.2,.068,.022,.067,0xffefce,27);
    // A solid slab continues round the corner. Keep its top open behind
    // the parapet so it reads as a terrace when viewed from above.
    put(.01,3.337,1.228,f.w+.04,.724,1.259,cal);
    put(.01,2.95,1.383,f.w+.039,.05,1.41,0xe3e0da,15);
    put(.01,(f.h+.72+2.975)/2,1.4,f.w+.04,f.h+.72-2.975,.173,cal).roof=true;
    put(half-.054,f.h+.36,1.238,.167,.72,1.4,cal).roof=true;
    put(.01,f.h+.017,1.236,f.w-.13,.035,1.243,0xd4d0c8,15).roof=true;
    put(0,2.99,1.362,f.w,.021,.021,0xbab9b6,13);
    for (const x of [-1.12,1.12]) put(x,2.916,.931,.094,.023,.094,0xfff1d4,27);
  } else {
    // Cycle-path elevation. The roll-up garage sits to the right as seen
    // from the road, clear of the separate, playable pedestrian entrance.
    const x=half-2.839,w=4.5;
    band(-half,x-w/2,sill,2.58);
    band(x+w/2,half,sill,2.58);
    band(-half,half,2.58,f.h+.72);
    put(x,1.31,.153,w,2.54,.148,0x242628,9);
    const n=19,step=2.445/n;
    for (let i=0;i<n;i++) {
      const y=.091+(i+.5)*step;
      put(x,y,.17,w-.164,step-.009,.027,0x424649,13);
      if (!mobile) put(x,y+step*.405,.178,w-.172,.009,.014,0x5c6061,13);
    }
    for (const s of [-1,1]) put(x+s*(w/2-.042),1.306,.193,.084,2.55,.105,grafito,13);
    put(x,2.58,.2,w+.067,.078,.147,0x35373a,13);
    put(x,.064,.186,w-.149,.064,.085,0x191c1e,9);
  }
  return parts;
}
