import * as T from 'three';
import type {Ground,Piece} from '../../ground';

// The civic crest uses the same transparent source as layout/Logo.tsx.
// Keep it off the storefront atlas so the blue strokes retain their full
// resolution when a player flies up to the pediment.
export const civicLogo='/brand/latech-logo.webp';

export function civicSeal(scene:T.Scene,ground:Ground,reflectionLayer:number,manager?:T.LoadingManager){
  const host=ground.pieces.find(o=>o.part.brand==='latech');
  if(!host)return;
  const image=new T.TextureLoader(manager).load(civicLogo);
  image.colorSpace=T.SRGBColorSpace;
  image.anisotropy=4;
  const width=2.406;
  const geometry=new T.PlaneGeometry(width,width*264/512);
  const material=new T.MeshStandardMaterial({
    map:image,alphaTest:.39,roughness:.394,metalness:.065,
    emissiveMap:image,emissive:'#ffffff',emissiveIntensity:.54
  });
  const enamel=new T.Mesh(geometry,material);
  enamel.name='Ayuntamiento · Latech';
  enamel.layers.enable(reflectionLayer);
  enamel.receiveShadow=true;
  enamel.matrixAutoUpdate=false;
  // The host is a disc turned onto its side. Undo only its bind scale
  // and align the print with the forward face of the blue enamel insert.
  const {w,h,d}=host.part;
  const socket=new T.Matrix4().makeScale(1/w,1/h,1/d)
    .multiply(new T.Matrix4().makeTranslation(0,.587,-.007))
    .multiply(new T.Matrix4().makeRotationX(-Math.PI/2));
  function update(piece:Piece,pose?:T.Matrix4){
    if(piece!==host)return;
    enamel.visible=!!pose||!piece.dead;
    enamel.matrix.multiplyMatrices(pose??piece.matrix,socket);
    enamel.matrixWorldNeedsUpdate=true;
  }
  update(host);
  scene.add(enamel);
  return {update,dispose(){
    enamel.removeFromParent();geometry.dispose();material.dispose();image.dispose();
  }};
}
