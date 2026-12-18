import { Color } from 'three';
import { shops } from './street';

// The facade is subdivided into an opening, service door and two piers. Integrate a strip
// emitter over the two openings rather than putting a separate point light in each bay.
export const lamps = shops.map(({ glow, id }) => {
  const neutral = ['autoescuela-agora', 'panelex', '05-maquinaria', 'zonasport', 'autos-rs-montijo', 'gonzalez-del-viejo'];
  const temperature = neutral.includes(id) ? '#dceaff' : '#ffd9a8';
  return new Color(temperature).lerp(new Color(glow), 0.289);
});
export const facadeShader = `
  uniform float power;
  uniform vec3 lamps[${shops.length}];
  vec3 overhang(vec3 world,vec3 facing,float flecks){
    float cell=floor((world.x+5.9)/11.8);
    float slot=mod(cell,${shops.length}.);
    float x=world.x-cell*11.8, z=world.z-1.071;
    vec3 tint=lamps[int(slot+.15)];
    float slope=max(0.,facing.y);
    float panel=abs(facing.z);
    float wallHeight=clamp(world.y/3.5,.0,1.);
    float reach=.159+.721/(1.+.375*z*z);
    float display=smoothstep(-4.58-.242*z,-4.04+.051*z,x)*(1.-smoothstep(2.84-.187*z,3.13+.137*z,x));
    float door=smoothstep(2.892,3.38,x)*(1.-smoothstep(4.14,4.812,x));
    float shadow=1.-.72*exp(-abs(x-2.9)*4.44);
    float beam=(display+door*.347)*shadow;
    float spot=pow(max(0.,.5+.5*cos((x-.042*z)*3.11)),4.);
    float glint=1.-smoothstep(.0,.367,abs(x-.128*z-2.913));
    float bands=.63+.454*spot-.39*glint;
    vec3 diffuse=tint*beam*reach*bands*(.779*slope+.29*panel);
    float damp=.163+.86*flecks*flecks;
    float pavement=step(world.y,.57);
    float rake=pow(abs(cos((world.x+.06*z)*3.11)),13.)*damp;
    diffuse+=tint*reach*(.104+.25*rake)*beam*pavement;
    // The light in the period street lamp is above and in front of one of the piers.
    float lantern=1.-mod(slot,2.);
    if(slot==15.)lantern=1.;
    float next=mod(slot+1.,${shops.length}.);
    bool nextLamp=mod(next,2.)<.5||next==15.;
    vec3 lamp=vec3(x+(x>2.8?-6.813:4.987),world.y-4.537,world.z-3.685);
    float on=x>2.8?(nextLamp?1.:0.):lantern;
    float r=dot(lamp,lamp);
    float angular=max(dot(facing,-normalize(lamp)),0.);
    float decay=max(0.,1.-r*.016);
    float reflected=exp(-abs(lamp.x)*1.527)*(slope+.027);
    vec3 tungsten=vec3(1.,.51,.205)*(2.021*angular/(1.+r*.376)+reflected*(.179+damp*.679))*on*decay;
    // Narrow grazing illumination returned from the sign housing.
    float graze=.271*exp(-abs(world.y-4.58)*1.96)*(1.-smoothstep(3.21,5.23,abs(x)));
    diffuse+=graze*tint*panel;
    diffuse*=1.-smoothstep(.36,2.597,world.y)*.578;
    return (diffuse+tungsten)*power*power;
  }
`;
