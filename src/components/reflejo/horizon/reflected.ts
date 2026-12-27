// One sky for surfaces seen along the whole route. Each material chooses
// how much of that radiance it reflects and the width of its sun lobe.
// The header guard allows a plaza material to also receive the puddle pass.
export const reflectedSky = `
#ifndef REFLEJO_SKY_RADIANCE
#define REFLEJO_SKY_RADIANCE
vec3 skyRadiance(vec3 ray,float dusk,float rain,float cloud){
 float altitude=clamp(ray.y,0.,1.);
 float horizon=1.-smoothstep(.0,.68,altitude);
 vec3 sky=mix(vec3(.143,.454,.846),vec3(.97,.785,.615),horizon);
 sky=mix(sky,vec3(.96,.915,.885),.57*smoothstep(.55,.78,cloud));
 sky=mix(sky,vec3(.31,.43,.54)+.08*horizon,.81*rain);
 sky=mix(sky,vec3(.022,.049,.112)+.032*cloud,dusk);
 float low=smoothstep(.04,.39,dusk)*(1.-smoothstep(.59,.955,dusk));
 return mix(sky,vec3(1.37,.362,.089),low*(1.-rain*.79)*.78*exp(-altitude*3.54));
}
vec3 solarLobe(vec3 ray,float dusk,float rain,float exponent){
 float alignment=clamp(dot(ray,normalize(vec3(.72,.389,.52))),0.,1.);
 float disk=pow(alignment,exponent)*(1.-rain)*(1.-rain)*(1.-dusk);
 return mix(vec3(1.,.693,.411),vec3(1.,.355,.109),smoothstep(.04,.53,dusk))*disk;
}
#endif
`;
