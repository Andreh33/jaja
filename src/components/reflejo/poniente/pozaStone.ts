import * as T from 'three';
import {basin,surface,tau} from './pozaPlan';

class Relief {
 private points:number[]=[];
 private colors:number[]=[];
 private lumens:number[]=[];
 private triangles:number[]=[];
 private pigment=new T.Color();
 vertex(x:number,y:number,z:number,hex:number,light:number,bounce=0){
  this.pigment.setHex(hex).multiplyScalar(light);
  this.colors.push(this.pigment.r,this.pigment.g,this.pigment.b);
  this.lumens.push(bounce);
  this.points.push(x,y,z);
  return this.lumens.length-1;
 }
 tri(a:number,b:number,c:number){this.triangles.push(a,b,c)}
 face(a:number,b:number,c:number,d:number){
  this.triangles.push(a,b,c,a,c,d);
 }
 build(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
  g.setAttribute('mineral',new T.Float32BufferAttribute(this.lumens,1));
  g.setIndex(this.triangles);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
 }
}

// Thirteen fluted ribs grow from a single hinge. The raised ends have a
// separate beaded moulding to catch the oil lamps on either side of the arch.
export function venera(){
 const mesh=new Relief();
 const count=13*8;
 const hinge=mesh.vertex(0,1.88,-3.488,0x85461b,.71,.22);
 let previous:number[]=[];
 for(let j=1;j<=22;j++){
  const row=[],r=j/22;
  for(let i=0;i<=count;i++){
   const a=(i/count-.5)*Math.PI*.921;
   const flute=Math.sin(i*Math.PI/8)**2;
   const width=r*(1.281+.091*flute);
   const roll=Math.sin(Math.PI*r);
   const x=width*Math.sin(a),y=1.88+width*Math.cos(a);
   const z=-3.504+.016+.165*roll+.098*r*flute+.053*r;
   const tone=.61+.34*flute+.055*Math.sin(i+3*j);
   const trim=j===21||j===2;
   row.push(mesh.vertex(x,y,z,trim?0xb59146:0xf0dbae,tone,.14*flute+.11*roll));
   if(i&&j===1)mesh.tri(hinge,row[i-1],row[i]);
   else if(i)mesh.face(previous[i-1],row[i-1],row[i],previous[i]);
  }
  previous=row;
 }
 return mesh.build();
}

// The rim rises from an underwater shelf. Successive bands describe
// individual calcite deposits, a rounded lip and two eroded terraces.
export function travertine(){
 const mesh=new Relief();
 const count=152;
 const profile=[
  [.94,.017,0x30776f,.57],[.976,.103,0x63ac97,.56],[.999,.15,0x8dbda4,.54],
  [1.01,.176,0xd3dcc0,.45],[1.028,.187,0xdedbc3,.37],[1.05,.184,0xe6d7b4,.31],
  [1.065,.165,0xac9677,.26],[1.086,.164,0xc0ad8e,.22],[1.107,.197,0xdcd1aa,.21],
  [1.129,.195,0xebd8b0,.17],[1.159,.18,0xc1ac8e,.12],[1.164,.114,0x8d7355,.096],
  [1.17,.102,0x796c59,.083],[1.228,.099,0xbfab8c,.081],[1.253,.115,0xccb591,.054],
  [1.279,.104,0xbca586,.03],[1.29,.061,0x7d6a5a,.02],[1.36,-.012,0x504839,0],
 ];
 let previous:number[]=[];
 for(let j=0;j<profile.length;j++){
  const row=[];
  const [radius,h,hex,lumens]=profile[j];
  for(let i=0;i<count;i++){
   const t=tau*i/count;
   const ridges=Math.sin(11*t+.8)+.53*Math.cos(21*t+.56)+.37*Math.sin(32*t+3.1);
   const sand=Math.sin(73*t+.261*j)*.4+Math.sin(31*t+.861*j);
   const lift=Math.sin(t+1)+Math.cos(6*t);
   const noise=.011*ridges+.002*sand+Math.max(0,radius-1.159)*(.185*lift+.103*ridges);
   const p=basin(t,radius+noise);
   const y=h+(.011*ridges+.007*sand+.009*lift)*Math.max(0,Math.min(1,h/.13));
   row.push(mesh.vertex(p.x,y,p.z,hex,.89+.073*sand+.055*ridges,lumens));
  }
  if(j)for(let i=0;i<count;i++){
   const k=(i+1)%count;
   mesh.face(previous[i],previous[k],row[k],row[i]);
  }
  previous=row;
 }
 // Translucent cleavages appear in shallow groups, close to the back
 // rather than in the access corridor. Split faces keep their facets sharp.
 const sites=[.972,1.001,1.053,1.154,1.262,1.295,1.311,1.373,1.633,1.702,1.761,1.793,1.922,1.954,1.991];
 const hues=[0x86c6b6,0xc0dfc7,0xa0c9b9,0xcfcba6];
 for(const [i,knot] of sites.entries()){
  const root=basin(Math.PI*knot,1.114);
  const amplitude=.295+.72*Math.sin(i*1.73+.83)**2;
  for(let j=0;j<4+Math.floor(amplitude*7);j++){
   const u=2.39996*j+i;
   const spread=.058*Math.sqrt(j);
   const x=root.x+spread*Math.cos(u),z=root.z+spread*Math.sin(u);
   const height=.124+amplitude*(.27*Math.cos(i*3.48+j*1.78)**2+(j===0?.178:0));
   const r=.027+.058*Math.sin(u)**2,dx=height*.446*Math.cos(u),dz=height*.344*Math.sin(u);
   for(let k=0;k<5;k++){
    const p=tau*k/5+u,q=p+tau/5;
    const px=r*Math.cos(p),pz=r*Math.sin(p),qx=r*Math.cos(q),qz=r*Math.sin(q);
    const tint=hues[(k+i)%hues.length];
    const tone=.59+.28*Math.sin(u+k)**2;
    const l=mesh.vertex(x+px,.104,z+pz,tint,tone,.121);
    const m=mesh.vertex(x+qx,.104,z+qz,tint,tone,.121);
    const n=mesh.vertex(x+qx+dx,height+.085,z+qz+dz,tint,tone,.4);
    const o=mesh.vertex(x+px+dx,height+.085,z+pz+dz,tint,tone,.4);
    mesh.face(l,o,n,m);
    const tip=mesh.vertex(x+dx,height+.101+r,z+dz,0xebffdf,1,.895);
    mesh.tri(o,tip,n);
   }
  }
 }
 return mesh.build();
}

