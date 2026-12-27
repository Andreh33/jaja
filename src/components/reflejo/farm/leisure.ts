import * as T from 'three';
import type {Ground} from '../ground';
import {reflectedSky} from '../horizon/reflected';
import {batch} from './yard';
import {campSite,poolSite,type Point} from './land';
import type {Leisure} from './produce';

const waterY=.97,halfX=4.36,halfZ=2.36;
const stone='#ded2b1',turquoise='#3a9699',pine='#a96d3c',wood='#63381f';
const zero={x:0,z:0};

export function water(x:number,z:number,dusk:{value:number},width=halfX*2,depth=halfZ*2){
  const ripple={value:new T.Vector4(0,0,0,0)},rain={value:0};
  const material=new T.MeshStandardMaterial({color:'#259ca7',roughness:.19,transparent:true,opacity:.61,depthWrite:false});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{bath:ripple,bathDusk:dusk,bathRain:rain});
    shader.vertexShader='varying vec3 bathPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nbathPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 bathPoint; uniform vec4 bath; uniform float bathDusk,bathRain;\n'+reflectedSky+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=bathPoint.xz-bath.xy;
      float t=bath.z;
      float dist=length(p);
      vec2 swell=vec2(sin(p.x*3.+t*1.8+p.y*2.7),cos(p.y*4.-t+p.x*3.1))*.036;
      swell+=.085*bath.w*p/max(.03,dist)*cos(dist*15.-t*8.)*exp(-dist*.47);
      vec3 n=normalize(vec3(swell.x,1.,swell.y));
      vec3 eye=normalize(cameraPosition-bathPoint);
      vec3 ray=reflect(-eye,n);
      float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),4.);
      outgoingLight=mix(outgoingLight,skyRadiance(ray,bathDusk,bathRain,.48),.17+.73*fresnel)
          +solarLobe(ray,bathDusk,bathRain,331.)*1.3;
      diffuseColor.a+=fresnel*.36;
      #include <opaque_fragment>`);
  };
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),material);
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,waterY,z);mesh.receiveShadow=true;
  return {mesh,tick(seconds:number,wet:boolean,swimmer?:Point){
    rain.value=wet?1:0;
    ripple.value.set(swimmer?.x??0,swimmer?.z??0,seconds%1024,swimmer?1:0);
  },dispose(){mesh.geometry.dispose();material.dispose();}};
}

// Keep both sides of the steps within Ground's normal 34.5 cm step height.
// The raised basin works above the same terrain as the rest of the plot.
function pool(b:ReturnType<typeof batch>){
  const {put,block}=b,{x,z}=poolSite(zero);
  put(x,.021,z,12.7,.04,8.48,'#bbad8c');
  put(x,.05,z,8.77,.035,4.76,'#92d8d0');
  for(let i=-11;i<=11;i++)put(x+i*.38,.071,z,.014,.006,4.75,turquoise);
  for(let i=-6;i<=6;i++)put(x,.071,z+i*.38,8.8,.006,.014,turquoise);
  for(const s of [-1,1]){
    block(x+s*4.5,.56,z,.28,1.12,4.72,stone);
    block(x,.56,z+s*2.5,9.28,1.12,.28,stone);
    put(x+s*4.356,.78,z,.016,.32,4.72,turquoise);
    put(x,.78,z+s*2.356,8.72,.32,.016,turquoise);
    for(let i=0;i<5;i++){
      put(x+s*4.642,.174+i*.194,z,.012,.014,4.7,'#a8987e');
      put(x,.174+i*.194,z+s*2.642,9.25,.014,.012,'#a8987e');
    }
    for(let i=-6;i<=6;i++){
      put(x+i*.705,.529,z+s*2.645,.014,1.044,.01,'#c4b397');
      if(Math.abs(i)<4)put(x+s*4.645,.529,z+i*.705,.01,1.044,.014,'#c4b397');
    }
    for(let i=-4;i<=4;i++)put(x+s*4.5,1.097,z+i*.522,.372,.062,.5,'#fff5de');
    for(let i=-8;i<=8;i++)put(x+i*.544,1.097,z+s*2.5,.528,.062,.372,'#fff5de');
    for(let i=0;i<3;i++){
      const h=.84-i*.28,cx=x-4.5+s*(.47+i*.66);
      block(cx,h/2,z,.66,h,2.38,s===1?'#87cfc6':stone);
      put(cx,h+.003,z,.58,.012,2.29,'#f8eaca');
      put(cx+s*.24,h+.012,z,.036,.01,2.29,turquoise);
    }
    // Striped, timber-framed deckchairs.
    const cz=z+s*1.39;
    block(x+6.46,.363,cz,1.54,.107,.86,pine);
    for(const a of [-1,1])for(const s of [-1,1])put(x+6.46+a*.63,.176,cz+s*.346,.067,.34,.074,wood);
    for(let i=-3;i<=3;i++){
      const color=i%2?'#f8e9be':'#326974';
      put(x+6.42,.451,cz+i*.114,1.54,.072,.113,color);
      put(x+7.47,.775,cz+i*.114,.88,.072,.113,color,'box',0,0,.888);
    }
    put(x+7.76,1.02,cz,.161,.25,.78,'#f8e9be','leaf',0,0,-.55);
  }
}

