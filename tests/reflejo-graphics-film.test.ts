import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {lightBudget,photometry} from '../src/components/reflejo/photometry';

const levels=['performance','balanced','ultra'] as const;

test('Film · light quality respects compact, adaptive and native-density limits',()=>{
  for(const compact of [false,true])for(const full of [false,true]){
    for(const [x,y] of [[390,844],[1440,900],[3840,2160]]){
      const [fast,medium,high]=levels.map(level=>lightBudget(compact,full,x,y,4,level));
      assert.deepEqual(high,lightBudget(compact,full,x,y,4));
      assert.deepEqual(fast,{w:2,h:2,aa:0});
      assert.equal(medium.aa,0);
      assert.ok(medium.w<high.w&&medium.h<high.h);
      assert.ok(medium.w*medium.h<=(compact?225000:750000));
      assert.ok(Math.abs(medium.w/medium.h-x/y)<.01);
    }
  }
});

// Record renders, target changes and uniforms without creating a DOM or GPU.
function harness(mobile=false,float=true,onCinemaFailure?:()=>void,sampleProbe=()=>new Int32Array([8,4]) as Int32Array|null){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1.6,.055,835);
  const sun=new T.DirectionalLight();
  sun.castShadow=true;
  const depth=new T.DepthTexture(2,2);
  depth.compareFunction=T.LessEqualCompare;
  const shadow=new T.WebGLRenderTarget(2,2,{depthTexture:depth});
  sun.shadow.map=shadow;scene.add(sun);
  const size=new T.Vector2(1440,900);
  let current:T.WebGLRenderTarget|null=null;
  const invalid=new Set<string>();
  const failures=new Set<string>();
  const targets=new Set<T.WebGLRenderTarget>();
  const warmed=new Set<T.Material>();
  const calls:{target:T.WebGLRenderTarget|null;material?:T.ShaderMaterial}[]=[];
  const gl={
    getInternalformatParameter:sampleProbe,
    FRAMEBUFFER_COMPLETE:1,
    checkFramebufferStatus:()=>invalid.has(current?.texture.name??'')?0:1
  };
  const renderer={
    extensions:{has:()=>float},getContext:()=>gl,
    getDrawingBufferSize:(out:T.Vector2)=>out.copy(size),
    getRenderTarget:()=>current,
    setRenderTarget(target:T.WebGLRenderTarget|null){
      current=target;
      if(target){
        targets.add(target);
        if(failures.has(target.texture.name))throw Error('Insufficient memory');
      }
    },
    async compileAsync(node:T.Object3D){
      if(node instanceof T.Mesh){
        for(const m of [node.material].flat())warmed.add(m);
      }
      return node;
    },
    render(node:T.Object3D){
      calls.push({target:current,material:node instanceof T.Mesh?node.material:undefined});
    }
  };
  const film=photometry(renderer as unknown as T.WebGLRenderer,mobile,onCinemaFailure);
  function draw(interior=false){
    calls.length=0;
    film.draw(scene,camera,interior,.91,1.32);
    return calls;
  }
  return {film,renderer,scene,camera,targets,warmed,draw,size,invalid,failures,depth};
}

test('Móvil permite arrancar sin consulta de muestras y se recupera de una reserva HDR rechazada',()=>{
  for(const probe of [()=>null,()=>{throw Error('Unsupported')}]) {
    const {film,draw,size,targets,failures}=harness(true,true,undefined,probe);
    film.graphics('ultra');size.set(568,320);
    assert.equal(draw()[0].target!.samples,0);
    size.set(1240,880);
    failures.add('Radiancia');
    assert.equal(draw()[0].target,null);
    assert.equal(draw().length,1);
    for(const target of targets)assert.equal(target.width*target.height,4);
    film.dispose();
  }
});

test('Ultra nativo a 4K conserva el filtro de contornos al perder MSAA y al girar',()=>{
  const {film,size,targets,draw}=harness();
  film.graphics('ultra');
  for(const [w,h] of [[1920,1080],[3840,2160],[2160,3840],[1920,1080]]){
    size.set(w,h);
    const [main,,finish]=draw();
    assert.equal(main.target?.samples,w*h<3780000?4:0);
    assert.ok(finish.material!.uniforms.localDetail.value>0);
    assert.equal(targets.size,2);
  }
  film.graphics('performance');
  assert.equal(draw()[1].material!.uniforms.localDetail.value,0);
  film.dispose();
});