export function marbleMaterial(texture:T.Texture,time:T.IUniform<number>){
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.098});
 mat.customProgramCacheKey=()=> 'poniente-calcite-1';
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{bathGrain:{value:texture},bathTime:time});
  const vary='varying vec3 vDeposit; varying float vGlow;\n';
  shader.vertexShader=vary+'attribute float mineral;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nvDeposit=position;vGlow=mineral;');
  shader.fragmentShader=vary+'uniform sampler2D bathGrain; uniform float bathTime;\n'+shader.fragmentShader
   .replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec2 face = vDeposit.xz+vDeposit.y*vec2(.31,.686);
   vec4 layer=texture2D(bathGrain,face*.818);
   vec4 fissure=texture2D(bathGrain,face*.217);
   float strata=sin((vDeposit.y+.018*fissure.x+.011*layer.g)*153.);
   diffuseColor.rgb*=.673+.081*strata+.361*layer.a+.226*fissure.r;
   float crystal=smoothstep(.219,.36,vDeposit.y)*(1.-smoothstep(.75,1.4,vDeposit.y));
   float glint=pow(max(dot(reflect(normalize(-vViewPosition),normal),normalize(vec3(.69,.49,-.13))),0.),63.);
   float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);
   roughnessFactor=mix(roughnessFactor,.092,crystal);
   totalEmissiveRadiance+=vec3(.513,.909,.877)*crystal*(glint+.136*edge);
   float light=.709+.18*sin(5.*fissure.y+bathTime*1.8);
   totalEmissiveRadiance+=vec3(.046,.366,.339)*vGlow*light+.071*diffuseColor.rgb;
   `);
 };
 return mat;
}

export function waterDisk(){
 const points=[.047,surface,-.15],radii=[0],index=[];
 const n=152;
 for(let j=1;j<=6;j++)for(let i=0;i<n;i++){
  const a=tau*i/n,r=j/6*1.026;
  const point=basin(a,r);
  const k=1+(j-1)*n+i,next=1+(j-1)*n+(i+1)%n;
  points.push(point.x,surface,point.z);
  radii.push(r);
  if(j===1)index.push(0,next,k);
  else index.push(k,k-n,next-n,k,next-n,next);
 }
 const mesh=new T.BufferGeometry();
 mesh.setIndex(index);
 mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));
 mesh.setAttribute('radius',new T.Float32BufferAttribute(radii,1));
 return mesh;
}
