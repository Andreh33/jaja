import * as T from 'three';
// The diffuse and normal photographs form one material at a real-world scale.
// Keep fallback atlases until all six textures finish, including on slow connections.
export function paving() {
  const blank = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  const slot = () => ({ value: blank as T.Texture });
  const asphalt = slot(),
    cement = slot(),
    sandstone = slot(),
    asphaltN = slot(),
    cementN = slot(),
    sandstoneN = slot();
  const amount = { value: 0 },
    faces = { value: 0 },
    lime = slot(),
    granite = slot(),
    limeN = slot(),
    graniteN = slot();
  let arrived = 0;
  let started = false,
    disposed = false,
    loaded = 0;
  const loader = new T.TextureLoader();
  const maps: T.Texture[] = [];
  function load() {
    if (
      started ||
      disposed ||
      typeof document === 'undefined' ||
      typeof document.createElementNS !== 'function'
    )
      return;
    started = true;
    const keys = [
      'asphalt_01',
      'concrete_pavement_02',
      'square_concrete_pavers',
      'white_stucco',
      'granite_tile_04',
    ];
    for (const [i, target] of [
      asphalt,
      cement,
      sandstone,
      asphaltN,
      cementN,
      sandstoneN,
      lime,
      granite,
      limeN,
      graniteN,
    ].entries()) {
      const face = i >= 6,
        normal = face ? i >= 8 : i >= 3;
      const url =
        '/district/reflejo/vega/' +
        keys[face ? 3 + (i % 2) : i % 3] +
        (normal ? '_nor_gl_1k.jpg' : face ? '_diff_1k.jpg' : '_diff_2k.jpg');
      loader.load(url, (t) => {
        if (disposed) {
          t.dispose();
          return;
        }
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.colorSpace = normal ? T.NoColorSpace : T.SRGBColorSpace;
        t.anisotropy = 4;
        maps.push(t);
        target.value = t;
        if (face) {
          if (++arrived === 4) faces.value = 1;
        } else if (++loaded === 6) amount.value = 1;
      });
    }
  }
  return {
    faces,
    lime,
    granite,
    limeN,
    graniteN,
    amount,
    asphalt,
    cement,
    sandstone,
    asphaltN,
    cementN,
    sandstoneN,
    load,
    dispose() {
      disposed = true;
      for (const m of maps) m.dispose();
      blank.dispose();
    },
  };
}
export const pavingHead = `
 uniform sampler2D vegaTar,vegaSlabs,vegaSand,vegaTarN,vegaSlabsN,vegaSandN,vegaNormal;
 uniform float vegaScans,vegaLift;
 varying vec3 vStreetWorld;
 vec3 vegaBump(vec3 dp1,vec3 dp2,vec2 duv1,vec2 duv2,vec3 n,vec2 relief){
  vec3 q1=cross(dp2,n),q2=cross(n,dp1);
  vec3 t=q1*duv1.x+q2*duv2.x;
  vec3 b=q1*duv1.y+q2*duv2.y;
  return normalize(n+(t*relief.x+b*relief.y)*inversesqrt(max(1.e-20,max(dot(t,t),dot(b,b)))));
 }
`;
export const roadFinish = `
 // Derivatives before the material branches avoid mip discontinuities at kerbs.
 float proximity=1.-smoothstep(27.,92.,length(vViewPosition));
 vec2 streetUV=vStreetWorld.xz/(road>.5?2.1:1.8);
 vec2 du=dFdx(streetUV),dv=dFdy(streetUV);
 vec2 stu=dFdx(vRegion.xy),stv=dFdy(vRegion.xy);
 vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
 bool track=road>.5;
 bool slab=stone>.5&&vStreetWorld.y<.14;
 bool warm=slab&&vStreetWorld.z>390.;
 if(proximity>.0&&(track||slab)&&vegaScans>.0){
    vec3 realColour=track?textureGrad(vegaTar,streetUV,du,dv).rgb:
      (warm?textureGrad(vegaSand,streetUV,du,dv).rgb:textureGrad(vegaSlabs,streetUV,du,dv).rgb);
    vec2 bump=track?textureGrad(vegaTarN,streetUV,du,dv).xy:
      (warm?textureGrad(vegaSandN,streetUV,du,dv).xy:textureGrad(vegaSlabsN,streetUV,du,dv).xy);
    vec3 coat=realColour;
    if(track){
     vec2 where=streetUV*.226;
     vec3 aging=textureGrad(vegaTar,where,du*.226,dv*.226).rgb;
     float tire=abs(vRegion.z-3.)/.45;
     float rolling=1.-smoothstep(.012,.139,min(abs(tire-.244),abs(tire-.774)));
     float gutter=smoothstep(.818,1.,tire);
     float oldTar=smoothstep(.078,.132,aging.r);
     coat=mix(coat,vec3(dot(coat,vec3(.2126,.7152,.0722))),.72);
     coat*=vec3(.845,.926,1.067)*(.933+.225*oldTar+.34*aging.r-.104*rolling-.224*gutter);
     roughnessFactor-=.068*rolling*proximity;
    }else{
     float salt=textureGrad(vegaTar,streetUV*.37,du*.37,dv*.37).r;
     coat*=mix(vec3(1.05,1.03,1.),vec3(1.06,1.02,.985),float(warm))*(.84+salt*.94);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,coat,proximity*(1.-storm*(road*.29+stone*.21))*.946);
    normal=vegaBump(px,py,du,dv,normal,(bump*2.-1.)*proximity*(track?.54:.69));
 }else if(pattern<16.&&proximity>.001&&vegaLift>.5){
   vec2 atlasUV=vec2(mod(pattern,4.),floor(pattern*.25))*.25+.00390625+fract(vRegion.xy)*.2421875;
   vec2 bumps=textureGrad(vegaNormal,atlasUV,stu*.2421875,stv*.2421875).xy*2.-1.;
   normal=vegaBump(px,py,stu,stv,normal,bumps*proximity*(.66+.36*tiles));
 }
 if(pattern==1.)diffuseColor.rgb*=1.0-clamp(1.0-vRegion.z,0.,.45);
 if((pattern==0.||pattern==2.)&&vStreetWorld.y<1.6){
    float plinth=1.-smoothstep(.12,.84,vStreetWorld.y+.087*lift);
    diffuseColor.rgb*=1.-plinth*vec3(.29,.335,.37);
 }
`;