test('Film · 8K uses two targets, no multisampling and at most 12 MiB of contact data',()=>{
  for(const [w,h] of [[7680,4320],[4320,7680],[7680,2560],[5760,5760]]){
    const {film,size,targets,draw}=harness();
    size.set(w,h);
    film.graphics('ultra',true,true);
    const [main,guide,finish]=draw();
    const source=main.target!,fields=guide.target!,u=finish.material!.uniforms;
    assert.equal(targets.size,2);
    assert.equal(source.samples,0);
    assert.equal(source.width*source.height,w*h);
    assert.equal(source.texture.type,T.HalfFloatType);
    assert.equal(fields.texture.type,T.UnsignedByteType);
    assert.equal(fields.depthBuffer,false);
    assert.ok(fields.width*fields.height*4<=12*1024*1024);
    assert.equal(u.cinema.value,true);
    assert.equal(u.taps.value,26);
    assert.equal(u.bounce.value,false,'8K reserves the fourth channel for fine depth');
    assert.equal(u.steps.value,32);
    const wide=fields.width;
    film.quality(false);
    draw();
    assert.ok(fields.width<wide);
    assert.equal(u.taps.value,22);
    film.graphics('ultra',true);
    const next=draw(true);
    assert.equal(next[2].material,finish.material);
    assert.equal(u.cinema.value,false);
    assert.equal(u.steps.value,28);
    assert.equal(targets.size,2);
    film.dispose();
  }
});

test('Film · 8K respects the mobile guide limit and switches do not alter lower profiles',()=>{
  const {film,draw,size}=harness(true);
  size.set(7680,4320);
  for(const level of levels){
    film.graphics(level,true,true);
    const frame=draw();
    const uniforms=frame.at(-1)!.material!.uniforms;
    assert.equal(uniforms.cinema.value,level==='ultra');
    assert.equal(frame[0].target!.samples,0);
    if(level==='performance')continue;
    const fields=frame[1].target!;
    assert.ok(fields.width*fields.height<=610000);
    assert.ok(uniforms.taps.value<=11);
  }
  film.dispose();
});

test('Film · an incomplete or refused 8K framebuffer releases memory once and 4K HDR recovers',()=>{
  for(const name of ['Radiancia','Oclusión por distancia'])for(const throws of [false,true])for(const level of levels){
    if(level==='performance'&&name!=='Radiancia')continue;
    let attempts=0;
    const {film,draw,size,renderer,targets,invalid,failures}=harness(false,true,()=>{
      assert.equal(renderer.getRenderTarget(),null);
      for(const target of targets)assert.equal(target.width*target.height,4);
      attempts++;
    });
    const faults=throws?failures:invalid;
    faults.add(name);
    film.graphics(level,level==='ultra',true);
    size.set(7680,4320);
    assert.equal(draw().at(-1)?.target,null);
    assert.equal(draw().length,1);
    assert.equal(attempts,1);
    size.set(3840,2160);
    film.graphics('ultra',true);
    faults.clear();
    const calls=draw();
    assert.equal(calls.length,3);
    assert.equal(calls[0].target?.width,3840);
    assert.equal(calls[1].material?.uniforms.taps.value,22);
    assert.equal(calls[2].material?.uniforms.cinema.value,false);
    film.dispose();
  }
});

