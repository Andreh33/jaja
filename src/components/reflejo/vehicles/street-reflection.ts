import { Vector2, type CubeTexture, type Texture } from 'three';

type Surface = {
  passingWalls:{value:Texture|null};
  wallOrigin:{value:Vector2};
};
// Vehicle paint compiles before the valley finishes loading. Keep a stable
// handle on the same elevation texture already used by the wet pavement.
const surfaces=new WeakMap<CubeTexture,Surface>();
export function streetReflection(probe:CubeTexture){
  let surface=surfaces.get(probe);
  if(!surface){
    surface={passingWalls:{value:null},wallOrigin:{value:new Vector2(-1e6,-1e6)}};
    surfaces.set(probe,surface);
  }
  return surface;
}

export function linkStreet(probe:CubeTexture,skyline:{profile:Texture;origin:Vector2}){
  const surface=streetReflection(probe);
  surface.passingWalls.value=skyline.profile;
  surface.wallOrigin.value=skyline.origin;
}

// Three near-field taps only on nearby panels at grazing angles. Direction
// is already in world space, including steering and the bonnet's curvature.
export const streetLight=`
uniform sampler2D passingWalls;
uniform vec2 wallOrigin;
vec3 streetLight(vec3 image,vec3 site,vec3 ray,float dusk){
  vec2 ground=site.xz-wallOrigin;
  if(site.x<350. || ray.y>.73 || ray.y<-.31 ||
     any(greaterThan(abs(ground-64.),vec2(34.))))return image;
  float nearPanel=1.-smoothstep(8.,23.,distance(cameraPosition,site));
  if(nearPanel<.001)return image;
  float cover=0.;
  vec3 wall=vec3(0.);
  for(int j=0;j<3;j++){
    float reach=4.5+float(j)*(4.5+float(j)*2.);
    vec4 shape=textureLod(passingWalls,(ground+ray.xz*reach)/128.,0.);
    float above=site.y+reach*ray.y;
    float part=(1.-cover)*smoothstep(-.45,.31,above)*
      smoothstep(.34,1.4,shape.a*42.5-above);
    wall+=part*shape.rgb*shape.rgb;
    cover+=part;
  }
  float blend=nearPanel*.74*(1.-smoothstep(.48,.73,ray.y));
  return image*(1.-blend*cover)+wall*blend*mix(vec3(1.05,.96,.83),vec3(.29,.26,.23),dusk);
}
`;
