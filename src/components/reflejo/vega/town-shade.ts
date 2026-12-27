import * as T from 'three';
import {cellSize, field, sector, type Valley, type Shell} from './data';
import type {Masking} from './masking';

// A single channel at 1.5 m per texel. The page covers a 768 m square.
// Keep the previous page live while a new one is rasterised, in small
// batches, after a 78 m move. No depth pass or framebuffer readback.
const side = 512, step = 1.5, half = side*step/2;
function page() {
  return {
    left:Infinity, top:Infinity,
    samples:new Uint8Array(side*side),
    owner:new Uint16Array(side*side),
  };
}
type Page = ReturnType<typeof page>;
function stamp(p:Page, row:Shell) {
  const [height,,,,id,,xy,tri] = row;
  const h = Math.min(255, Math.round(height*.06));
  for (let k=0;k<tri.length;k+=3) {
    const a=tri[k]*2,b=tri[k+1]*2,c=tri[k+2]*2;
    const ax=(xy[a]*.01-p.left)/step-.5, az=(xy[a+1]*.01-p.top)/step-.5;
    const bx=(xy[b]*.01-p.left)/step-.5, bz=(xy[b+1]*.01-p.top)/step-.5;
    const cx=(xy[c]*.01-p.left)/step-.5, cz=(xy[c+1]*.01-p.top)/step-.5;
    const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(side-1,Math.floor(Math.max(ax,bx,cx)));
    const n=Math.max(0,Math.ceil(Math.min(az,bz,cz))),s=Math.min(side-1,Math.floor(Math.max(az,bz,cz)));
    if (r<l || s<n) continue;
    const ux=bx-ax, uz=bz-az, vx=cx-ax, vz=cz-az, det=ux*vz-uz*vx;
    if (Math.abs(det)<.00001) continue;
    for (let j=n;j<=s;j++) for (let i=l;i<=r;i++) {
      const t=j*side+i;
      if (p.samples[t]>=h) continue;
      const u=((i-ax)*vz-(j-az)*vx)/det;
      if (u<0 || u>1) continue;
      const v=((j-az)*ux-(i-ax)*uz)/det;
      if (v<0 || u+v>1) continue;
      p.samples[t]=h;
      p.owner[t]=id;
    }
  }
}

export function townShade(data:Valley,masks:Masking) {
  let front=page(),work=page();
  const origin=new T.Vector3();
  const texture=new T.DataTexture(front.samples,side,side,T.RedFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const queue:Shell[][]=[];
  const dist=(p:Page,x:number,z:number)=>Math.max(Math.abs(p.left+half-x),Math.abs(p.top+half-z));
  function start(x:number,z:number) {
    work.left=Math.round(x/step)*step-half;
    work.top=Math.round(z/step)*step-half;
    work.samples.fill(0);
    work.owner.fill(0);
    queue.length=0;
    for(let i=field(x-half-cellSize);i<=field(x+half+cellSize);i++)
      for(let j=field(z-half-cellSize);j<=field(z+half+cellSize);j++) {
        const rows=data.tiles[sector(i,j)]?.[0];
        if(rows?.length)queue.push(rows);
      }
  }
  function update(x:number,z:number,active:boolean) {
    if (!active||x<890||x>6320||z< -2980||z>2860) {origin.z=0;return;}
    if (dist(front,x,z)>78 && (!queue.length||dist(work,x,z)>170)) start(x,z);
    if (queue.length) {
      const until=performance.now()+.46;
      do {
        for(const row of queue.pop()!) if(!masks.has(row[4]))stamp(work,row);
      } while(queue.length&&performance.now()<until);
      if (!queue.length) {
        const old=front; front=work; work=old;
        texture.image.data=front.samples;
        texture.needsUpdate=true;
        origin.set(front.left,front.top,1);
      }
    }
    origin.z=dist(front,x,z)<=110?1:0;
  }
  function damage(row:Shell, hidden:boolean) {
    const id=row[4], xy=row[6];
    for(const p of [front,work]) {
      if(!Number.isFinite(p.left))continue;
      let l=side,r=-1,n=side,s=-1;
      for(let i=0;i<xy.length;i+=2){
        const x=(xy[i]*.01-p.left)/step, z=(xy[i+1]*.01-p.top)/step;
        l=Math.min(l,Math.floor(x)); r=Math.max(r,Math.ceil(x));
        n=Math.min(n,Math.floor(z)); s=Math.max(s,Math.ceil(z));
      }
      if(r<0||s<0||l>=side||n>=side)continue;
      if(!hidden)stamp(p,row);
      else for(let j=Math.max(n,0);j<=Math.min(s,side-1);j++)for(let i=Math.max(l,0);i<=Math.min(r,side-1);i++){
        const t=j*side+i;
        if(p.owner[t]===id)p.samples[t]=0;
      }
      if(p===front)texture.needsUpdate=true;
      if(!queue.length)break;
    }
  }
  return {update,damage,origin,texture,dispose(){texture.dispose();queue.length=0;}};
}

// Keep the real shadow camera in charge nearby. Beyond it sample along
// coast.ts's direction, preserving skylight and indoor materials.
export const shadeGLSL = `
#ifdef TOWN_SHADE
  if(townOrigin.z>.5 && wallDistance>38. && wallDistance<260. &&
    (pattern==7. || pattern==3. || pattern==1. || elevationCode>=0. || pattern==28. || pattern==29.)){
    vec2 uvShade=(vStreetWorld.xz-townOrigin.xy)/768.;
    vec2 lightStep=vec2(.72,.52)/768.;
    vec3 canopyM=vec3(
      textureLod(townHeights,uvShade+lightStep*4.,0.).r,
      textureLod(townHeights,uvShade+lightStep*10.,0.).r,
      textureLod(townHeights,uvShade+lightStep*19.,0.).r
    )*42.5;
    vec3 shadow=smoothstep(vec3(-.25),vec3(1.09),
      canopyM-vStreetWorld.y-vec3(1.556,3.89,7.391)-.31);
    float shelter=max(shadow.x,max(.91*shadow.y,.82*shadow.z));
    float obscured=shelter*smoothstep(38.,64.,wallDistance)*(1.-smoothstep(175.,260.,wallDistance));
    reflectedLight.directDiffuse*=1.-.79*obscured;
    reflectedLight.directSpecular*=1.-.77*obscured;
    reflectedLight.indirectDiffuse*=1.-.08*obscured;
  }
#endif`;