function camp(b:ReturnType<typeof batch>){
  const {put,block}=b,{x,z}=campSite(zero);
  const tx=x-3.59,tz=z-1.42;
  put(tx,.042,tz,4.42,.08,4.52,'#6a4934');
  for(let i=0;i<16;i++)put(tx,.085,tz-2.09+i*.277,4.42,.052,.26,i%2?pine:'#b78457');
  for(const s of [-1,1]){
    block(tx+s*1.8,.38,tz,.104,.72,3.98,'#566947');
    put(tx+s*.94,1.69,tz,2.98,.082,4.18,'#d7ae68','box',0,0,-s*.85);
    for(const f of [-1,1])put(tx+s*.94,1.69,tz+f*2.09,2.98,.086,.055,wood,'box',0,0,-s*.85);
    put(tx+s*.59,.188,tz,.91,.17,2.14,'#525643','leaf');
    put(tx+s*.59,.266,tz-.87,.79,.18,.36,stone,'leaf');
  }
  block(tx,.33,tz-1.99,3.54,.66,.076,'#576043');
  block(tx,1.15,tz-1.995,1.88,1.1,.074,'#576043');
  put(tx,2.815,tz,.075,.069,4.31,wood);
  for(const s of [-1,1]){
    block(x+s*5.61,1.61,z-3.72,.114,3.22,.114,wood,'pole');
    block(x+3.46,.4,z+s*.85,2.64,.08,.37,pine);
    for(const a of [-1,1]){
      put(x+3.46+a*1.1,.2,z+s*.85,.09,.4,.32,wood);
      put(x+3.46+a*1.1,.42,z+s*.38,.12,.84,.12,wood);
    }
  }
  for(let i=-12;i<=12;i++){
    const t=i/12,y=2.46+.643*t*t;
    put(x+t*5.55,y,z-3.72,.483,.024,.026,wood,'box',0,0,.232*t);
    if(i%2)put(x+t*5.55,y-.075,z-3.72,.08,.134,.08,'#ffe4a3','light');
  }
  block(x+3.46,.79,z,2.74,.094,.96,wood);
  put(x+3.46,.858,z,2.79,.042,1.04,pine);
  put(x+3.46,.89,z,1.58,.025,1.05,'#b74529');
  for(let i=-5;i<=5;i++)put(x+3.46+i*.141,.907,z,.036,.013,1.04,stone);
  put(x,.055,z,2.15,.095,2.15,'#413129','pole');
  for(let i=0;i<14;i++){
    const a=2*Math.PI*i/14;
    put(x+.84*Math.cos(a),.186,z+.84*Math.sin(a),.43,.34,.44,i%2?'#999085':'#857a6a','stone',-a,.15);
  }
  for(let i=0;i<5;i++)put(x,.207+.054*i,z,.154,1.36,.163,i%2?wood:'#332216','pole',i*.66,1.5);
}

