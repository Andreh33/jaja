import type { Texture, WebGLRenderer } from 'three';
import type { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

// ETC1S albedo only. Keep the matching tangent normals uncompressed. The
// colour maps contain all twelve levels and are vertically flipped offline
// to match TextureLoader's bottom-up uploads.
export function compressedPaving(renderer?:WebGLRenderer) {
  if (!renderer || typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') return;
  const support=renderer.extensions;
  if (!support.has('WEBGL_compressed_texture_etc') &&
      !(support.has('WEBGL_compressed_texture_s3tc') && support.has('WEBGL_compressed_texture_s3tc_srgb')) &&
      !support.has('EXT_texture_compression_bptc')) return;
  const dir='/district/reflejo/vega/basis/';
  let stopped=false, remaining=3;
  let pending:Promise<KTX2Loader>|undefined;
  let instance:KTX2Loader|undefined;
  const timers=new Set<ReturnType<typeof setTimeout>>();
  function dispose() {
    stopped=true;
    for (const id of timers) clearTimeout(id);
    timers.clear();
    instance?.dispose();
    instance=undefined;
  }
  function load(url:string, accept:(texture:Texture)=>void, jpeg:()=>void) {
    if(stopped){jpeg();return}
    let settled=false;
    function complete(texture?:Texture) {
      if(settled || stopped){texture?.dispose();return}
      settled=true;
      clearTimeout(timer);
      timers.delete(timer);
      if(!--remaining)dispose();
      if(texture)accept(texture);
      else jpeg();
    }
    // A worker killed without an error event must never block the streets.
    const timer=setTimeout(()=>complete(),15000);
    timers.add(timer);
    pending??=import('three/examples/jsm/loaders/KTX2Loader.js').then(({KTX2Loader})=>{
      if(stopped)throw new Error('Cancelado');
      instance=new KTX2Loader().setTranscoderPath(dir).setWorkerLimit(1).detectSupport(renderer!);
      return instance;
    });
    void pending.then(loader=>{
      if(settled || stopped)return;
      return loader.loadAsync(url.replace(/\.jpg$/,'.ktx2')).then(complete);
    }).catch(()=>complete());
  }
  return {load,dispose};
}
