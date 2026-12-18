import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, 
  CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, LatheGeometry,
  LinearFilter, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, PointLight, Scene, Shape, SRGBColorSpace, TorusGeometry, TubeGeometry,
  Vector2, Vector3, WebGLRenderer, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type Controller = {
  progress:(amount:number)=>void;
  view:(x:number,y:number)=>void;
  animate:(playing:boolean)=>void;
  dispose:()=>void;
};
type ModelOptions={canvas:HTMLCanvasElement; onReady:()=>void; onError:()=>void};

function roundedPath(path:Path, width:number,height:number,r:number, y=0) {
  const x=width/2, bottom=y-height/2, top=y+height/2;
  path.moveTo(-x+r,bottom);
  path.lineTo(x-r,bottom);
  path.quadraticCurveTo(x,bottom,x,bottom+r);
  path.lineTo(x,top-r);
  path.quadraticCurveTo(x,top,x-r,top);
  path.lineTo(-x+r,top);
  path.quadraticCurveTo(-x,top,-x,top-r);
  path.lineTo(-x,bottom+r);
  path.quadraticCurveTo(-x,bottom,-x+r,bottom);
  return path;
}

function traces(ctx:CanvasRenderingContext2D) {
  ctx.fillStyle='#13514a';ctx.fillRect(0,0,1024,768);
  for(let i=0;i<100;i++){
    const x=(i*67%970)+22, y=(i*373%685)+20;
    ctx.fillStyle=i%2?'#246358':'#0a403b';ctx.fillRect(x,y,40,59);
    ctx.strokeStyle=i%4?'#5ea479':'#dfa479';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+45,y);ctx.lineTo(x+75,y+30);ctx.lineTo(x+75,y+90);ctx.lineTo(x+136,y+90);ctx.stroke();
    ctx.fillStyle='#bfbc99';ctx.beginPath();ctx.arc(x+75,y+90,3,0,2*Math.PI);ctx.fill();
  }
  ctx.fillStyle='#b9dbca';ctx.font='bold 20px monospace';ctx.fillText('LATECH     |     PCB   016     12.26',60,710);
  ctx.strokeStyle='#c2dfce';ctx.lineWidth=2;ctx.strokeRect(35,32,954,704);
}

function dial(ctx:CanvasRenderingContext2D) {
  ctx.fillStyle='#204254';ctx.fillRect(0,0,1024,260);
  ctx.fillStyle='#dcf6fc';ctx.font='900 100px Arial';ctx.fillText('LATECH',36,145);
  ctx.font='25px monospace';ctx.fillText('COLOUR   /   STUDIO',40,204);
  ctx.font='bold 36px monospace';ctx.fillText('AV',762,156);ctx.fillText('PWR',874,156);
}
const mix=MathUtils.lerp;
function ease(a:number,b:number,x:number){return MathUtils.smoothstep(x,a,b)}

