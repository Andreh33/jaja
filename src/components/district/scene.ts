import {
  Box3, Color, DirectionalLight, FogExp2, HemisphereLight, SpotLight, PerspectiveCamera, Plane, Raycaster, Scene,
  SRGBColorSpace, Vector2, Vector3, WebGLRenderer, PCFShadowMap, type Group,
} from 'three';
import { lens } from './camera-finish';
import { studioLighting } from './environment';
import { block, storefront } from './buildings';
import { courier, daylight, particles, traffic } from './landscape';
import { kitten, placeKitten } from './scouts';
import { skyline } from './horizon';
import { wetRoad } from './asphalt';
import { Workshop } from './studio';
import { StreetSound, type SoundCue } from './sound';
import { sampleTour } from './tour';
import { delta, localTime, shops, wrap, type Time } from './street';

export type View = { index:number; phase:Time; cats:number[]; entered:boolean; near:boolean; paused:boolean; tour:boolean; aerial:boolean; active:boolean };
export type DistrictView = {
  sync:(view:View)=>void;
  destroy:()=>void;
  snapshot:()=>Promise<Blob>;
  sound:(enabled:boolean)=>Promise<void>;
  cue:(name:SoundCue, index?:number)=>void;
};
export type SceneOptions = {
  canvas:HTMLCanvasElement;
  cats:HTMLDivElement;
  message:HTMLButtonElement|null;
  compact:boolean;
  init:View;
  ready:()=>void;
  lost:()=>void;
  select:(index:number)=>void;
  approach:(index:number)=>void;
  visit:(index:number)=>void;
  leave:(index:number,completed:boolean)=>void;
  enter:()=>void;
};

const clock = () => performance.now() / 1000;
const clamp = (n:number,a:number,b:number) => Math.min(b,Math.max(a,n));
const smooth = (from:number,to:number,dt:number,speed:number) => from+(to-from)*(1-Math.exp(-dt*speed));

