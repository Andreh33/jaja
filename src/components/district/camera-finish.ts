import {
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const vertexShader = `
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }
`;

// Eye-space positions keep the contact radius in metres during the move from street to window.
// The shorter depth derivatives avoid treating a silhouette as part of the wall behind it.
const fieldShader = `
  varying vec2 st;
  uniform sampler2D source;
  uniform sampler2D eyeZ;
  uniform vec2 inverseLens, pixel;
  uniform float clipNear,clipFar;
  vec3 surface(vec2 at) {
    float depth=texture2D(eyeZ,at).x;
    float z=clipNear*clipFar/max(.001,clipFar-depth*(clipFar-clipNear));
    return vec3((at*2.-1.)*inverseLens,-1.)*z;
  }
  vec3 shortSlope(vec3 centre,vec2 dir){
    vec3 a=surface(st+dir)-centre;
    vec3 b=centre-surface(st-dir);
    return abs(a.z)<abs(b.z)?a:b;
  }
  void main(){
    vec3 origin=surface(st);
    vec3 center=texture2D(source,st).rgb;
    float energy=max(max(center.r,center.g),center.b);
    vec3 glare=min(center,vec3(3.21))*smoothstep(.59,1.22,energy);
    float occlusion=0.;
    vec3 bounce=vec3(0.);
    if(origin.z> -55. && energy<1.6){
      vec3 normal=normalize(cross(shortSlope(origin,vec2(pixel.x,0.)),shortSlope(origin,vec2(0.,pixel.y))));
      float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))))*6.283;
      vec2 dir=vec2(cos(phase),sin(phase));
      vec2 project=.5/(-origin.z*inverseLens);
      float bias=.008+abs(origin.z)*.00072;
      for(int i=0;i<12;i++){
        float t=(float(i)+.5)/12.;
        vec2 shift=dir*(.049+.637*t*t)*project;
        vec2 at=clamp(st+shift,pixel,1.-pixel);
        vec3 ray=surface(at)-origin;
        float len2=max(dot(ray,ray),.00001);
        float angular=max(dot(normal,ray)-bias,0.)*inversesqrt(len2);
        float spatial=max(0.,1.-len2*1.173);
        float weight=angular*spatial*spatial;
        occlusion+=weight;
        if(i>=6)bounce+=min(vec3(2.),texture2D(source,at).rgb)*weight;
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
    }
    gl_FragColor=vec4(glare+bounce*.084,1.-min(.717,occlusion*.172));
  }
`;

// Gaussian taps share a bilinear sample. Texture resolution controls the radius of each halo.
const blurShader = `
  varying vec2 st;
  uniform sampler2D inputMap;
  uniform vec2 axis;
  void main(){
    vec3 c=texture2D(inputMap,st).rgb*.227027;
    c+=texture2D(inputMap,st+1.384615*axis).rgb*.316216;
    c+=texture2D(inputMap,st-1.384615*axis).rgb*.316216;
    c+=texture2D(inputMap,st+3.230769*axis).rgb*.07027;
    c+=texture2D(inputMap,st-3.230769*axis).rgb*.07027;
    gl_FragColor=vec4(c,1.);
  }
`;

const lensShader = `
  varying vec2 st;
  uniform sampler2D source,field,glow,mist;
  uniform vec2 pixel;
  uniform float glowAmount;
  void main(){
    vec3 color=texture2D(source,st).rgb;
    vec2 shift=pixel*1.744;
    float ao=texture2D(field,st).a*.41;
    ao+=texture2D(field,st+shift).a*.1475;
    ao+=texture2D(field,st-shift).a*.1475;
    ao+=texture2D(field,st+vec2(-shift.x,shift.y)).a*.1475;
    ao+=texture2D(field,st+vec2(shift.x,-shift.y)).a*.1475;
    vec3 bloom=texture2D(glow,st).rgb*.181+texture2D(mist,st).rgb*.144;
    float highlight=max(max(color.r,color.g),color.b);
    color*=mix(ao,1.,smoothstep(.49,1.33,highlight));
    color+=bloom*glowAmount;
    // Gentle shoulder with a protected black point and a little contrast in the midtones.
    vec3 rolled=max(color-.625,vec3(0.));
    color=min(color,vec3(.625))+.392*(1.-exp(-rolled*2.664));
    float luma=dot(color,vec3(.2126,.7152,.0722));
    color=mix(vec3(luma),color,1.092);
    color=max(vec3(.00038),color*(.932+.146*smoothstep(.017,.432,luma))-.00136);
    vec2 uv=2.*st-1.;
    color*=1.-.159*pow(dot(uv,uv)*.5,1.696);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
    gl_FragColor.rgb+=(grain-.5)/297.;
  }
`;

function target(depth = false, samples = 0) {
  return new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: depth,
    depthTexture: depth ? new DepthTexture(1, 1) : null,
    samples,
  });
}

