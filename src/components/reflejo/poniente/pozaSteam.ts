import * as T from 'three';
import type {Thermal} from './pozaWater';

// All vapour, spray, drops and wick halos share a single camera-facing draw.
export function aerosols(uniforms:Thermal){
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
 geo.setIndex([0,1,2,0,2,3]);
 const particles:number[]=[];
 for(let i=0;i<32;i++){
  const t=i*2.399963;
  particles.push(0,Math.sqrt((i+.5)/32)*Math.cos(t)*2.437,Math.sqrt((i+.5)/32)*Math.sin(t)*1.917,(i*.618034)%1);
 }
 particles.push(1,1.405,.477,0);
 for(let i=0;i<29;i++)particles.push(2,Math.cos(i*2.4),Math.sin(i*2.4),i*.618034%1);
 for(const s of [-1,1])particles.push(3,2.634*s,-2.342,s<0?1.122:1.339);
 geo.setAttribute('mote',new T.InstancedBufferAttribute(new Float32Array(particles),4));
 geo.instanceCount=particles.length/4;
 const mat=new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,
  vertexShader:`
   attribute vec4 mote;
   uniform float bathTime,jet;
   uniform vec2 oil;
   varying float opacityM,kind;
   varying vec2 uvM;
   void main(){
    kind=mote.x;
    vec3 world=vec3(mote.y,.126,mote.z);
    vec2 size=vec2(1.);
    float seed=mote.w;
    float t=bathTime;
    uvM=position.xy;
    if(kind<.5){
     float life=fract(t*(.175+.064*seed)+seed);
     world.y+=.078+life*(.532+.448*seed);
     world.x+=life*.256+.152*sin(9.*seed+1.151*t);
     world.z+=.098*cos(19.*seed+1.72*t);
     size=vec2(.913+.901*life,.381+.886*life);
     opacityM=.203*sin(life*3.14159265);
    }else if(kind<1.5){
     float fall=mod(t,1.82)-1.13;
     world.y+=4.905*(.4761-fall*fall);
     size=vec2(.046,.079);
     opacityM=smoothstep(.0,.13,fall);
    }else if(kind<2.5){
     float phase=fract(t*(1.9+seed)+seed);
     world.y+=.018+phase*(1.-phase)*(.454+.228*seed);
     world.xz=vec2(0.,-1.52)+mote.yz*phase*(.148+.331*seed);
     size=vec2(.022,.036)*(.85+.6*seed);
     opacityM=jet*(1.-phase*phase);
    }else{
     world.y=seed+.041+.022*sin(14.*t+seed);
     size=vec2(.994,1.236)*(.91+.086*sin(17.*t+seed));
     opacityM=mote.y<0.?oil.x:oil.y;
    }
    vec4 view=modelViewMatrix*vec4(world,1.);
    view.xy+=position.xy*size;
    gl_Position=projectionMatrix*view;
   }
  `,
  fragmentShader:`
   uniform sampler2D deposit;
   uniform float bathTime;
   varying float opacityM,kind;
   varying vec2 uvM;
   void main(){
    float d=dot(uvM,uvM);
    float alpha=opacityM*(1.-smoothstep(.0,.25,d));
    vec3 colour=vec3(.746,1.08,1.053);
    if(kind<.5){
     vec2 uv=uvM*.56+vec2(.031,-.084)*bathTime;
     vec2 n=texture2D(deposit,uv).rg;
     float cloud=texture2D(deposit,.47*uvM+.063*n-vec2(.0,.107)*bathTime).r;
     alpha*=smoothstep(.186,.845,cloud);
     colour=vec3(.435,.689,.613);
    }else if(kind>2.5){
     float flameX=uvM.x+.017*sin(17.*bathTime)*uvM.y;
     float height=uvM.y+.074;
     float flare=1.-smoothstep(.013,.029,abs(flameX)+.126*height);
     flare*=smoothstep(-.02,.024,height)*(1.-smoothstep(.126,.196,height));
     alpha*=.761*exp(-61.*d)+.145*exp(-8.*d)+flare;
     colour=vec3(2.242,.666,.119)+vec3(2.,1.4,.921)*flare;
    }
    gl_FragColor=vec4(colour,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
 });
 const cloud=new T.Mesh(geo,mat);
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,1.1,0),4.655);
 cloud.renderOrder=1;
 return cloud;
}
