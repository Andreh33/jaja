import * as T from 'three';
import {impact,lip,nozzle,surface,tau} from './pozaPlan';

// One seamless, local texture packs a capillary wave field, cellular
// caustics and mineral grain. No scene reflection or screen copy is needed.
export function springField(){
 const n=128,bytes=new Uint8Array(n*n*4);
 const offsets:number[]=[];
 let seed=87395;
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 for(let i=0;i<512;i++)offsets.push(.19+.62*random());
 const sine=(a:number)=>Math.sin(tau*a);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n;
  const r=sine(u*2+v)+.582*sine(4*v-u)+.236*sine(u*7-13*v);
  const g=sine(u-3*v)+.681*sine(6*u+v)+.235*sine(11*u+7*v);
  const x=u*16+.29*r,y=v*16+.33*g;
  let d1=9,d2=9;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   const a=Math.floor(x)+dx,b=Math.floor(y)+dz,k=((b&15)*16+(a&15))*2;
   const d=(x-a-offsets[k])**2+(y-b-offsets[k+1])**2;
   if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d;
  }
  const k=4*(j*n+i);
  bytes[k]=128+r*62;
  bytes[k+1]=128+g*60;
  bytes[k+2]=255*Math.exp(-12*(Math.sqrt(d2)-Math.sqrt(d1)));
  bytes[k+3]=255*random();
 }
 const texture=new T.DataTexture(bytes,n,n);
 texture.name='Lámina termal · refracción';
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.magFilter=T.LinearFilter;
 texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;
 texture.needsUpdate=true;
 return texture;
}