export function lens(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, mobile: boolean, hdr: boolean) {
  if (!hdr) return null;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const sampleCounts = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array | null;
  // Many mobile GPUs expose 4x as the only MSAA level. At high pixel density the extra
  // colour and depth buffers are costlier than the benefit of four coverage samples.
  const dense = mobile && window.devicePixelRatio >= 2;
  const samples = sampleCounts?.includes(2) ? 2 : !dense && sampleCounts?.includes(4) ? 4 : 0;
  const source = target(true, samples),
    field = target(),
    blurX = target(),
    glow = target(),
    haze = target(),
    mist = target();
  const all = [source, field, blurX, glow, haze, mist];
  const pixel = new Vector2(),
    inverseLens = new Vector2(),
    axis = new Vector2();
  const params = { vertexShader, depthTest: false, depthWrite: false };
  const bleed = new ShaderMaterial({
    ...params,
    fragmentShader: fieldShader,
    uniforms: {
      eyeZ: { value: source.depthTexture },
      source: { value: source.texture },
      pixel: { value: pixel },
      inverseLens: { value: inverseLens },
      clipNear: { value: camera.near },
      clipFar: { value: camera.far },
    },
  });
  const blur = new ShaderMaterial({
    ...params,
    fragmentShader: blurShader,
    uniforms: { inputMap: { value: field.texture }, axis: { value: axis } },
  });
  const final = new ShaderMaterial({
    ...params,
    fragmentShader: lensShader,
    uniforms: {
      source: { value: source.texture },
      field: { value: field.texture },
      glow: { value: glow.texture },
      mist: { value: mist.texture },
      pixel: { value: pixel },
      glowAmount: { value: 1 },
    },
  });
  const plane = new FullScreenQuad(bleed);
  function blurInto(input: WebGLRenderTarget, output: WebGLRenderTarget, x: number, y: number) {
    blur.uniforms.inputMap.value = input.texture;
    axis.set(x / output.width, y / output.height);
    blur.uniformsNeedUpdate = true;
    renderer.setRenderTarget(output);
    plane.render(renderer);
  }
  return {
    source,
    resize(w: number, h: number) {
      pixel.set(1 / w, 1 / h);
      source.setSize(w, h);
      const downscale = mobile ? 2.45 : 2;
      for (const [buffers, ratio] of [
        [[field], downscale],
        [[blurX, glow], 4],
        [[haze, mist], 12],
      ] as const) {
        for (const target of buffers) target.setSize(Math.max(1, Math.ceil(w / ratio)), Math.max(1, Math.ceil(h / ratio)));
      }
    },
    render(lamps: number, seat = false) {
      renderer.setRenderTarget(source);
      renderer.render(scene, camera);
      bleed.uniforms.clipNear.value = camera.near;
      const fov = Math.tan((camera.fov * Math.PI) / 360);
      inverseLens.set(fov * camera.aspect, fov);
      plane.material = bleed;
      renderer.setRenderTarget(field);
      plane.render(renderer);
      plane.material = blur;
      blurInto(field, blurX, 1, 0);
      blurInto(blurX, glow, 0, 1);
      blurInto(glow, haze, 1.38, 0);
      blurInto(haze, mist, 0, 1.38);
      final.uniforms.glowAmount.value = seat ? 0.019 : 0.054 + 0.944 * lamps * lamps;
      plane.material = final;
      renderer.setRenderTarget(null);
      plane.render(renderer);
    },
    dispose() {
      for (const buffer of all) buffer.dispose();
      bleed.dispose();
      blur.dispose();
      final.dispose();
      plane.dispose();
    },
  };
}
