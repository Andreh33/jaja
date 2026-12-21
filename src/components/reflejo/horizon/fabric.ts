/** Ribbed timber, shutter blades and coated canvas on the harbourfront. */
export const fabrics = `
vec3 shutters(vec3 tint,vec2 uv,float distanceFromEye) {
  vec2 b = abs(uv-.5);
  vec2 grad = fwidth(uv);
  float near = 1.-smoothstep(70.,146.,distanceFromEye);
  float finish = 1.-smoothstep(.018,.055,grad.y);
  float side = smoothstep(.33-grad.x,.359+grad.x,b.x);
  float rail = smoothstep(.449-grad.y,.456+grad.y,b.y) + 1.-smoothstep(.027,.044+grad.y,b.y);
  float frame = clamp(side+rail,0.,1.);
  float bevel = smoothstep(.435,.49,b.x);
  float slats = .63+.38*finish*sin(uv.y*141.);
  float reflected = frame*(.12+.09*bevel);
  return tint*mix(.79,mix(slats,.85,frame)+reflected,near);
}
vec3 cotton(vec3 tint,vec2 uv) {
  float rib=uv.x*9.;
  float stripe=sin(rib*6.283185307);
  float aa=min(.99,.06+fwidth(rib)*2.6);
  float dye=mix(.49,smoothstep(-aa,aa,stripe+.16),1.-smoothstep(.23,.62,aa));
  vec3 ink=mix(tint,vec3(.633,.574,.44),dye);
  ink*=.9+.067*cos(rib*3.14)+.13*uv.y;
  return ink;
}
vec3 joinery(vec3 tint,vec2 uv){
  vec2 st=uv*vec2(2.,2.);
  vec2 rim=abs(fract(st)-.5);
  vec2 pixel=fwidth(st);
  vec2 lip=smoothstep(vec2(.381)-pixel,vec2(.393)+pixel,rim);
  float border=max(lip.x,lip.y);
  float brass=(1.-smoothstep(.01,.045,length((uv-vec2(.84,.403))*vec2(1.,1.95))));
  return tint*(.63+.29*border+.31*uv.y)+vec3(.43,.26,.115)*brass;
}
`;