export function thermalUniforms(field:T.Texture){
 return {
  bathTime:{value:0},deposit:{value:field},oil:{value:new T.Vector2()},
  night:{value:0},jet:{value:0},fan:{value:0},stepPulse:{value:new T.Vector3(0,0,-12)},
 };
}
export type Thermal=ReturnType<typeof thermalUniforms>;
export function pool(uniforms:Thermal){
 return new T.ShaderMaterial({
  uniforms,
  vertexShader:`
   attribute float radius;
   varying float edge;
   varying vec3 eye;
   varying vec2 uvBath;
   void main(){
    edge=radius;
    uvBath=position.xz;
    vec4 world=modelMatrix*vec4(position,1.);
    eye=(vec4(cameraPosition-world.xyz,0.)*modelMatrix).xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
   }
  `,
  fragmentShader:`
   uniform sampler2D deposit;
   uniform float bathTime,night,jet,fan;
   uniform vec2 oil;
   uniform vec3 stepPulse;
   varying vec2 uvBath;
   varying vec3 eye;
   varying float edge;
   vec2 ripple(vec2 p,float age,float speed){
    float d=length(p)+.0001;
    float wave=d-speed*age;
    return p/d * sin(43.*wave) * exp(-16.*wave*wave-1.6*age);
   }
   float gleam(vec3 V,vec3 source){
    vec3 dir=normalize(source-vec3(uvBath.x,.126,uvBath.y));
    return pow(max(dot(dir,V),0.),46.)+4.*pow(max(dot(dir,V),0.),297.);
   }
   void main(){
    vec2 p=uvBath;
    float t=bathTime;
    vec4 a=texture2D(deposit,p*.226+vec2(.014*t,-.036*t));
    vec4 b=texture2D(deposit,p.yx*.404+vec2(.023*t,.013*t));
    vec2 slope=(a.rg-.5)*.084+(b.rg-.5)*.061;
    vec2 source=p-vec2(0.,-1.52);
    float d=length(source);
    float age=mod(t,1.82);
    vec2 spot=p-vec2(1.405,.477);
    float dt=max(0.,t-stepPulse.z);
    slope+=jet*source/(d+.001)*sin(d*32.-t*11.)*.164*exp(-1.874*d);
    slope+=.17*(ripple(spot,age,1.22)+ripple(spot,age+1.82,1.22));
    slope+=.19*ripple(p-stepPulse.xy,dt,1.57);
    vec3 V=normalize(eye),N=normalize(vec3(slope.x,1.,slope.y));
    vec3 ray=reflect(-V,N);
    float f=.032+.968*pow(1.-clamp(dot(N,V),0.,1.),4.);
    float bank=smoothstep(.563,1.,edge+.035*b.r);
    vec2 uv=p+.29*slope+.061*V.xz;
    vec4 rock=texture2D(deposit,uv*.294);
    vec4 grit=texture2D(deposit,uv*1.873);
    float light=texture2D(deposit,uv*.233+.124*a.rg).b+texture2D(deposit,uv.yx*.311+.126*b.rg).b;
    vec3 base=mix(vec3(.006,.111,.123),vec3(.123,.519,.374),bank);
    base+=vec3(.016,.073,.064)*(rock.g+grit.a);
    // Surviving tesserae form a pomegranate rosette under the surface.
    vec2 cell=uv*17.;
    vec2 q=(floor(cell)+.5)/17.;
    vec2 grout=abs(fract(cell)-.5);
    float seam=1.-smoothstep(.379,.51,max(grout.x,grout.y));
    float r=length(q);
    float angle=atan(q.y,q.x);
    float leaf=.633+.343*cos(8.*angle);
    float figure=min(abs(r-leaf),min(abs(r-1.09),abs(r-1.23)));
    float enamel=1.-smoothstep(.042,.065,figure);
    vec3 motif=mix(vec3(.047,.212,.185),vec3(.369,.328,.171),enamel);
    float chipped=smoothstep(.318,.509,rock.r+.13*grit.b);
    base=mix(base,motif*(.66+.42*seam),.89*chipped*(1.-smoothstep(1.27,1.34,r)));
    float echo=exp(-19.*abs(distance(p,stepPulse.xy)-1.57*dt));
    base+=vec3(.54,.249,.075)*echo*enamel*chipped;
    base*=.613+.41*rock.g+.178*grit.a;
    base+=vec3(.093,.195,.141)*pow(light,1.71);
    // Reflect the coloured niche and oil flames analytically in local space.
    vec3 reflected=vec3(.014,.028,.039);
    if(ray.z<-.031){
     vec2 hit=p.x*vec2(1.,0.)+vec2(0.,.126)+ray.xy*(-3.49-p.y)/ray.z;
     float arch=length(hit-vec2(0.,1.889));
     float shell=1.-smoothstep(1.42,1.593,arch);
     reflected+=fan*shell*mix(vec3(.025,.081,.078),vec3(.375,.245,.099),smoothstep(1.68,2.1,hit.y));
    }
    reflected+=vec3(.064,.151,.126)*smoothstep(.56,1.,ray.z);
    float flame=oil.x*gleam(ray,vec3(-2.634,1.121,-2.342))+oil.y*gleam(ray,vec3(2.634,1.339,-2.342));
    vec3 colour=mix(base,reflected,f*.82);
    colour+=vec3(1.,.559,.174)*flame*(.17+.59*f);
    colour+=vec3(.293,.878,.786)*jet*exp(-8.*d)*(.36+b.a);
    colour+=vec3(.111,.265,.213)*exp(-17.*abs(edge-.981));
    colour*=.934+.12*night;
    gl_FragColor=vec4(colour,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
 });
}

export function runningWater(uniforms:Thermal){
 const points:number[]=[],indices:number[]=[],flow:number[]=[];
 const n=20,m=8;
 for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
  const u=i/n,a=tau*j/m;
  const r=.034/Math.sqrt(1+u*1.91);
  points.push(r*Math.cos(a),lip-(lip-surface+.021)*u*u+r*Math.sin(a),nozzle+(impact-nozzle)*u+r*Math.sin(a)*u);
  flow.push(u);
  if(i){
   const k=i*m+j,q=i*m+(j+1)%m;
   indices.push(k-m,q-m,k,k,q-m,q);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('progress',new T.Float32BufferAttribute(flow,1));geo.setIndex(indices);geo.computeVertexNormals();
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms,
  vertexShader:`
   attribute float progress;
   varying float u;
   varying vec3 eye,faceN;
   uniform float bathTime;
   void main(){
    u=progress;
    vec3 point=position;
    float a=51.*progress-bathTime*33.;
    point+=normal*.006*sin(a)*progress;
    vec4 view=modelViewMatrix*vec4(point,1.);
    faceN=normalMatrix*normal;
    eye=-view.xyz;
    gl_Position=projectionMatrix*view;
   }
  `,
  fragmentShader:`
   uniform float bathTime;
   varying float u;
   varying vec3 eye,faceN;
   void main(){
    float rim=1.-abs(dot(normalize(eye),normalize(faceN)));
    float noise=sin(u*51.-bathTime*33.)*.18;
    gl_FragColor=vec4(vec3(.57,.98,.926)*(.812+noise+rim),.26+.481*rim);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
 });
 return new T.Mesh(geo,material);
}
