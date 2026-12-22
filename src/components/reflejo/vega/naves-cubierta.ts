import type { Vector3 } from 'three';
import type { Shell } from './data';
import type { Batch } from './geometry';

const zinc = [0x9ea5a8,0xb7b9b6,0xa9a89f,0x939698,0xb0aaa2,0xa8afb1];

// One metre per UV unit. U follows the ridge, V points down the two
// slopes. A non-rectangular industrial lot uses its longest outside wall.
export function sheetMetal(row: Shell, pitch?: readonly Vector3[]) {
  const [, , , , id, rings, xy] = row;
  let x=0, z=0, dx=0, dz=0;
  if (pitch) {
    const a=pitch[4], b=pitch[5];
    x=(a.x+b.x)*.5; z=(a.z+b.z)*.5;
    dx=b.x-a.x; dz=b.z-a.z;
  } else {
    let longest=0;
    for(let i=0;i<rings[0]*2;i+=2){
      const j=(i+2)%(rings[0]*2);
      const u=xy[j]-xy[i], v=xy[j+1]-xy[i+1];
      if(u*u+v*v>longest){
        longest=u*u+v*v; dx=u; dz=v;
      }
      x+=xy[i]; z+=xy[i+1];
    }
    x*=.01/rings[0]; z*=.01/rings[0];
  }
  const length=Math.hypot(dx,dz)||1;
  const c=dx/length,s=dz/length;
  // Daylight strips only in broad, simple roof planes. They must not be
  // cut in half at the end walls or run into a courtyard.
  let skylights=rings.length===1 && rings[0]===4;
  if(skylights){
    let lo=Infinity,hi=0;
    for(let i=0;i<8;i+=2){
      const a=xy[i]*.01-x, b=xy[i+1]*.01-z;
      const along=Math.abs(a*c+b*s), across=Math.abs(b*c-a*s);
      lo=Math.min(lo,along); hi=Math.max(hi,along);
      if(across<4.64)skylights=false;
    }
    if(lo<5.7 || lo-1 < Math.floor((hi+.65)/8.64)*8.64)skylights=false;
  }
  return (batch:Batch, u:number, height:number, v:number)=>{
    const a=u-x, b=v-z;
    batch.point(u,height,v,zinc[id%zinc.length],a*c+b*s,b*c-a*s,skylights?29:28);
  };
}

export const shedFinish = `
  if(pattern==28.||pattern==29.){
    float up=dot(normal,viewMatrix[1].xyz);
    bool endWall=abs(up)<.37;
    vec2 uv=endWall?vec2(vRegion.y,vStreetWorld.y):vRegion.xy;
    vec2 aa=min(vec2(.27),bathAA*.5);
    float rad=endWall?aa.y:aa.x;
    float fold=fract(uv.x/.18+.5)-.5;
    float fade=1.-smoothstep(.012,.077,rad);
    float rib=fade*(1.-smoothstep(.087,.208,abs(fold)));
    float roll=fade*fold*(1.-smoothstep(.12,.27,abs(fold)));
    float panel=abs(fract(uv.x/1.08+.5)-.5)*1.08;
    float seam=(1.-smoothstep(.007-rad,.016+rad,panel))*(1.-smoothstep(.04,.24,rad));
    float speck=pigmentChip(floor(vec2(uv.x/.18,uv.y/3.17)));
    float age=pigmentChip(vec2(floor(uv.x/1.08),.5));
    float lap=abs(fract(uv.y/4.32+.5)-.5)*4.32;
    float joint=1.-smoothstep(.016-aa.y,.041+aa.y,lap);
    float cap=(1.-smoothstep(.134-aa.y,.17+aa.y,abs(uv.y)))*float(!endWall);
    float grime=(1.-age)*.136+(.5-speck)*.103*fade;
    diffuseColor.rgb*=1.067+.213*rib-1.715*roll-.427*seam-.381*joint-grime;
    diffuseColor.rgb*=1.-.219*cap-.096*storm;
    roughnessFactor=.52-.233*storm+.09*age;
    metalnessFactor=.217;
    if(!endWall){
      normal=vegaBump(px,py,stu,stv,normal,vec2(2.55*roll,0.));
      if(pattern==29.&&up>.37){
        vec2 st=vec2(abs(fract(uv.x/8.64+.5)-.5)*8.64,abs(abs(uv.y)-2.57));
        vec2 dist=st-vec2(.51,1.416);
        vec2 curb=1.-smoothstep(.064-aa,.078+aa,dist);
        vec2 pane=1.-smoothstep(-aa,.005+aa,dist);
        float sky=pane.x*pane.y;
        float frame=1.-smoothstep(.022-aa.y,.044+aa.y,st.y);
        vec3 opal=vec3(.444,.59,.63)*(.941+.151*rib-.453*frame);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.092,.127,.144),curb.x*curb.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,opal,sky);
        totalEmissiveRadiance+=vec3(.091,.123,.153)*sky*(1.-frame)*(.81+.44*dusk);
        roughnessFactor=mix(roughnessFactor,.23,sky);
      }
    }
  }
`;
