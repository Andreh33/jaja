import {glOrigin,glSize} from '../geography'

/** One shared dynamic ceiling field for the visor, gloves, bodywork and
 * glazing. The underground arcade sits below the surface map altogether. */
export const shelter=`
#ifdef FIELD_CEILING
 uniform sampler2D fieldCeiling;
#endif
float roofAt(vec3 p){
 float underground=(1.-smoothstep(-.59,-.41,p.y))*(1.-smoothstep(-73.22,-72.78,p.z));
 #ifdef FIELD_CEILING
  vec2 address=(p.xz+${glOrigin})/${glSize};
  float ceiling=texture2D(fieldCeiling,address).b;
  float weight=1.-smoothstep(3.21,4.96,p.y);
  return max(underground,smoothstep(.03,.969,ceiling)*weight);
 #else
  return underground;
 #endif
}
vec3 reflectedRoom(vec3 p,vec3 r){
 // Intersect a pair of luminaires with the actual ceiling plane. Their
 // streaks move with the viewer and the curvature of the metal, without
 // drawing an additional reflective view of the street.
 float height=mix(4.113,-.77,1.-smoothstep(-1.3,-.67,p.y));
 float k=clamp((height-p.y)/max(.122,r.y),.0,26.);
 vec2 ceiling=p.xz+r.xz*k;
 vec2 u=ceiling*vec2(.383,.243)+vec2(.139,.175);
 vec2 span=clamp(fwidth(u),vec2(.001),vec2(.5));
 vec2 stripe=abs(fract(u)-.5);
 float fluorescent=(1.-smoothstep(.007,.017+span.x,abs(stripe.x-.028)))*
   (1.-smoothstep(.221,.244+span.y,stripe.y))*smoothstep(.207,.287,r.y);
 fluorescent*=.017/(.017+span.x);
 float gallery=(1.-smoothstep(.018,.056+span.x,abs(stripe.x-.028)))*
   (1.-smoothstep(.224,.273+span.y,stripe.y))*smoothstep(.179,.282,r.y);
 float sky=smoothstep(-.31,.749,r.y);
 vec3 ambient=mix(vec3(.02,.016,.013),vec3(.118,.112,.105),sky);
 return ambient+vec3(.971,.979,1.)*(fluorescent*2.7+gallery*.178);
}
`
