import * as T from 'three';

// Static high-range capture taken 1.31 m above the driving lane. The six
// faces are stored in GPU (+X,-X,+Y,-Y,+Z,-Z) order. Sampling restores the
// 3.14× linear scale in the vehicle material. No capture is run on a player.
export function avenue(manager?:T.LoadingManager){
 const sources=['px','nx','py','ny','pz','nz'].map(face=>'/district/reflejo/avenida-'+face+'.webp');
 const loader=new T.CubeTextureLoader(manager);
 const probe=loader.load(sources);
 probe.name='Paseo de los talleres';
 probe.colorSpace=T.SRGBColorSpace;
 probe.generateMipmaps=true;
 probe.minFilter=T.LinearMipmapLinearFilter;
 probe.magFilter=T.LinearFilter;
 return probe;
}
