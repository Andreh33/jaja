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

// Perspective crepuscular shafts. Project short cloud-shadow samples into
// the solar tangent plane so the openings drift at the pace of the cloud deck.
// Directional geometry is independent of viewport and reflection camera.
float shafts(vec3 viewRay, float radius, vec2 wind) {
  vec3 right=normalize(vec3(lightDir.z,0.,-lightDir.x));
  vec3 up=cross(lightDir,right);
  vec2 slope=vec2(dot(viewRay,right),dot(viewRay,up))/max(.05,radius);
  float veil=smoothstep(.031,.158,radius)*(1.-smoothstep(.31,.77,radius));
  veil*=.069+.931*smoothstep(-.08,.75,-slope.y);
  vec2 drift=wind*2.7;
  float broad=weather(slope*2.35+drift*.51+17.39).x;
  float narrow=weather(slope*6.28+drift*.87+vec2(-7.,9.)).x;
  float ribbons=weather(slope*18.6+drift*1.83+vec2(13.,6.)).x;
  float passage=.65*broad+.27*narrow+.08*ribbons;
  return veil*(smoothstep(.29,.69,passage)-.34);
}

void main(){
  vec3 ray=normalize(vRay);
  float y=max(.0,ray.y);
  float mu=max(0.,dot(ray,lightDir));
  float sunward=mu*mu*mu;
  float horizon=exp(-y*8.15);
  float clear=1.-clouds;
  vec3 blue=mix(vec3(.086,.324,.567),vec3(.014,.069,.195),smoothstep(.04,.77,y));
  vec3 dust=mix(vec3(.791,.685,.521),vec3(1.63,.457,.175),sunward);
  vec3 sky=mix(blue,dust,horizon);
  sky+=vec3(.395,.269,.064)*(.058*sunward+.197*pow(mu,18.));
  sky+=vec3(.514,.177,.083)*sunward*exp(-y*13.9);
  sky+=vec3(.265,.193,.085)*exp(-y*4.2)*sunward;
  vec3 storm=mix(vec3(.089,.146,.231),vec3(.539,.591,.611),exp(-y*5.7));
  sky=mix(sky,storm,clouds*.85);
  vec3 night=mix(vec3(.0019,.0058,.023),vec3(.093,.134,.194),exp(-y*9.));
  night+=vec3(.094,.14,.223)*pow(mu,18.);
  if(dusk>.003)night+=stars(ray)*smoothstep(.035,.31,y);
  vec3 radiance=mix(sky,night,dusk);

  // The compressed dome bends distant clouds into the skyline, without
  // stretching a flat noise plane into radial streaks at grazing angles.
  vec2 wind=vec2(.0052,-.0023)*seconds;
  vec2 p=ray.xz*(3.52/(y+.46))+wind+vec2(32.,-4.1);
  vec3 field=cloudField(p*vec2(1.08,1.3));
  float gradient=length(field.yz);
  float cloud=smoothstep(.451-.256*clouds,.667-.176*clouds,field.x+.023*(gradient-.65));
  float base=smoothstep(.016,.143,ray.y);
  float optical=base*cloud*(.917+.083*clouds);
  float soft=clamp(.53+.33*dot(field.yz,lightDir.xz),0.,1.);
  float light=clamp(soft*.75+.466-.724*cloud,0.,1.);
  vec3 shade=mix(vec3(.183,.249,.318),vec3(.135,.181,.235),clouds);
  vec3 top=mix(vec3(1.38,1.193,.927),vec3(.579,.686,.739),clouds);
  vec3 colour=mix(shade,top,light);
  float rim=4.*cloud*(1.-cloud);
  colour+=vec3(1.1,.625,.228)*(.203*sunward+1.9*pow(mu,20.))*clear*(1.-.82*cloud);
  colour+=vec3(1.35,.72,.26)*rim*pow(mu,6.)*clear*(.35+.65*soft);
  colour=mix(colour,dust,horizon*.67*clear);
  colour=mix(colour,vec3(.038,.054,.096)*(.28+light)+.12*pow(mu,13.),dusk);
  float thread=weather(p*vec2(2.42,3.8)+wind*1.4+field.x*.76).x;
  float lace=smoothstep(.55,.95,thread-.21*field.x)*smoothstep(.034,.32,y);
  radiance=mix(radiance,mix(top,vec3(.054,.074,.11),dusk),.119*lace);
  radiance=mix(radiance,colour,optical);

  // The actual solar disk is narrow. Its larger apparent size comes from
  // scattered light around the disk and on the cloud edge.
  float radius=length(ray-lightDir);
  float aa=clamp(fwidth(radius),.00036,.0042);
  float disk=1.-smoothstep(.011-aa,.011+aa,radius);
  float sun=pow(mu,107.)*.444 + .00141/(.00038+radius*radius) + 18.*disk;
  vec3 dawn=vec3(1.35,.663,.135)*sun;
  if(radius<.77 && ray.y>-.025 && clear>.01 && dusk<.995) {
    float bands=shafts(ray,radius,wind);
    float strength=clear*(1.-dusk)*(1.-.85*optical)*smoothstep(-.026,.018,ray.y);
    float aperture=pow(mu,17.);
    vec3 shaftTint=vec3(1.,.56,.217);
    radiance*=1.-strength*.32*aperture;
    radiance+=shaftTint*strength*(.147*aperture+.205*bands);
  }
  float moonPlane=1.-smoothstep(.017-aa,.017+aa,radius);
  float mineral=moonPlane>.001?.73+.34*weather(ray.xz*211.).x:.73;
  vec3 moonlight=vec3(.68,.796,1.)*(mineral*moonPlane*2.4+.12*pow(mu,164.));
  radiance+=mix(dawn,moonlight,dusk)*(1.-optical*.968)*(1.-.97*clouds);
  gl_FragColor=vec4(radiance,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
