/** Light over the bay. The same linear radiance feeds both the PMREM
 * and the display. The sky has no texture requests or star sprites. */
export const skyFragment = `
uniform float seconds;
uniform vec3 lightDir;
uniform float clouds;
uniform float dusk;
varying vec3 vRay;

float seed(vec2 point) {
  vec3 q = fract(point.xyx * vec3(.1031,.103,.0973));
  q += dot(q, q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}

// Interpolated density and its two analytical derivatives. Lighting the
// billows this way avoids marching another ray from each point to the sun.
vec3 weather(vec2 p) {
  vec2 i=floor(p), q=fract(p);
  vec2 slope=6.*q*(1.-q);
  vec2 f=q*q*(3.-2.*q);
  float a=seed(i), b=seed(i+vec2(1.,0.)), c=seed(i+vec2(0.,1.)), d=seed(i+1.);
  float k=a-b-c+d;
  return vec3(a + f.x*(b-a)+f.y*(c-a)+k*f.x*f.y, slope*(vec2(b-a,c-a)+k*f.yx));
}

vec3 cloudField(vec2 p) {
  mat2 rotate=mat2(.8,.6,-.6,.8);
  vec3 large=weather(p);
  p=rotate*p*2.17 + large.x*.24;
  vec3 middle=weather(p);
  p=rotate*p*2.31 + middle.x*.38;
  vec3 wisps=weather(p);
  p=rotate*p*2.17;
  float grain=weather(p).x;
  float fibre=weather(rotate*p*2.32).x;
  float density=.49*large.x+.26*middle.x+.134*wisps.x+.077*grain+.039*fibre;
  vec2 d=large.yz+(middle.yz+.67*wisps.yz*rotate)*rotate;
  return vec3(density,d);
}

float stars(vec3 n) {
  vec2 q=n.xz*(238./(n.y+1.24));
  vec2 tile=floor(q);
  float key=seed(tile);
  vec2 local=fract(q)-.5;
  float width=max(.021,length(fwidth(q))*.26);
  float halo=1.-smoothstep(.0,.038+width,length(local));
  return smoothstep(.971,.998,key)*halo*min(.73,.09/width);
}

void main(){
  vec3 ray=normalize(vRay);
  float y=max(.0,ray.y);
  float mu=max(0.,dot(ray,lightDir));
  float sunward=mu*mu*mu;
  float horizon=exp(-y*7.8);
  float clear=1.-clouds;
  vec3 blue=mix(vec3(.12,.357,.63),vec3(.014,.084,.257),smoothstep(.04,.77,y));
  vec3 dust=mix(vec3(1.,.823,.597),vec3(2.18,.98,.408),sunward);
  vec3 sky=mix(blue,dust,horizon);
  sky+=vec3(.88,.64,.389)*(.31*sunward+.38*pow(mu,18.));
  vec3 storm=mix(vec3(.089,.146,.231),vec3(.539,.591,.611),exp(-y*5.7));
  sky=mix(sky,storm,clouds*.85);
  vec3 night=mix(vec3(.0019,.0058,.023),vec3(.093,.134,.194),exp(-y*9.));
  night+=vec3(.094,.14,.223)*pow(mu,18.);
  night+=stars(ray)*smoothstep(.035,.31,y);
  vec3 radiance=mix(sky,night,dusk);

  // The compressed dome bends distant clouds into the skyline, without
  // stretching a flat noise plane into radial streaks at grazing angles.
  vec2 wind=vec2(.0064,-.0027)*seconds;
  vec2 p=ray.xz*(2.68/(y+.32))+wind+vec2(32.,-4.1);
  vec3 field=cloudField(p*vec2(.91,1.34));
  float cloud=smoothstep(.494-.275*clouds,.739-.19*clouds,field.x);
  float base=smoothstep(.016,.143,ray.y);
  float optical=base*cloud*(.883+.117*clouds);
  float soft=clamp(.53+.33*dot(field.yz,lightDir.xz),0.,1.);
  float light=clamp(soft*.72+.55-.67*cloud,0.,1.);
  vec3 shade=mix(vec3(.397,.417,.477),vec3(.135,.181,.235),clouds);
  vec3 top=mix(vec3(1.54,1.38,1.21),vec3(.579,.686,.739),clouds);
  vec3 colour=mix(shade,top,light);
  colour+=vec3(1.,.67,.318)*(.34*sunward+1.7*pow(mu,22.))*clear*(1.-.91*cloud);
  colour=mix(colour,dust,horizon*.67*clear);
  colour=mix(colour,vec3(.038,.054,.096)*(.28+light)+.12*pow(mu,13.),dusk);
  float thread=weather(p*vec2(1.27,5.6)+wind*1.4+field.x*.76).x;
  float lace=smoothstep(.55,.95,thread-.21*field.x)*smoothstep(.034,.32,y);
  radiance=mix(radiance,mix(top,vec3(.054,.074,.11),dusk),.175*lace);
  radiance=mix(radiance,colour,optical);

  // The actual solar disk is narrow. Its larger apparent size comes from
  // scattered light around the disk and on the cloud edge.
  float radius=length(ray-lightDir);
  float aa=clamp(fwidth(radius),.00036,.0042);
  float disk=1.-smoothstep(.011-aa,.011+aa,radius);
  float sun=pow(mu,116.)*.76 + .0051/(.00061+radius*radius) + 32.*disk;
  vec3 dawn=vec3(1.12,.672,.295)*sun;
  float moonPlane=1.-smoothstep(.017-aa,.017+aa,radius);
  float mineral=.73+.34*weather(ray.xz*211.).x;
  vec3 moonlight=vec3(.68,.796,1.)*(mineral*moonPlane*2.4+.12*pow(mu,164.));
  radiance+=mix(dawn,moonlight,dusk)*(1.-optical*.968)*(1.-.97*clouds);
  gl_FragColor=vec4(radiance,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
