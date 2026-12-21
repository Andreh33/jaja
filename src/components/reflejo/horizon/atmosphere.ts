/** Keep the same extinction on adjoining hills, trees and buildings. */
export const atmosphere = `
vec4 airLayer(vec3 point,vec3 view,float distanceFromEye) {
  float altitude = smoothstep(-3.,61.,point.y);
  float glare = pow(max(dot(-view,uSun),0.),4.);
  vec3 air = mix(vec3(.249,.433,.595),vec3(.592,.506,.396),.26+.73*glare);
  air = mix(air,vec3(.243,.38,.515),.51*altitude*(1.-glare));
  air += vec3(.498,.12,.028)*glare;
  air = mix(air,vec3(.345,.421,.512),uWet*.82);
  air = mix(air,vec3(.025,.046,.09),uDusk);
  float density = .00342+uWet*.0043;
  float depth = max(.0,distanceFromEye-10.)*density*(1.-altitude*.084);
  float coastal = (1.-smoothstep(-1.,18.,point.y))*(1.-smoothstep(8.,85.,cameraPosition.y));
  float mist = .074*coastal*smoothstep(29.,183.,distanceFromEye);
  float transmission = exp(-depth*(.19+depth*(.79+.18*glare))-mist);
  return vec4(air,transmission);
}
`;
