import * as T from 'three';
import { sea } from '../ground';
import { berths, offset } from './berths';
import type { Scenery } from './land';
import type { Palette } from './sun';

/** A separate centimetre-resolution exposure for the four moorings. Store
 * the projected location on each vertex in the hull's rest pose. Shadows
 * under the oars and thwarts thus travel with the boat, without a moving
 * shadow camera or an extra draw during play. */
export function shipShade(renderer:T.WebGLRenderer, source:T.Group, sun:Palette, context:Scenery) {
  const size=Math.min(Math.floor(renderer.capabilities.maxTextureSize*.5),context.compact?256:512);
  const texture=new T.DepthTexture(2*size,2*size,T.UnsignedShortType);
  texture.compareFunction=T.LessEqualCompare;
  texture.magFilter=texture.minFilter=T.LinearFilter;
  const buffer=new T.WebGLRenderTarget(2*size,2*size,{
    format:T.RedFormat,depthTexture:texture,generateMipmaps:false,
  });
  const scene=new T.Scene();
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false});
  const eye=new T.OrthographicCamera(-3.79,3.79,2.14,-2.14,.02,12);
  const light=sun.uniforms.uSun.value;
  const point=new T.Vector3(),normal=new T.Vector3(),matrix=new T.Matrix4();
  const previous=renderer.getRenderTarget();
  const auto=renderer.autoClear;
  try {
    renderer.autoClear=false;
    renderer.setRenderTarget(buffer);
    renderer.clear();
    for(const [key,berth] of berths(context.edges).entries()) {
      const col=key%2,row=Math.floor(key/2);
      const target=new T.Vector3(berth.x+Math.sin(berth.yaw)*1.95,-.53,berth.z+Math.cos(berth.yaw)*1.95);
      eye.position.copy(target).addScaledVector(light,6);
      eye.lookAt(target);
      eye.updateMatrixWorld(true);
      matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
      for(const hull of [true,false]){
        const name=(hull?'Bote al amarre · ':'Pantalán · ')+berth.name;
        const item=source.getObjectByName(name);
        if(!(item instanceof T.Mesh))continue;
        const shadow=new T.Mesh(item.geometry,depth);
        if(hull){
          shadow.rotation.y=berth.yaw;
          shadow.position.set(berth.x+Math.sin(berth.yaw)*offset,sea,berth.z+Math.cos(berth.yaw)*offset);
        }
        shadow.updateMatrix();
        scene.add(shadow);
        const vertices=shadow.geometry.getAttribute('position');
        const normals=shadow.geometry.getAttribute('normal');
        const coords=new T.Uint16BufferAttribute(new Uint16Array(vertices.count*3),3,true);
        const scale=3.45/size;
        for(let i=0;i<vertices.count;i++){
          normal.fromBufferAttribute(normals,i).applyQuaternion(shadow.quaternion);
          const bias=normal.dot(light)>=0?scale:-scale;
          point.fromBufferAttribute(vertices,i).applyMatrix4(shadow.matrix)
            .addScaledVector(normal,bias).applyMatrix4(matrix);
          if(Math.abs(point.x)>.986||Math.abs(point.y)>.978)continue;
          coords.setXYZ(i,col*.5+.25+.25*point.x,row*.5+.25+.25*point.y,.49944+.5*point.z);
        }
        item.geometry.setAttribute('harborDepth',coords);
      }
      buffer.viewport.set(size*col,size*row,size,size);
      renderer.setRenderTarget(buffer);
      renderer.render(scene,eye);
      scene.clear();
    }
  } finally {
    renderer.autoClear=auto;
    renderer.setRenderTarget(previous);
    scene.clear();
    depth.dispose();
  }
  sun.paint.defines={...sun.paint.defines,SHADE_MOORINGS:1};
  Object.assign(sun.paint.defaultAttributeValues,{harborDepth:[0,0,0]});
  sun.paint.uniforms.uMooringMap={value:texture};
  return buffer;
}