export function createDistrict({canvas,cats,message,compact,init,ready,lost,select,approach,visit,leave,enter}: SceneOptions):DistrictView {
  const view={...init};
  const scene=new Scene();
  const daytime=localTime(new Date());
  const context=canvas.getContext('webgl2',{alpha:false, antialias:true,powerPreference:'high-performance'});
  if(!context) throw new Error('Distrito necesita WebGL 2');
  const renderer=new WebGLRenderer({canvas,context,alpha:false,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=SRGBColorSpace;
  const hasHalfFloat = !!context.getExtension('EXT_color_buffer_float');
  const mobile = canvas.clientWidth<760;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=PCFShadowMap;
  const camera = new PerspectiveCamera(38,1,.161,167);
  const s=new Workshop();
  scene.add(s.root);
  const hemi = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.position.set(-6.5,12,8.19);
  sun.target.position.set(0,3,-1);
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(mobile?768:1536);
  Object.assign(sun.shadow.camera,{left:-19,right:19,top:15,bottom:-12,near:.1,far:44});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00032;
  sun.shadow.normalBias=.027;
  sun.shadow.radius=2;
  scene.add(sun,sun.target,hemi);
  const rim=new DirectionalLight('#83c6ff',1.541);
  rim.position.set(5,7,-6.8);
  scene.add(rim);
  const spot=(x:number,y:number,z:number,tx:number,tz:number,color:string,power:number)=>{
    const light=new SpotLight(color,power,8.35,Math.PI*.346,.761,1.786);
    light.position.set(x,y,z);
    light.target.position.set(tx,.62,tz);
    scene.add(light,light.target);
    return light;
  };
  const keyLight=spot(-2.801,3.584,.534,-.57,-1.47,'#ffe5cf',29.5);
  keyLight.castShadow=true;
  keyLight.shadow.mapSize.setScalar(mobile?512:1024);
  keyLight.shadow.camera.near=.174;
  keyLight.shadow.normalBias=.018;
  keyLight.shadow.bias=-.00027;
  keyLight.shadow.radius=3.82;
  spot(2.444,3.643,-.777,.456,-1.781,'#d7efff',28.1);
  spot(-.374,3.468,-4.47,.5,-1.949,'#cadeff',32.349);

  const skyTexture=studioLighting();
  scene.environment=skyTexture;
  scene.environmentIntensity=.347;
  const road=wetRoad(s,mobile,hasHalfFloat,daytime.season==='otoño'||daytime.season==='invierno');
  const cameraFinish=lens(renderer,scene,camera,mobile,hasHalfFloat);
  const {shell,skyMat}=skyline(s,daytime.season);
  scene.fog=new FogExp2(0x182b4d,.0097);

  // Local +X is the direction of travel. Move buildings through a fixed pool of lights.
  const buildings=new Map<number,Group>();
  const load=(index:number)=>{
    if(!buildings.has(index)){
      const store=storefront(s,index,daytime.season,daytime.holidays);
      store.visible=false;
      buildings.set(index,store);
    }
  };
  const kittens:Group[]=[];
  const drone=compact?null:courier(s);
  const motes=particles(s,daytime.season);
  let trafficCar:ReturnType<typeof traffic>|undefined;
  let speaker:StreetSound|null=null;
  const paint=new Color();
  let lamps=daylight[view.phase].lamps;
  const sunTarget=new Vector3();
  function light(dt:number) {
    const tone=daylight[view.phase];
    const blend = 1-Math.exp(-dt*3.4);
    function tint(target:Color,value:string) {
      target.lerp(paint.set(value),blend);
    }
    tint(hemi.color,tone.sky);tint(hemi.groundColor,tone.ground);tint(sun.color,tone.key);
    tint(skyMat.uniforms.top.value,tone.zenith);tint(skyMat.uniforms.bottom.value,tone.edge);
    tint(road.color,tone.groundColor);
    const textiles=[1,10,11,12].includes(view.index);
    keyLight.intensity=smooth(keyLight.intensity,textiles?13.5:30.3,dt,4.27);
    if(scene.fog)tint(scene.fog.color,tone.fog);
    skyMat.uniforms.sun.value=smooth(skyMat.uniforms.sun.value,view.phase==='Noche'?0:1,dt,3.4);
    sun.intensity=smooth(sun.intensity,tone.intensity,dt,3.4);
    if(view.phase==='Amanecer')sunTarget.set(-12.2,7.823,7.12);
    else if(view.phase==='Atardecer')sunTarget.set(13.661,6.872,6.423);
    else sunTarget.set(-6.5,12,8.19);
    sun.position.lerp(sunTarget,blend);
    tint(rim.color,view.phase==='Atardecer'?'#ffaf7c':'#83c6ff');
    hemi.intensity=smooth(hemi.intensity,tone.ambient,dt,3.4);
    lamps=smooth(lamps,tone.lamps,dt,3.4);
    s.illuminate(lamps);
  }
  light(10);

  let width=1,height=1,density=1,screenRatio=1,scale=1;
  let previous=clock(),elapsed=0,flight=0;
  let focus=view.index,position=focus,desired=focus,entry=0;
  let followX=-.36,followZ=0,followYaw=0;
  let overhead=0,ride=0,closeup=0,routeAge=0,origin=0,lastStop=view.index;
  let completed=false;
  let gesture: {x:number;y:number;at:number;p:number;id:number;dragged:boolean}|null=null;
  let visible=true,run=0,pausedAt=0,disposed=false,first=false,needsResize=true;
  let samples=0,totalTime=0;
  const pointer = new Vector2();
  const mouse = new Vector2();
  const projected=new Vector3();
  const ray = new Raycaster();
  const buildingVolume=new Box3();
  const wall=new Plane(new Vector3(0,0,1),-.56);

  function size() {
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    screenRatio=width/height;
    density=Math.min(window.devicePixelRatio || 1,screenRatio<1?1.8:1.55,Math.sqrt((compact?1_480_000:2_540_000)/(width*height)));
    renderer.setPixelRatio(density*scale);
    renderer.setSize(width,height,false);
    cameraFinish?.resize(canvas.width,canvas.height);
    camera.aspect=screenRatio;
    needsResize=false;
  }
  function navigate(n:number) {
    select(wrap(n));
  }
  function pointerDown(e:PointerEvent) {
    if(!e.isPrimary || e.button!==0 || view.entered)return;
    if(view.tour){leave(view.index,false);return;}
    wake();
    gesture={x:e.clientX,y:e.clientY,at:clock(),p:position,id:e.pointerId,dragged:false};
    canvas.setPointerCapture(e.pointerId);
  }
  function pointerMove(e:PointerEvent) {
    if(gesture?.id===e.pointerId) {
      const travel=gesture.x-e.clientX;
      if(Math.abs(travel)>6||view.near&&Math.abs(gesture.y-e.clientY)>6)gesture.dragged=true;
      if(gesture.dragged){
        canvas.dataset.panning='true';
        if(view.near)pointer.set(clamp(travel/width*2.15,-.88,.88),clamp((gesture.y-e.clientY)/height*1.35,-.64,.64));
        else desired=gesture.p+travel/(width*clamp((.65-overhead*.195)/screenRatio,.285,.78));
      }
    } else if(e.pointerType==='mouse') {
      const bounds=canvas.getBoundingClientRect();
      if(view.paused&&view.near){pausedAt=clock();wake();}
      pointer.set((e.clientX-bounds.left)/bounds.width-.5,(e.clientY-bounds.top)/bounds.height-.5);
    }
  }
  function release(e:PointerEvent){
    if(gesture?.id!==e.pointerId) return;
    const g=gesture;
    gesture=null;
    if(view.paused){pausedAt=clock();wake();}
    delete canvas.dataset.panning;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(e.type==='pointercancel') {
      desired=focus;
      return;
    }
    if(g.dragged) {
      if(view.near)return;
      const impulse=(g.x-e.clientX)/width;
      const speed=impulse/Math.max(.09,clock()-g.at);
      const stop=Math.round(desired+clamp(speed*.248,-.63,.63));
      const caught = Math.abs(impulse)>.112 && Math.round(g.p)===stop?stop+Math.sign(impulse):stop;
      if(wrap(caught)===view.index)desired=focus;else navigate(caught);
      return;
    }
    if(Math.abs(g.y-e.clientY)>7)return;
    const bounds=canvas.getBoundingClientRect();
    mouse.set(2*(e.clientX-bounds.left)/bounds.width-1,1-2*(e.clientY-bounds.top)/bounds.height);
    ray.setFromCamera(mouse,camera);
    if(view.near){enter();return;}
    if(view.aerial){
      let distance=Infinity, target=-1;
      buildings.forEach((g,id)=>{
        if(!g.visible)return;
        const x=g.position.x;
        buildingVolume.min.set(x-5.3,.15,-9.6);
        buildingVolume.max.set(x+5.3,g.userData.height,1.46);
        const point=ray.ray.intersectBox(buildingVolume,projected);
        if(point && point.distanceTo(camera.position)<distance) {
          distance=point.distanceTo(camera.position);
          target=id;
        }
      });
      if(target!==-1)approach(target);
      return;
    }
    const spot=ray.ray.intersectPlane(wall,projected);
    if(spot && spot.y>-.6 && spot.y<12.5) {
      const id=wrap(Math.round(position+spot.x/block));
      if(id===view.index) enter(); else navigate(id);
    }
  }
  const away=(event:PointerEvent)=>{
    if(!view.near||event.pointerType==='mouse')pointer.set(0,0);
  };
  canvas.addEventListener('pointerdown',pointerDown);
  canvas.addEventListener('pointermove',pointerMove);
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('pointerleave',away);
  const kittenPoint=new Vector3();
  function projectButton(button:HTMLButtonElement, group:Group, offsetY:number) {
    kittenPoint.copy(group.position);kittenPoint.y+=offsetY;kittenPoint.project(camera);
    button.hidden=Math.abs(kittenPoint.x)>.95 || Math.abs(kittenPoint.y)>.83;
    if(!button.hidden) {
      const x=(1+kittenPoint.x)*width/2,y=(1-kittenPoint.y)*height/2;
      button.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%, -50%)';
    }
  }
  function placeCat() {
    if(compact)return;
    for(const cat of kittens)if(cat)cat.visible=false;
    for(let i=0;i<view.cats.length;i++) {
      const id=view.cats[i];
      const button=cats.children[i] as HTMLButtonElement | undefined;
      if(Math.abs(delta(position,id))>=(height<470?.48:1.6)||view.entered){if(button)button.hidden=true;continue;}
      const n=id%3;
      const cat=kittens[n]??(kittens[n]=kitten(s,n));
      cat.visible=true;
      placeKitten(cat,id,block*delta(position,id));
      if(button)projectButton(button,cat,.467);
    }
  }
  function render(now:number) {
    if(disposed || !visible || document.hidden)return;
    if(needsResize)size();
    if(!width||!height)return;
    const raw=now-previous;
    const dt=clamp(raw,0,.057);
    previous=now;
    // Resolution adapts to actual frame time independently of motion and interaction.
    if(first && raw<.4 && dt>0 && scale>.68 && !view.paused){
      totalTime+=raw;samples++;
      if(samples===48){
        if(totalTime/samples>.036) {
          scale=Math.max(.68,scale-.16);
          needsResize=true;
        }
        totalTime=0;samples=0;
      }
    }
    if(!view.paused) {
      elapsed+=dt;
      if(view.tour)routeAge+=dt;
    }
    const route=view.tour ? sampleTour(routeAge,origin):null;
    if(route&&route.index!==lastStop) {
      lastStop=route.index;
      visit(route.index);
    }
    if(route?.done&&!completed) {
      completed=true;
      leave(route.index,true);
    }
    const swing=route?.swing??0;
    ride=smooth(ride,view.tour&&!view.entered?1:0,dt,3.257);
    overhead=smooth(overhead,view.aerial && !view.entered?1:0,dt,3.98);
    flight+=dt;
    const remaining=Math.max(0,1-flight/(compact?1.54:2.392));
    const opening=remaining*remaining*(3-2*remaining);
    const orbit=Math.sin(opening*Math.PI);
    const next=smooth(position,desired,dt,gesture?.dragged?15.6:5.82);
    position=route?.position??(Math.abs(desired-next)<.00025 ? desired:next);
    const direction=route?0:clamp(desired-position,-1,1);
    entry=smooth(entry,view.entered?1:0,dt,5.15);
    closeup=smooth(closeup,view.near&&!view.entered?1:0,dt,4.387);
    mouse.lerp(pointer,1-Math.exp(-dt*4.8));
    const narrow=clamp((1.37-screenRatio)*1.32,0,1);
    const side = !compact && width>840;
    const x=(6.89-5.294*narrow+mouse.x*1.35-direction*2.88-opening*(13.814-7.71*narrow)+overhead*(10.3-7*narrow))*(1-entry)+entry*.63;
    const y=(5.474+mouse.y*.721-3.663*opening-.448*orbit+Math.abs(direction)*1.61+overhead*19.72)*(1-entry)+entry*3.396;
    const z=(19.52-2.714*opening+2.308*orbit+1.79*Math.abs(direction)+overhead*4.211)*(1-entry)+entry*(side?10.422:11.92);
    const trackingX=(3.79-2.887*narrow)-(8.343-4.152*narrow)*swing+mouse.x*.68;
    camera.position.set(x+(trackingX-x)*ride,y+(4.318+1.336*swing-y)*ride,z+(19.43+1.688*swing-z)*ride);
    // Track the centre and yaw of the practice car, including a partial manoeuvre in reverse.
    const activeId=shops[view.index].id;
    const subject=s.tracking.get(activeId);
    const motor=activeId==='autos-rs-montijo'||!!subject;
    const subjectX=subject?.position.x??(activeId==='precios-locos'?-.272:-.471);
    followX=smooth(followX,subjectX,dt,9.276);
    followZ=smooth(followZ,subject?.position.z??0,dt,7.233);
    followYaw=smooth(followYaw,subject?-subject.rotation.y:activeId==='autos-rs-montijo'?.239:0,dt,7.422);
    const cameraX=mouse.x*4.391+followX+followYaw*(2.791-1.135*narrow);
    const cameraY=(motor?2.47:2.834)-mouse.y*1.884;
    const approach=screenRatio<1?(motor?7.833:8.838):screenRatio<1.346?9.116:motor?7.717:8.474;
    
    camera.position.lerp(projected.set(cameraX,cameraY,approach),closeup);
    const fov=2*Math.atan(Math.max(6.712,(6.458+closeup*(motor?.142:.706))/screenRatio)/19.35)*180/Math.PI;
    camera.fov=fov;
    camera.updateProjectionMatrix();
    const offset=side?clamp(3.127*screenRatio*(Math.min(496,width*.5)/width+.04),1.826,3.27):0;
    const centerX=-.074+mouse.x*.194+entry*offset+ride*swing*.56;
    const centerY=(2.151+narrow*1.362-opening*.534)*(1-entry)+entry*(side?1.921:1.415)+mouse.y*.181+overhead*1.071-ride*(1.167-.028*narrow);
    const closeY=motor?1.069:activeId==='precios-locos'||activeId==='zonasport'?1.602:1.429;
    camera.lookAt(centerX+(followX-centerX)*closeup,centerY+(closeY+.399*narrow-centerY)*closeup,-.21+(-1.112+followZ)*closeup);
    camera.updateMatrixWorld();
    shell.position.copy(camera.position);
    s.distance.value=position*block;
    s.time.value=elapsed;
    const area=Math.min(4,Math.max(1,Math.ceil(screenRatio*(.86+overhead*.425))));
    const centre=Math.round(position);
    load(wrap(centre));
    for(let i=1;i<=area;i++) {
      load(wrap(centre-i));
      load(wrap(centre+i));
    }
    buildings.forEach((g,id)=>{
      s.updateDisplay(shops[id].id,view.index===id && (route?route.action:view.active&&(!view.near||closeup>.54)),view.paused?0:dt);
      g.position.x=delta(position,id)*block;
      g.visible=Math.abs(g.position.x)<(area+.86)*block;
    });
    const visitor=shops[view.index].id;
    if(s.onVisit.has(visitor)){
      s.onVisit.get(visitor)!();
      s.onVisit.delete(visitor);
    }
    placeCat();
    if(!trafficCar&&(route||elapsed>5.841))trafficCar=traffic(s);
    trafficCar?.update(elapsed,view.paused?0:dt,position*block,route?.car);
    if(trafficCar&&closeup>.08)trafficCar.driver.visible=false;
    for(const animate of s.turns)animate(elapsed);
    if(drone&&message){
      drone.visible=overhead>.629;
      drone.scale.setScalar(clamp((overhead-.629)/.371,0,1));
      if(drone.visible && view.aerial)projectButton(message,drone,-.311);
      else message.hidden=true;
    }
    light(dt);
    speaker?.sample(elapsed,view.phase,overhead,trafficCar?.driver.visible?trafficCar.driver.position.x:-48);
    if(cameraFinish)cameraFinish.render(lamps);else renderer.render(scene,camera);
    if(!first){first=true;ready();}
    scheduleNext();
  }
  function step() {
    run=0;
    if(disposed||!visible||document.hidden)return;
    render(clock());
    if(!view.paused || clock()<pausedAt+1.85 || gesture || needsResize)run=requestAnimationFrame(step);
  }
  function wake(){
    if(compiled&&!run&&!disposed&&visible&&!document.hidden) {
      previous=clock();
      run=requestAnimationFrame(step);
    }
  }
  let compiled=false;
  const resize=new ResizeObserver(()=>{needsResize=true;wake()});
  resize.observe(canvas);
  function wakeFromVisibility(){
    void speaker?.resume(visible&&!document.hidden&&!view.paused).catch(()=>{});
    wake();
  }
  const watch=new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;wakeFromVisibility();});
  watch.observe(canvas);
  document.addEventListener('visibilitychange',wakeFromVisibility);
  canvas.addEventListener('webglcontextlost',lost);
  // Geometry generation and shader compilation overlap without monopolising the main thread.
  // Limit work off screen to the next couple of addresses, particularly on the homepage.
  function compile(group:Group|Scene) {
    if(cameraFinish)renderer.setRenderTarget(cameraFinish.source);
    const compiling=renderer.compileAsync(group,camera,scene);
    renderer.setRenderTarget(null);
    return compiling;
  }
  let idleTimer=0,idleHandle=0;
  let releaseWait:(()=>void)|undefined;
  function resumeLater(){
    return new Promise<void>(resolve=>{
      releaseWait=resolve;
      idleTimer=window.setTimeout(()=>{releaseWait=undefined;idleTimer=0;resolve();},0);
    });
  }
  function scheduleNext(){
    if(idleTimer||idleHandle||gesture||view.paused||disposed||!visible||document.hidden)return;
    const radius=compact||mobile?2:4;
    for(let d=1;d<=radius;d++){
      const left=wrap(Math.round(position)-d),right=wrap(Math.round(position)+d);
      const target=buildings.has(right)?left:right;
      if(buildings.has(target))continue;
      idleTimer=window.setTimeout(()=>{
        idleTimer=0;
        const prepare=()=>{
          idleHandle=0;
          if(disposed||gesture||view.paused||!visible||document.hidden||buildings.has(target))return;
          load(target);
          void compile(buildings.get(target)!).catch(()=>{});
        };
        if(typeof window.requestIdleCallback==='function'){
          idleHandle=window.requestIdleCallback(prepare,{timeout:738});
        }else prepare();
      },227);
      break;
    }
  }
  async function prepare(){
    await resumeLater();
    if(disposed)return;
    const initial=view.index;
    load(initial);
    const programs=[compile(scene)];
    for(const k of [-1,1,-2,2]){
      if(mobile&&Math.abs(k)>1)break;
      await resumeLater();
      if(disposed)return;
      const neighbor=wrap(initial+k);
      load(neighbor);
      programs.push(compile(buildings.get(neighbor)!));
    }
    await Promise.all(programs);
    if(disposed)return;
    compiled=true;
    wake();
  }
  void prepare().catch(()=>{if(!disposed)lost()});

  return {
    sync(next: View) {
      if(next.index!==view.index) {
        const shift=delta(focus,next.index);
        speaker?.feedback('navigate',next.index,Math.sign(shift)*.547);
        focus+=shift;
        desired=focus;
      }
      if(next.tour&&!view.tour) {
        routeAge=0;
        origin=focus;
        lastStop=next.index;
        completed=false;
      }
      if(next.paused!==view.paused)void speaker?.resume(visible&&!document.hidden&&!next.paused).catch(()=>{});
      if(!next.near&&view.near)pointer.set(0,0);
      if(next.entered&&!view.entered)speaker?.feedback('enter',next.index);
      if(next.active!==view.active&&next.index===view.index)speaker?.feedback('action',next.index);
      if(next.aerial&&!view.aerial)speaker?.feedback('map');
      Object.assign(view,next);
      if(view.paused)pausedAt=clock();
      wake();
    },
    async sound(enabled:boolean){
      if(compact)return;
      if(!enabled){
        speaker?.destroy();
        speaker=null;
        return;
      }
      speaker??=new StreetSound();
      await speaker.resume(visible&&!document.hidden&&!view.paused);
      speaker?.feedback('enter',view.index);
    },
    cue(name,index=view.index) {
      speaker?.feedback(name,index,index%2===0?-.279:.279);
    },
    snapshot() {
      speaker?.feedback('photo');
      if(cameraFinish)cameraFinish.render(lamps);else renderer.render(scene,camera);
      const card=document.createElement('canvas');
      const w=card.width=1440,h=card.height=1080;
      const ctx=card.getContext('2d')!;
      ctx.fillStyle='#0a111c';ctx.fillRect(0,0,w,h);
      const scale=Math.max(w/canvas.width,(h-155)/canvas.height);
      const sw=w/scale,sh=(h-155)/scale;
      ctx.drawImage(canvas,(canvas.width-sw)/2,(canvas.height-sh)/2,sw,sh,0,0,w,h-155);
      ctx.fillStyle='#e3f5ff';ctx.font='bold 48px Arial';
      ctx.fillText(shops[view.index].name,49,h-72);
      ctx.font='25px monospace';ctx.fillStyle='#97acc0';ctx.fillText('Distrito Latech · '+localTime(new Date()).day,51,h-31);
      ctx.textAlign='right';ctx.fillStyle='#72dfef';ctx.font='bold 33px Arial';ctx.fillText('serviciosonlineweb.com',w-49,h-58);
      return new Promise<Blob>((resolve,reject)=>card.toBlob(blob=>blob?resolve(blob):reject(new Error('No se pudo guardar la postal.')),'image/jpeg',.939));
    },
    destroy(){
      disposed=true;
      if(idleTimer)clearTimeout(idleTimer);
      if(idleHandle)window.cancelIdleCallback(idleHandle);
      releaseWait?.();
      cancelAnimationFrame(run);watch.disconnect();resize.disconnect();
      document.removeEventListener('visibilitychange',wakeFromVisibility);
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('pointerdown',pointerDown);
      canvas.removeEventListener('pointermove',pointerMove);
      canvas.removeEventListener('pointerup',release);
      canvas.removeEventListener('pointercancel',release);
      canvas.removeEventListener('pointerleave',away);
      speaker?.destroy();
      cameraFinish?.dispose();motes.dispose();sun.shadow.dispose();keyLight.shadow.dispose();road.dispose();skyTexture?.dispose();skyMat.dispose();shell.geometry.dispose();
      s.dispose();renderer.dispose();
    },
  };
}
