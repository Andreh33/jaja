import type { GraphicsLevel } from './graphics';

// Samples are paid only on relief faces, at arm's length. The small startup
// atlas and the emergency renderer keep the existing two-tap approximation.
export function reliefBudget(level: GraphicsLevel, mobile: boolean, limited: boolean) {
  if (limited || level === 'performance') return 0;
  if (mobile) return level === 'ultra' ? 8 : 6;
  return level === 'ultra' ? 16 : 12;
}

// The blue channel in the district atlas is physical height. The blue channel
// of the scanned road normals is Z, so those maps must never enter this path.
export const parallax = `
uniform float uReliefSteps;
vec3 surfaceSample(sampler2D atlas, float index, vec2 st, vec2 dx, vec2 dy){
  vec2 cell = vec2(mod(index,4.),floor(index*.25));
  return textureGrad(atlas, cell*.25+.00390625+fract(st)*.2421875, dx*.2421875, dy*.2421875).rgb;
}
mat3 reliefBasis(vec3 ax, vec3 ay, vec3 N, vec2 dx, vec2 dy){
  vec3 a=cross(ay,N), b=cross(N,ax);
  vec3 t=a*dx.x+b*dy.x, v=a*dx.y+b*dy.y;
  float k=inversesqrt(max(1.e-24,max(dot(t,t),dot(v,v))));
  return mat3(t*k,v*k,N);
}
// Ray origin at the top of the relief, hit interpolated across the first
// crossing. Keep gradients in the continuous (pre-fract, pre-ray) UV frame.
vec3 reliefHitUV(sampler2D atlas,float id,vec2 st,vec2 dx,vec2 dy,mat3 basis,
                 vec3 eye,float depth){
  vec3 hitUV=vec3(st,1.);
  float incidence=dot(basis[2],eye);
  float limit=1./max(.24,incidence);
  vec2 offset=vec2(dot(eye,basis[0]),dot(eye,basis[1]))*(depth*limit);
  // Invert the continuous UV Jacobian. Using only its longer axis washes
  // out mortar across oblique walls and makes relief depend on camera roll.
  float det=dx.x*dy.y-dx.y*dy.x;
  vec2 shift=vec2(offset.x*dy.y-offset.y*dy.x,offset.y*dx.x-offset.x*dx.y);
  float pixels=length(shift)/max(1.e-12,abs(det));
  float weight=smoothstep(.22,1.06,pixels)*smoothstep(.055,.23,incidence);
  if(weight<.003)return hitUV;
  if(uReliefSteps<1. || (id!=2. && id!=7. && id!=8.)){
    float a=surfaceSample(atlas,id,st,dx,dy).b;
    float b=surfaceSample(atlas,id,st-(.78-a)*offset,dx,dy).b;
    hitUV.xy=st-offset*clamp(.78-mix(a,b,.59),-.15,.71)*weight;
  }else{
    // Two pixels of travel do not require a dozen steps. Keep the device
    // budget as a hard cap, even at grazing angles and with the scope.
    float effort=min(1.-smoothstep(.16,.75,incidence),smoothstep(.55,5.,pixels));
    float count=floor(mix(min(4.,uReliefSteps),uReliefSteps,effort)+.5);
    float dz=1./count;
    float last=1.-surfaceSample(atlas,id,st+.22*offset,dx,dy).b;
    float hit=1.;
    for(int j=1;j<=16;j++){
      float z=min(1.,float(j)*dz);
      float gap=1.-surfaceSample(atlas,id,st+(.22-z)*offset,dx,dy).b-z;
      if(gap<=0.||float(j)>=count){
        hit=z-dz*clamp(-gap/max(.00001,last-gap),0.,1.);
        break;
      }
      last=gap;
    }
    vec2 coord=st+(.22-hit)*offset*weight;
    // Only the high profile traces short shadows in mortar crevices.
    if(uReliefSteps>12. && hit>.12){
      vec3 sun=mat3(viewMatrix)*normalize(vec3(.72,.389,.52));
      float ndl=dot(basis[2],sun);
      if(ndl>.06){
        vec2 ray=vec2(dot(sun,basis[0]),dot(sun,basis[1]))*(depth/max(.25,ndl));
        float ridge=0.;
        for(int j=1;j<=4;j++){
          float rise=hit*float(j)*.25;
          float cap=surfaceSample(atlas,id,coord+ray*rise,dx,dy).b;
          ridge=max(ridge,cap-(1.-hit+rise));
        }
        hitUV.z-=.34*weight*smoothstep(.06,.32,ndl)*smoothstep(.04,.27,ridge);
      }
    }
    hitUV.xy=coord;
  }
  return hitUV;
}
`;