export function createTelevision({canvas,onReady,onError}:ModelOptions):Controller{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!context)throw new Error('WebGL 2 unavailable');
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.outputColorSpace=SRGBColorSpace;
  const scene=new Scene(), camera=new PerspectiveCamera(35,1,.1,80);
  const object=new Group();
  scene.add(object);
  const env=context.getExtension('EXT_color_buffer_float')?new PMREMGenerator(renderer):null;
  const room=env?new RoomEnvironment():null;
  const sky=room&&env?env.fromScene(room,.05,.1,100,{size:128}):null;
  scene.environment=sky?.texture??null;scene.environmentIntensity=.73;
  room?.dispose();env?.dispose();
  const materials=new Set<Material>(),geometries=new Set<BufferGeometry>(),maps=new Set<CanvasTexture>();
  const standard=(color:string,metalness=.1,roughness=.45)=>{
    const material=new MeshStandardMaterial({color,roughness,metalness});
    materials.add(material);return material;
  };
  const makeMap=(paint:(ctx:CanvasRenderingContext2D)=>void,height=768)=>{
    const sheet=document.createElement('canvas');
    sheet.width=1024;sheet.height=height;
    const ctx=sheet.getContext('2d')!;
    paint(ctx);
    const tex=new CanvasTexture(sheet);
    tex.colorSpace=SRGBColorSpace;tex.minFilter=LinearFilter;tex.generateMipmaps=false;
    maps.add(tex);return {tex,ctx};
  };
  const part=(parent:Group|Scene,geometry:BufferGeometry,material:Material,x:number,y:number,z:number)=>{
    const mesh=new Mesh(geometry,material);
    mesh.position.set(x,y,z);parent.add(mesh);
    geometries.add(geometry);materials.add(material);return mesh;
  };
  const group=(parent:Group,x=0,y=0,z=0)=>{const g=new Group();g.position.set(x,y,z);parent.add(g);return g};
  const block=(parent:Group,w:number,h:number,d:number,mat:Material,x:number,y:number,z:number,r=0)=>
    part(parent,r?new RoundedBoxGeometry(w,h,d,2,r):new BoxGeometry(w,h,d),mat,x,y,z);
  const cyl=(parent:Group,r:number,d:number,mat:Material,x:number,y:number,z:number)=>{
    const c=part(parent,new CylinderGeometry(r,r,d,32),mat,x,y,z);c.rotation.x=Math.PI/2;return c;
  };
  const rim=(parent:Group,w:number,h:number,innerW:number,innerH:number,y:number,offset:number,z:number,d:number,material:Material,b=.035)=>{
    const frame=new Shape();
    roundedPath(frame,w,h,.23);
    frame.holes.push(roundedPath(new Path(),innerW,innerH,.21,offset));
    const geometry=new ExtrudeGeometry(frame,{depth:d,bevelSegments:3,bevelSize:b,bevelThickness:b,curveSegments:9});
    return part(parent,geometry,material,0,y,z);
  };
  const rear=group(object),logic=group(object),tube=group(object),trim=group(object),glass=group(object);
  const paint=standard('#38667e',.32,.32), back=standard('#1d4051',.18,.41),rimPaint=standard('#517e95',.48,.29);
  const rubber=standard('#06121c',.06,.54),metal=standard('#9bb4be',.86,.24),bronze=standard('#c16d41',.76,.22);
  const copper=standard('#f7ad65',.68,.22),board=standard('#214d47',.19,.3),chip=standard('#12191e',.08,.42);
  const light=new MeshBasicMaterial({color:'#73ffff'}),ember=new MeshBasicMaterial({color:'#ff975f'});
  const lid=block(rear,4.14,3.14,1.18,back,0,0,-.96,.21);lid.scale.z=.95;
  block(rear,3.46,2.55,.62,paint,0,.03,-1.47,.19);
  block(rear,3.99,2.99,.1,rubber,0,0,-.37,.09);
  block(rear,3.82,2.78,.09,metal,0,0,-.32,.1);
  block(rear,3.67,2.6,.1,chip,0,0,-.28,.11);
  for(const sign of [-1,1]){
    for(let i=0;i<17;i++){
      block(rear,.025,.054,.78,rubber,sign*2.07,i*.1-.74,-.98,.019);
      block(rear,.026,.008,.78,rimPaint,sign*2.07,i*.1-.77,-.98);
    }
    block(rear,.55,.16,.56,rubber,1.44*sign,-1.61,-1,.05);
    block(trim,.55,.16,.56,rubber,1.44*sign,-1.61,.39,.05);
    for(let i=0;i<17;i++) block(rear,.048,.019,.78,rubber,sign*(.39+i*.083),1.568,-.95,.009);
  }
  block(logic,3.52,2.63,.085,board,0,0,0,.046);
  const pcb=makeMap(traces);
  const pcbSkin=standard('#ffffff',.16,.33);pcbSkin.map=pcb.tex;pcbSkin.side=DoubleSide;
  part(logic,new PlaneGeometry(3.5,2.59),pcbSkin,0,0,.048);
  for(const sign of [-1,1])for(const side of [-1,1]){
    cyl(logic,.078,.18,metal,1.59*sign,1.13*side,0);
    cyl(logic,.044,.185,rubber,1.59*sign,1.13*side,0);
  }
  for(const [x,y,w,h] of [[-.85,.42,.71,.76],[.5,-.51,.79,.53],[1.16,.21,.33,.41],[-.37,-.8,.51,.33]]){
    block(logic,w,h,.114,chip,x,y,.11,.015);
    block(logic,w*.62,h*.66,.02,rubber,x,y,.171,.01);
    for(let i=0;i<7;i++)for(const side of [-1,1])block(logic,w*.16,.023,.078,metal,x+side*w*.53,y+(i-3)*h*.125,.091);
  }
  for(let i=0;i<9;i++){
    const x=.22+(i%3)*.28,y=.48+Math.floor(i/3)*.23;
    cyl(logic,.085,.24,i%4?back:bronze,x,y,.156);
    cyl(logic,.072,.016,metal,x,y,.282);
    block(logic,.08,.008,.009,rubber,x,y,.293);
  }
  for(let i=0;i<10;i++)block(logic,.062,.36,.15,metal,-1.45+.063*i,-.69,.13,.011);
  for(let i=0;i<11;i++)block(logic,.068,.18,.025,copper,-.75+.11*i,-1.212,.066,.007);
  for(let i=0;i<6;i++)block(logic,.1,.049,.05,i%2?light:ember,1.36,-.9+.11*i,.099,.009);
  for(let i=0;i<2;i++){
    const path=new CatmullRomCurve3([new Vector3(-1.6+i*.1,1,.05),new Vector3(-1+i*.1,1.35,.2),new Vector3(.3,1.22+i*.07,.3),new Vector3(1.39,.89,.1)]);
    part(logic,new TubeGeometry(path,34,.025,7,false),i?rubber:bronze,0,0,0);
  }
  // Converging glass envelope, deflection coils and metal anti-implosion band.
  const graphite=standard('#20333d',.54,.24);
  const funnel=part(tube,new LatheGeometry([[.16,-.63],[.18,-.34],[.32,-.21],[.54,-.12],[1.02,.08],[1.42,.25],[1.5,.4],[1.43,.47]].map(([r,h])=>new Vector2(r,h)),48),graphite,0,.18,0);
  funnel.rotation.x=Math.PI*.5;funnel.scale.z=.77;funnel.scale.x=1.2;
  cyl(tube,.19,.25,metal,0,.18,-.56);
  for(let i=0;i<14;i++)part(tube,new TorusGeometry(.205+Math.pow(i/14,2)*.24,.018,7,32),i%4?bronze:copper,0,.18,-.54+i*.026);
  block(tube,3.72,2.51,.29,metal,0,.18,.51,.14);
  block(tube,3.68,2.48,.26,rubber,0,.18,.573,.16);
  const video=document.createElement('video');video.playsInline=true;video.loop=true;video.muted=true;
  video.preload='none';video.src='/estudio/luces.mp4';
  const base=makeMap(ctx=>{ctx.fillStyle='#152c3a';ctx.fillRect(0,0,1024,664)},664);
  const displayMat=new MeshBasicMaterial({map:base.tex});
  const display=part(tube,new PlaneGeometry(3.52,2.29,30,22),displayMat,0,.18,.721);
  const position=display.geometry.attributes.position;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i);
    position.setZ(i,.077*(1-(x/1.76)**2)*(1-(y/1.145)**2));
  }
  position.needsUpdate=true;
  rim(trim,4.13,3.14,3.51,2.31,0,.18,.66,.17,paint);
  rim(trim,3.63,2.45,3.45,2.26,.18,0,.8,.05,rubber,.015);
  rim(trim,4.108,3.117,3.55,2.35,0,.18,.81,.04,rimPaint,.018);
  const print=makeMap(dial,260);
  const brand=part(trim,new PlaneGeometry(1.33,.337),new MeshBasicMaterial({map:print.tex}),-.49,-1.27,.878);
  brand.rotation.z=-.004;
  for(let i=0;i<9;i++)block(trim,.024,.196,.026,rubber,-1.65+i*.042,-1.26,.875,.012);
  for(let i=0;i<3;i++){
    const x=.48+i*.265;
    block(trim,.23,.234,.088,rubber,x,-1.26,.882,.042);
    block(trim,.181,.18,.048,back,x,-1.248,.926,.032);
    block(trim,.076,.014,.026,metal,x,-1.25,.95,.004);
  }
  cyl(trim,.178,.1,rubber,1.63,-1.27,.88);cyl(trim,.15,.116,metal,1.63,-1.27,.89);
  cyl(trim,.144,.02,paint,1.63,-1.27,.952);block(trim,.02,.055,.021,light,1.63,-1.21,.965,.006);
  cyl(trim,.036,.048,light,1.31,-1.27,.879);
  const shield=standard('#7cdbf4',.43,.11);shield.transparent=true;shield.opacity=.21;shield.depthWrite=false;
  block(glass,3.456,2.241,.058,shield,0,.18,.92,.026);
  rim(glass,3.44,2.26,3.395,2.21,.18,0,.884,.04,metal,.004);
  const bolts:Group[]=[];
  for(const x of [-1.895,1.895]) for(const y of [-1.36,1.36]){
    const bolt=group(trim,x,y,.87);
    cyl(bolt,.048,.08,metal,0,0,.02);
    cyl(bolt,.028,.33,bronze,0,0,-.18);
    block(bolt,.06,.012,.008,chip,0,0,.061);
    block(bolt,.012,.06,.008,chip,0,0,.061);
    bolts.push(bolt);
  }
  const key=new DirectionalLight('#e7ffff',2.55);key.position.set(-5,7,4);
  const edge=new DirectionalLight('#6bd7fc',3.3);edge.position.set(1,1,-7);
  const warm=new PointLight('#ffa372',13,9);warm.position.set(3.3,-1,1);
  scene.add(new AmbientLight(0xb3ddff,.59),key,edge,warm);
  // A soft projected contact shadow travels with the chassis.
  const shadowTex=makeMap(ctx=>{
    const radial=ctx.createRadialGradient(512,384,0,512,384,359);
    radial.addColorStop(0,'rgba(0,7,12,.55)');radial.addColorStop(.47,'rgba(1,8,15,.13)');radial.addColorStop(1,'rgba(0,8,12,0)');
    ctx.fillStyle=radial;ctx.fillRect(0,0,1024,768);
  });
  const shadow=part(scene,new PlaneGeometry(8.7,4.6),new MeshBasicMaterial({map:shadowTex.tex,transparent:true,depthWrite:false}),0,-2.16,-.2);
  shadow.rotation.x=-Math.PI*.5;

  let width=1,height=1;
  let playing=false,released=false,ready=false,raf=0,now=0,last=0,prevFilm=-1;
  let x=0,y=0,tx=0,ty=0,p=0,source=0;
  let updated=true;
  const still=new Image();
  still.src='/estudio/luces.webp';
  still.onload=()=>{updated=true};
  const label=new Image();label.src='/brand/latech-logo.webp';
  label.onload=()=>{updated=true};
  const redraw=(live:boolean)=>{
    if(!updated && (!live || Math.abs(video.currentTime-prevFilm)<1/26))return;
    if(live)prevFilm=video.currentTime;
    updated=false;
    const {ctx}=base;
    ctx.fillStyle='#061521';ctx.fillRect(0,0,1024,664);
    const media=live?video:still;
    if(live || still.naturalWidth){
      const w=live?video.videoWidth:still.naturalWidth,h=live?video.videoHeight:still.naturalHeight;
      if(w>0 && h>0){
        const scale=Math.max(1024/w,664/h);
        ctx.drawImage(media,(1024-w*scale)/2,(664-h*scale)/2,w*scale,h*scale);
      }
    }
    const shade=ctx.createLinearGradient(0,0,1024,0);
    shade.addColorStop(0,'rgba(4,17,28,.76)');shade.addColorStop(.8,'rgba(3,10,19,.03)');
    ctx.fillStyle=shade;ctx.fillRect(0,0,1024,664);
    if(label.naturalWidth)ctx.drawImage(label,44,55,142,73);
    ctx.fillStyle='#e7ffff';ctx.font='bold 34px monospace';ctx.fillText('STUDIO',65,569);
    ctx.font='25px monospace';ctx.fillText('AV   01',828,92);
    ctx.fillStyle='#030f153c';
    for(let i=0;i<664;i+=5)ctx.fillRect(0,i,1024,2);
    base.tex.needsUpdate=true;
  };
  const resize=()=>{
    width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
    renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1,1550/width));renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  };
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const draw=(time:number)=>{
    if(released || !playing)return;
    const dt=Math.min(.05,(time-(last||time-16))*.001);last=time;
    now+=dt;
    p=mix(p,source,1-Math.exp(-11*dt));
    x=mix(x,tx,1-Math.exp(-5*dt));y=mix(y,ty,1-Math.exp(-5*dt));
    const spread=ease(.02,.31,p)*(1-ease(.68,.95,p));
    const angle=ease(.06,.31,p)*(1-ease(.64,.95,p));
    const angle2=ease(.3,.57,p)*(1-ease(.66,.93,p));
    const mobile=width/height<1.12;
    camera.position.set(.1,.12,Math.max((mobile?8.2:9.55)+spread*1.1,(9.75+spread*7.6)/camera.aspect));
    camera.lookAt(0,0,0);
    object.rotation.set(.13+angle*.09+y*.13+Math.sin(now*.63)*.025,-.36+angle*1.12+angle2*.25+x*.31+Math.sin(now*.36)*.03, (mobile?-.08:-.115)-spread*.045+Math.sin(now*.49)*.026);
    object.position.y=.23+Math.sin(now*1.1)*.063;
    object.position.x=.03-spread*.42;
    rear.position.z=-spread*2.35;
    logic.position.z=-.20-spread*1.26;
    tube.position.z=spread*.37;
    trim.position.z=spread*1.86;
    glass.position.z=spread*3.1;
    logic.rotation.y=-spread*.39;
    tube.rotation.y=.28*spread;
    logic.rotation.x=spread*.07;
    trim.rotation.y=-spread*.08;
    glass.rotation.y=-spread*.05;
    for(const [index,bolt] of bolts.entries()){
      const travel=ease(0,.15,p)*(1-ease(.86,1,p));
      bolt.position.z=.87+travel*(.85+index*.17);
      bolt.rotation.z=travel*12.566;
      bolt.position.x=Math.sign(bolt.position.x)*(1.895+travel*.19);
    }
    warm.position.x=2.1+Math.sin(now*.75)*1.3;
    warm.intensity=10+12*spread;
    shadow.scale.x=1+.28*spread;shadow.position.y=-1.91+.018*Math.sin(now*1.1);
    redraw(video.readyState>=2 && video.videoWidth>0);
    renderer.render(scene,camera);
    if(!ready){ready=true;onReady()}
    raf=requestAnimationFrame(draw);
  };
  const run=(enable:boolean)=>{
    if(released || enable===playing)return;
    playing=enable;
    if(!playing){cancelAnimationFrame(raf);video.pause();last=0;return}
    void video.play().catch(()=>{updated=true});
    raf=requestAnimationFrame(draw);
  };
  const lost=(event:Event)=>{event.preventDefault();run(false);onError()};
  canvas.addEventListener('webglcontextlost',lost);
  return {
    progress:amount=>{source=MathUtils.clamp(amount,0,1);if(!ready)p=source},
    view:(dx,dy)=>{tx=dx;ty=dy},
    animate:run,
    dispose:()=>{
      if(released)return;
      run(false);released=true;observer.disconnect();
      canvas.removeEventListener('webglcontextlost',lost);
      still.onload=label.onload=null;
      video.removeAttribute('src');video.load();
      for(const value of [...materials,...geometries,...maps])value.dispose();
      sky?.dispose();scene.clear();renderer.dispose();
    },
  };
}