function campEffects(){
  const meal=batch(zero);
  const {x,z}=campSite(zero);
  const rear=new T.BufferGeometry();
  rear.setAttribute('position',new T.Float32BufferAttribute([-1.83,0,0,1.83,0,0,1.83,.646,0,-1.83,.646,0,0,2.72,0],3));
  rear.setIndex([0,1,2,2,3,0,3,2,4]);rear.computeVertexNormals();
  const tent=new T.Mesh(rear,new T.MeshStandardMaterial({color:'#576043',side:T.DoubleSide}));
  tent.position.set(x-3.59,.094,z-3.35);tent.castShadow=tent.receiveShadow=true;
  const clock={value:0};
  const fire=new T.Mesh(new T.PlaneGeometry(1.69,1.87),new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 vFlame;
      void main(){
        vec4 pt=modelViewMatrix*vec4(0.,0.,0.,1.);
        pt.xy+=position.xy;vFlame=uv;
        gl_Position=projectionMatrix*pt;
      }`,
    fragmentShader:`uniform float clock; varying vec2 vFlame;
      void main(){
        vec2 p=vec2(2.*vFlame.x-1.,vFlame.y);
        float life=clock*4.-p.y*6.;
        float lean=p.y*(.18*sin(life)+.082*cos(life*2.4));
        float x=p.x+lean;
        float crest=.113*sin(life+23.*x)+.092*cos(36.*x-life*.677)+.051*sin(life*2.46-17.*x);
        float core=1.-length(vec2(x*1.54,p.y*1.28))+.23*crest+p.y*crest;
        float foot=smoothstep(.04,.137,p.y);
        float light=exp(-4.4*dot(p-vec2(0.,.236),p-vec2(0.,.236)));
        vec3 fire=mix(vec3(1.,.112,.009),vec3(1.65,.607,.071),smoothstep(.0,.41,core));
        fire=mix(fire,vec3(2.4,1.94,.76),smoothstep(.43,.88,core));
        gl_FragColor=vec4(fire,foot*min(1.,.74*smoothstep(-.045,.075,core)+.58*light));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  fire.position.set(x,1.06,z);
  for(const s of [-1,1]){
    meal.put(x+3.46,.962,z+.287*s,.38,.095,.38,'#f7f0d7','pole');
    meal.put(x+3.46,1.012,z+.287*s,.336,.024,.336,'#e28c25','pole');
    meal.put(x+3.89,.996,z+.232*s,.126,.184,.126,'#28646e','pole');
  }
  const table=meal.finish();
  return {fire,clock,table,tent,dispose(){
    fire.geometry.dispose();fire.material.dispose();table.dispose();tent.geometry.dispose();tent.material.dispose();
  }};
}

export function recreation(p:Point,state:Leisure,dusk={value:0}){
  const b=batch(p),{x,z}=poolSite(zero);
  if(state.pool)pool(b);
  if(state.camp)camp(b);
  const model=b.finish(),surface=state.pool?water(x,z,dusk):undefined;
  if(surface)model.root.add(surface.mesh);
  const effects=state.camp?campEffects():undefined;
  if(effects)model.root.add(effects.fire,effects.tent,effects.table.root);
  function tick(epoch:number,live:Leisure,rain:boolean,swimmer?:Point){
    const seconds=epoch/1000;
    surface?.tick(seconds,rain,swimmer&&Math.abs(swimmer.x-p.x-x)<halfX&&Math.abs(swimmer.z-p.z-z)<halfZ?swimmer:undefined);
    if(effects){
      effects.table.root.visible=live.picnicUntil>epoch;
      effects.fire.visible=live.lit;
      if(live.lit)effects.clock.value=seconds%1024;
    }
  }
  tick(Date.now(),state,false);
  return {root:model.root,tick,mount(ground:Ground){
    const remove=ground.fixtures(model.parts);
    const drain=surface&&ground.pool(p.x+x,p.z+z,halfX,halfZ,waterY);
    return ()=>{remove();drain?.();};
  },dispose(){
    surface?.dispose();effects?.dispose();model.dispose();
  }};
}
