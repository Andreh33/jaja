/** Linear relative material values. Used on intact geometry and moving fragments. */
export const pigment=`uniform sampler2D finishSheet;
uniform float mapped;
vec3 readPigment(float index,vec2 coord,vec2 dx,vec2 dy){
 vec2 cell=vec2(mod(index,4.),floor(index*.25));
 vec2 gradX=dx*.2421875;
 vec2 gradY=dy*.2421875;
 vec2 tile=fract(coord);
 // Gradients belong to the unwrapped coordinates, including across tile edges.
 vec2 uv=cell*.25+.00390625+tile*.2421875;
 vec3 texel=textureGrad(finishSheet,uv,gradX,gradY).rgb;
 return texel;
}
vec3 pickSurface(float index,vec2 coord){return readPigment(index,coord,dFdx(coord),dFdy(coord));}
float detailValue(float materialIndex, vec3 raw) {
 float luma=dot(raw,vec3(.35,.52,.13));
 float baseValue = float[16](0.88651,0.73598,0.46647,0.31719,0.38049,0.65878,0.70378,0.39593,0.53569,0.47433,0.69855,0.47129,0.36474,0.67942,0.34384,0.53399)[int(materialIndex)];
 float gain = float[16](2.97,2.51,2.67,2.65,3.37,2.34,1.91,3.65,2.35,1.54,1.49,2.07,1.92,1.87,2.16,2.09)[int(materialIndex)];
 return clamp((luma-baseValue)*gain,-.78,.82);
}
vec3 meanChroma(float materialIndex){
 return vec3[16](vec3(0.03114,-0.00416,-0.05906),vec3(0.08755,-0.01833,-0.16343),vec3(0.17275,-0.07039,-0.18804),vec3(0.00438,0.00046,-0.00346),vec3(0.18814,-0.06284,-0.25108),vec3(-0.01956,0.00789,0.02357),vec3(0.03740,-0.00966,-0.06064),vec3(0.21976,-0.09789,-0.19985),vec3(0.01333,-0.00236,-0.02589),vec3(-0.27433,0.15312,0.12567),vec3(0.08184,-0.01620,-0.15737),vec3(0.10910,-0.03207,-0.16541),vec3(0.03526,-0.00788,-0.06278),vec3(0.10097,-0.02060,-0.18138),vec3(0.00126,0.00126,-0.00266),vec3(0.12876,-0.00850,-0.31830))[int(materialIndex)];
}
vec3 grainColour(float materialIndex,vec3 raw,float detail,float weight) {
 float luma=dot(raw,vec3(.35,.52,.13));
 vec3 chroma=raw-vec3(luma)-meanChroma(materialIndex);
 float variations=clamp(1.+detail*weight,.19,1.82);
 return clamp(vec3(variations)+.96*chroma*weight,.165,1.84);
}
`;
