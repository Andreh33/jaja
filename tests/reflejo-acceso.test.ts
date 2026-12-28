import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { accessLog, routeKind, visibleTime, loadingWatch } from '../src/components/reflejo/access';
import { checkpoint, readBookmark } from '../src/components/reflejo/checkpoint';
import { groupMarkers, type Signal } from '../src/components/reflejo/rendezvous';
import { streetPreview } from '../src/components/reflejo/street-preview';
import { streetLead } from '../src/components/reflejo/vega/streaming';
import { presets,scenePixelLimit } from '../src/components/reflejo/graphics';
import { selectDetail } from '../src/components/reflejo/mobile-detail';

function memory(t:TestContext,name:'localStorage'|'sessionStorage'){
  const before=Object.getOwnPropertyDescriptor(globalThis,name);
  const entries=new Map<string,string>();
  const value={getItem:(k:string)=>entries.get(k)??null,setItem:(k:string,v:string)=>entries.set(k,v)};
  Object.defineProperty(globalThis,name,{value,configurable:true});
  t.after(()=>{
    if(before)Object.defineProperty(globalThis,name,before);
    else Reflect.deleteProperty(globalThis,name);
  });
  return entries;
}

test('El montaje real de calles da margen a un móvil lento sin ocultar un bloqueo al final',()=>{
  const watch=loadingWatch(0);
  assert.equal(watch.stalled(12_000,1,true,1),false);
  assert.equal(watch.stalled(53_000,1,true,3),false);
  assert.equal(watch.stalled(98_000,1,true,4),false);
  assert.equal(watch.stalled(136_000,1,true,9),false);
  assert.equal(watch.stalled(180_001,1,true,16),true);
  watch.retry(181_000);
  assert.equal(watch.stalled(181_010,1,true,7),false);
  assert.equal(watch.stalled(244_000,1,true,7),false);
  assert.equal(watch.stalled(246_011,1,true,7),true);
  assert.equal(watch.stalled(246_100,1,true,4),true);
});

test('La primera vista con fotogramas lentos conserva el progreso y caduca si se bloquea',()=>{
  const watch=loadingWatch(0);
  assert.equal(watch.stalled(35_920,.7,false),false);
  assert.equal(watch.stalled(78_263,.84,false),false);
  assert.equal(watch.stalled(129_987,.88,false),false);
  assert.equal(watch.stalled(139_000,1,false),false);
  assert.equal(watch.stalled(144_000,1,true),false);
  // Repeated reports, a new frame at the same percentage or a regression
  // must not keep an actually blocked loader alive.
  const frozen=loadingWatch(30_000);
  assert.equal(frozen.stalled(31_000,.84,false),false);
  assert.equal(frozen.stalled(95_000,.84,false),false);
  assert.equal(frozen.stalled(96_001,.83,false),true);
  const endless=loadingWatch(0);
  for(let i=1;i<=180;i++)assert.equal(endless.stalled(i*1000,i*.003,false),false);
  assert.equal(endless.stalled(181_000,.55,false),true);
  endless.retry(181_000);
  assert.equal(endless.stalled(181_010,.55,false),false);
  assert.equal(endless.stalled(246_011,.55,false),true);
});

test('La precarga y la llegada solo consumen tiempo visible, incluso con avisos repetidos',()=>{
  const t=visibleTime(100);
  t.pause(10100);t.pause(10140);
  assert.equal(t.read(60100),10000);
  t.resume(60100);t.resume(60300);
  assert.equal(t.read(80100),30000);
  const arrival=visibleTime(80200);
  arrival.pause(81700);arrival.resume(141700);
  assert.equal(arrival.read(143200),3000);
});

test('El presupuesto de píxeles deja intactos el ajuste manual, la pantalla de PC y los perfiles de alta resolución',()=>{
  assert.equal(scenePixelLimit(presets.balanced,true,false),2_000_000);
  assert.equal(scenePixelLimit(presets.performance,true,true),1_600_000);
  assert.equal(scenePixelLimit(presets.balanced,false,false),Infinity);
  assert.equal(scenePixelLimit({...presets.balanced},true,false),Infinity);
  assert.equal(scenePixelLimit(presets.ultra,true,false),Infinity);
  assert.equal(scenePixelLimit(presets.qhd,true,false),Infinity);
});

test('El detalle proyectado considera la altura real de dibujo y conserva la banda de histéresis',()=>{
  const camera=new T.PerspectiveCamera(90,1,.04,300);
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
  const lots=[{mesh,full:24,far:12,x:.04,y:.04,z:.04}];
  mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,-45));
  selectDetail(lots,camera,1080);
  assert.equal(mesh.geometry.drawRange.start,0);
  selectDetail(lots,camera,720);
  assert.equal(mesh.geometry.drawRange.start,24);
  selectDetail(lots,camera,1080);
  assert.equal(mesh.geometry.drawRange.start,24);
  selectDetail(lots,camera,1440);
  assert.equal(mesh.geometry.drawRange.start,0);
  mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
});