for(const mobile of [false,true])test('Film · live changes preserve night, gain, shaders and scene buffers '+(mobile?'mobile':'desktop'),async()=>{
  const {film,renderer,scene,camera,targets,warmed,draw,size,depth}=harness(mobile);
  film.graphics('performance');
  await film.prepare(scene,camera);
  assert.equal(warmed.size,2);
  assert.equal(renderer.getRenderTarget(),null);
  const [world,screen]=draw();
  const source=world.target!,finish=screen.material!,u=finish.uniforms;
  assert.equal(targets.size,1);
  assert.equal(source.samples,0);
  assert.equal(screen.target,null);
  assert.equal(u.taps.value,0);
  assert.equal(u.steps.value,0);
  assert.equal(u.contacts.value,u.hdr.value);
  assert.equal(u.night.value,.91);
  assert.equal(u.gain.value,1.32);
  assert.equal(u.directSun.value,null);
  film.graphics('balanced');
  const guide=draw()[1].target!;
  let freed=0;
  guide.addEventListener('dispose',()=>freed++);
  for(const quality of [true,false]){
    film.quality(quality);
    for(const level of ['balanced','ultra','performance'] as const){
      film.graphics(level);
      const full=level==='ultra';
      const calls=draw();
      assert.equal(calls[0].target,source);
      assert.equal(calls.at(-1)?.material,finish);
      assert.equal(finish.version,0);
      assert.equal(renderer.getRenderTarget(),null);
      assert.equal(source.width,size.x);
      assert.equal(source.height,size.y);
      assert.equal(u.night.value,.91);
      if(level==='performance'){
        assert.equal(calls.length,2);
        assert.equal(u.taps.value,0);
        assert.equal(u.contacts.value,source.texture);
        assert.equal(u.aerial.value,0);
        assert.equal(guide.width,2);
        const before=freed;
        draw();assert.equal(freed,before);
        continue;
      }
      assert.equal(calls.length,3);
      assert.ok(warmed.has(calls[1].material!));
      assert.equal(calls[1].target,guide);
      assert.equal(u.contacts.value,guide.texture);
      assert.equal(u.bounce.value,!mobile&&quality,'adaptive recovery and handheld keep the depth-only pass');
      assert.equal(u.directSun.value,depth);
      assert.equal(u.taps.value,mobile?(full?8:6):(full?17:10));
      assert.equal(u.steps.value,mobile?(full?7:4):(full?23:12));
      const budget=lightBudget(mobile,quality,size.x,size.y,4,level);
      assert.deepEqual({w:guide.width,h:guide.height,aa:source.samples},budget);
      assert.ok(warmed.has(draw(true)[1].material!));
      assert.equal(u.directSun.value,null);
      assert.equal(u.printLight.value,1);
      assert.equal(u.gain.value,1.32);
    }
    size.set(390,844);
  }
  assert.ok(freed>=2);
  assert.equal(targets.size,2);
  let disposed=0;
  for(const r of [source,guide,finish,...warmed])r.addEventListener('dispose',()=>disposed++);
  film.dispose();
  assert.equal(disposed,5);
});

test('Film · nested renders and unsupported hardware retain forward rendering',async()=>{
  for(const float of [true,false]){
    const {film,renderer,scene,camera,draw,targets}=harness(false,float);
    const outer=float?new T.WebGLRenderTarget(8,8):null;
    renderer.setRenderTarget(outer);
    await film.prepare(scene,camera);
    assert.equal(renderer.getRenderTarget(),outer);
    for(const level of levels){
      film.graphics(level);
      const calls=draw();
      assert.equal(calls.length,1);
      assert.equal(calls[0].target,outer);
      assert.equal(renderer.getRenderTarget(),outer);
    }
    if(!float)assert.equal(targets.size,0);
    film.dispose();outer?.dispose();
  }
});

test('Film · a failed guide does not discard colour grading, a failed HDR target falls back safely',()=>{
  const {film,invalid,draw,size}=harness();
  size.set(2,2);
  film.graphics('performance');draw();
  invalid.add('Oclusión por distancia');
  film.graphics('ultra');
  const first=draw();
  assert.equal(first.length,2);
  assert.equal(first[1].material!.uniforms.taps.value,0);
  assert.equal(first[1].material!.uniforms.directSun.value,null);
  assert.equal(draw()[0].target!.samples,0);
  invalid.add('Radiancia');
  // Force a new source validation after the guide has been disabled.
  size.set(1440,820);
  for(const level of levels){
    film.graphics(level);
    const calls=draw();
    assert.equal(calls.length,1);
    assert.equal(calls[0].target,null);
  }
  film.dispose();
});

test('Film · al recuperar la imagen se verifican los dos destinos aunque el móvil conserve el tamaño',()=>{
  const {film,draw,targets,invalid}=harness(true);
  film.graphics('balanced');
  draw();
  assert.equal(targets.size,2);
  const released=new Set<string>();
  for(const t of targets)t.addEventListener('dispose',()=>released.add(t.texture.name));
  film.releaseTargets();
  assert.equal(released.size,2);
  invalid.add('Radiancia');
  const frame=draw();
  assert.equal(frame.length,1);
  assert.equal(frame[0].target,null);
  film.dispose();
  const fallback=harness(true,false);
  fallback.film.releaseTargets();
  assert.equal(fallback.draw().length,1);
  fallback.film.dispose();
});

test('Film · requests cannot override the hardware memory guard',()=>{
  const saved=Object.getOwnPropertyDescriptor(navigator,'deviceMemory');
  try{
    Object.defineProperty(navigator,'deviceMemory',{value:2,configurable:true});
    const {film,draw,targets}=harness();
    film.graphics('ultra');
    assert.equal(draw()[0].target,null);
    assert.equal(targets.size,0);
    film.dispose();
  }finally{
    if(saved)Object.defineProperty(navigator,'deviceMemory',saved);
    else Reflect.deleteProperty(navigator,'deviceMemory');
  }
});
