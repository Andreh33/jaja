import * as T from 'three';
import type { Ground } from '../ground';
import sheet from './sheet.json';

const books = new Map(Object.entries(sheet.details).map(([id, book], i) => [id, {...book, key:i}]));
export const baseUrl = '/district/reflejo/showroom/';

/**
 * One extra sheet at most. A slow connection, a brief look down the street
 * and the mirrored camera over the water never trigger detail downloads.
 * The primary atlas stays on-screen while a replacement is in flight.
 */
export function nearPrints(mesh: T.InstancedMesh<T.PlaneGeometry,T.ShaderMaterial>, ground: Ground) {
  const hints = navigator as Navigator & {deviceMemory?:number; connection?:{saveData?:boolean; effectiveType?:string}};
  const memory = hints.deviceMemory ?? 8;
  const limited = hints.connection?.saveData || memory <= 3 || hints.connection?.effectiveType?.endsWith('2g');
  const compact = !!limited || memory < 8 || hints.connection?.effectiveType === '3g';
  const pages = new T.InstancedBufferAttribute(new Float32Array(mesh.count*4),4);
  const owners = new T.InstancedBufferAttribute(new Float32Array(mesh.count),1);
  mesh.geometry.setAttribute('detailPage', pages);
  mesh.geometry.setAttribute('printOwner', owners);
  const uniform = mesh.material.uniforms;
  uniform.closeBook = {value:null};
  uniform.activeOwner = {value:-2};
  uniform.focus = {value:0};

  const set = new Map<number,string>();
  function assign(index:number, id:string, slot:number) {
    const book = books.get(id);
    const item = book?.tiles[slot];
    if (!book || !item) {
      owners.setX(index, -1);
      return;
    }
    const [x,y,w,h] = item;
    pages.setXYZW(index, x/sheet.fineWidth,y/sheet.fineHeight,w/sheet.fineWidth,h/sheet.fineHeight);
    owners.setX(index, book.key);
    set.set(book.key,book.file);
  }

  const photos = new T.TextureLoader();
  const retryAt = new Map<number,number>();
  const camera = new T.Vector3(), direction = new T.Vector3();
  const landmark = new T.Vector3(), front = new T.Vector3(), view = new T.Vector3();
  const matrix = new T.Matrix4(), clip = new T.Matrix4();
  const frustum = new T.Frustum(), extent = new T.Sphere(landmark);
  const axis = new T.Vector3();
  let selected = -1;
  let queued = -1;
  let next = 0, queuedAt = 0, softenedAt = 0, lastLook = 0;
  let disposed = false;
  let current: T.Texture | undefined;
  let request: T.Texture | undefined;

  function clear(){
    uniform.activeOwner.value = -2;
    uniform.closeBook.value = null;
    current?.dispose();
    current = undefined;
  }

  function sharpen(key:number) {
    request = photos.load(baseUrl + set.get(key)!, texture => {
      request = undefined;
      if (disposed || key !== queued) {
        texture.dispose();
        return;
      }
      clear();
      current = texture;
      texture.colorSpace = T.SRGBColorSpace;
      texture.flipY = false;
      texture.anisotropy = 4;
      uniform.closeBook.value = texture;
      uniform.activeOwner.value = key;
      uniform.focus.value = 0;
      softenedAt = performance.now();
    }, undefined, () => {
      // A transient failure gets one retry, while looking at that same store.
      if (!disposed) retryAt.set(key, retryAt.has(key) ? Infinity : performance.now()+9000);
      request?.dispose();
      request = undefined;
    });
  }

  function candidate(cam:T.Camera, now:number){
    camera.setFromMatrixPosition(cam.matrixWorld);
    cam.getWorldDirection(direction);
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    let id = -1, best = 7.2;
    for (let i=0; i<mesh.count; i++) {
      const key = owners.getX(i);
      if (key < 0 || (retryAt.get(key) ?? 0) > now) continue;
      mesh.getMatrixAt(i, matrix);
      landmark.setFromMatrixPosition(matrix);
      const distance = view.subVectors(landmark,camera).length();
      if (distance > 6.8 || distance < .04) continue;
      view.multiplyScalar(1/distance);
      const center = view.dot(direction);
      if (center < .49) continue;
      front.setFromMatrixColumn(matrix,2).normalize();
      if (front.dot(view) > -.14) continue;
      const score = distance + (1-center)*2.4 - (key === selected ? 1.18 : 0);
      if (score >= best) continue;
      const w2 = axis.setFromMatrixColumn(matrix,0).lengthSq();
      const h2 = axis.setFromMatrixColumn(matrix,1).lengthSq();
      extent.radius = .5*Math.sqrt(w2+h2);
      if (!frustum.intersectsSphere(extent)) continue;
      // Do not fetch art in a neighbouring room. Glass can be seen through
      // and the physical opening remains usable after a wall is removed.
      if (key !== uniform.activeOwner.value && ground.ray(camera,view,distance-.02,'camera').item) continue;
      id = key;
      best = score;
    }
    return id;
  }

  if (!limited) mesh.onBeforeRender = (renderer,_scene,cam) => {
    if (renderer.getRenderTarget() || disposed) return;
    const now = performance.now();
    if (current) uniform.focus.value = Math.min(1, (now-softenedAt)/210);
    if (now < next) return;
    next = now + 104;
    selected = candidate(cam,now);
    if (selected !== queued) { queued = selected; queuedAt = now; }
    if (selected < 0) {
      if (current && now - lastLook > 10000) clear();
      return;
    }
    lastLook = now;
    if (selected !== uniform.activeOwner.value && !request && now - queuedAt > 145) sharpen(selected);
  };
  return {
    assign,
    compact,
    dispose(){
      disposed = true;
      request?.dispose();
      request = undefined;
      clear();
    },
  };
}