test('El diagnóstico conserva únicamente la edición, la etapa, el tipo de acceso y el fallo',t=>{
  const entries=memory(t,'sessionStorage');
  const log=accessLog(routeKind(true,true));
  log.record('map','offline');
  assert.equal(entries.size,1);
  const value=JSON.parse([...entries.values()][0]);
  assert.deepEqual(Object.keys(value).sort(),['code','edition','phase','route']);
  assert.equal(value.route,'invitación');
  assert.equal(accessLog('directa').previous,'map');
  assert.equal(routeKind(false,true),'distrito');
  assert.equal(routeKind(false,false),'directa');
  entries.set([...entries.keys()][0],'{');
  assert.equal(accessLog('directa').previous,undefined);
});

test('Una interrupción guarda la sesión sin sobrescribir la partida manual',t=>{
  const manual=memory(t,'localStorage'),interrupted=memory(t,'sessionStorage');
  const data:Parameters<typeof checkpoint>[0]={
    pose:{x:3045.6,y:0,z:-703.36,yaw:.13,pitch:-.07,action:0},avatar:{kind:2,color:4},
    night:false,rain:false,bridge:1,perk:'',timer:0,broken:[9,17],
    fleet:{active:null,special:false,outside:false,cars:[]},
  };
  assert.ok(checkpoint(data));
  const chosen=[...manual.values()];
  assert.ok(checkpoint({...data,night:true},true));
  assert.deepEqual([...manual.values()],chosen);
  assert.equal(readBookmark()?.night,false);
  assert.equal(readBookmark(true)?.night,true);
  assert.equal(checkpoint({...data,timer:-1},true),false);
  assert.equal(readBookmark(true)?.night,true);
  interrupted.clear();
  assert.equal(readBookmark(true),undefined);
  assert.ok(readBookmark());
});

test('Los compañeros de un borde se agrupan por el más próximo y respetan el aviso central',()=>{
  const signal=(id:string,distance:number,side:number,x=50,y=20):Signal=>({id,distance,side,x,y,seat:1,colour:2});
  const signs=[signal('A',20,-1,2),signal('B',4,-1,3),signal('C',23,1,93),signal('D',10,0)];
  assert.deepEqual(groupMarkers(signs,true).map(m=>[m.id,m.more]),[['B',1],['C',0]]);
  assert.deepEqual(groupMarkers(signs).map(m=>m.id),['B','D','C']);
  assert.equal(signs[0].id,'A');
});

test('La previsión crece con la velocidad, ignora los saltos y apunta al andén de destino',()=>{
  for(const mobile of [false,true]){
    const lead=streetLead(mobile,[{x:95,z:5},{x:0,z:0}]);
    assert.equal(lead.sample(0,0,0,false).length,0);
    const walk=lead.sample(6,0,1.5,false).length;
    const car=lead.sample(28,0,2,false);
    assert.ok(car.length>walk && car.length<=lead.max);
    const rail=lead.sample(42,0,2.4,true);
    assert.ok(rail.x>0 && rail.z>0 && rail.length<=lead.max);
    assert.equal(lead.sample(800,800,2.43,false).length,0);
    assert.equal(lead.sample(800,800,100,false).length,0);
  }
});

test('El ensayo de la plaza conserva la cámara y restaura el destino gráfico tras cada giro',()=>{
  const base=new T.WebGLRenderTarget(4,4);
  const camera=new T.PerspectiveCamera();
  camera.position.set(13,2,-45);camera.rotation.set(.15,.43,.01);
  const before=camera.rotation.clone();
  let bound=base,draws=0,freed=0;
  const renderer={
    shadowMap:{autoUpdate:true,needsUpdate:true},
    extensions:{has:()=>false},getRenderTarget:()=>bound,
    setRenderTarget:(t:T.WebGLRenderTarget)=>{bound=t},
    render:(_:T.Scene,lens:T.PerspectiveCamera)=>{
      assert.equal(renderer.shadowMap.autoUpdate,false);
      assert.equal(renderer.shadowMap.needsUpdate,false);
      if(!draws)bound.addEventListener('dispose',()=>freed++);
      assert.notEqual(bound,base);
      assert.notEqual(lens,camera);
      assert.deepEqual(lens.position,camera.position);
      draws++;
    }
  } as unknown as T.WebGLRenderer;
  const scene=new T.Scene();
  const sweep=streetPreview(renderer,scene,camera,false);
  sweep.reset(true);
  for(const t of [0,20,180,360,540,720]){sweep.step(t);assert.equal(bound,base)}
  assert.equal(draws,4);
  assert.equal(renderer.shadowMap.autoUpdate,true);
  assert.equal(renderer.shadowMap.needsUpdate,true);
  assert.equal(freed,1);
  assert.equal(sweep.pending,false);
  assert.ok(camera.rotation.equals(before));
  const light=streetPreview(renderer,scene,camera,true);
  light.reset(true);light.step(0);assert.equal(draws,4);
  base.dispose();
});
