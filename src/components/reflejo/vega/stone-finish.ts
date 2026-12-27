// Screen-space derivative of a height authored in metres. The same relief
// works on ramps, rotated paving courses and vertical retaining walls.
export const stoneFinish = `
vec3 stoneRelief(vec3 eyePosition, vec3 N, float millimetres) {
  vec3 dx=dFdx(eyePosition),dy=dFdy(eyePosition);
  vec3 a=cross(dy,N),b=cross(N,dx);
  float area=dot(a,dx);
  vec3 slope=(dFdx(millimetres)*a+dFdy(millimetres)*b)*.001;
  slope*=sign(area)/max(abs(area),1.e-10);
  return normalize(N-slope*inversesqrt(max(1.,dot(slope,slope)*5.5)));
}
`;
