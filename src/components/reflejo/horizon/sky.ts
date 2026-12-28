/** Light over the bay. The same linear radiance feeds both the PMREM
 * and the display. The sky has no texture requests or star sprites. */
export const skyFragment = `
uniform float seconds;
uniform vec3 lightDir;
uniform float clouds;
uniform float dusk;
uniform vec4 thunderhead;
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
  vec3 grain=weather(p);
  vec3 fibre=weather(rotate*p*2.32);
  // A denser, soft core with finer ridges at the edge facing the sun.
  // Keep the differential in sky coordinates for the reflected dome.
  float density=.493*large.x+.248*middle.x+.132*wisps.x+.084*grain.x+.043*fibre.x;
  vec2 d=large.yz+(middle.yz*.95+(.84*wisps.yz+.43*grain.yz*rotate)*rotate)*rotate;
  #ifndef SKY_COMPACT
   vec3 fringe=weather(rotate*p*4.97+middle.x);
   float cutoff=1.-smoothstep(.26,1.56,length(fwidth(p))*4.97);
   density+=cutoff*(fringe.x-.5)*.032;
   d+=cutoff*(.18*fibre.yz+.21*fringe.yz);
  #endif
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
  float sunset=smoothstep(.04,.39,dusk)*(1.-smoothstep(.59,.955,dusk))*(1.-.79*clouds);
  // A cooler zenith, pale at low elevations. The backscattered lobe
  // is blue in the direction opposite to the sun instead of yellow fog.
  float backlight=max(0.,-dot(ray,lightDir));
  vec3 blue=mix(vec3(.070,.305,.625),vec3(.012,.061,.201),smoothstep(.028,.76,y));
  blue*=1.+backlight*vec3(-.085,.029,.146);
  vec3 dust=mix(vec3(.758,.697,.596),vec3(1.46,.489,.22),sunward);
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
  vec3 ember=mix(vec3(.934,.242,.062),vec3(2.19,.566,.091),sunward);
  vec3 high=mix(vec3(.139,.061,.17),vec3(.049,.074,.18),smoothstep(.18,.84,y));
  radiance=mix(radiance,mix(high,ember,exp(-y*3.56)),sunset*.92);

  // The compressed dome bends distant clouds into the skyline, without
  // stretching a flat noise plane into radial streaks at grazing angles.
  vec2 wind=vec2(.0052,-.0023)*seconds;
  vec2 p=ray.xz*(3.96/(y+.53))+wind+vec2(32.,-4.1);
  vec3 field=cloudField(p*vec2(1.08,1.3));
  float gradient=length(field.yz);
  float threshold=.497-.286*clouds;
  float mass=field.x+.018*(gradient-.65);
  float cloud=smoothstep(threshold,threshold+.146+.112*clouds,mass);
  float base=smoothstep(.008,.139,ray.y);
  float optical=base*cloud*(.966+.034*clouds);
  // Approximate transmission through a short illuminated ridge. Use
  // the existing analytical slope on phones. Desktop also tests a
  // second, coarser slice towards the sun for soft internal shadow.
  float facing=-dot(field.yz,lightDir.xz);
  float scatter=.56+.34*facing;
  float body=smoothstep(.49,.77,field.x+.176*clouds);
  #ifndef SKY_COMPACT
   vec2 ridge=p*vec2(1.08,1.3)+lightDir.xz*(.139+.119*body);
   float a=weather(ridge).x;
   float b=weather(mat2(.8,.6,-.6,.8)*ridge*2.17+a*.24).x;
   float massAhead=.667*a+.333*b;
   scatter+=clamp((field.x-massAhead)*1.46,-.19,.25);
  #endif
  float soft=clamp(scatter,0.,1.);
  float light=clamp(.19+.58*soft+.386*(1.-cloud)-.353*body,0.,1.);
  vec3 shade=mix(vec3(.165,.228,.329),vec3(.108,.151,.208),clouds);
  vec3 top=mix(vec3(1.57,1.493,1.369),vec3(.52,.632,.73),clouds);
  vec3 colour=mix(shade,top,light);
  float rim=4.*cloud*(1.-cloud);
  colour+=vec3(1.1,.625,.228)*(.184*sunward+2.44*pow(mu,20.))*clear*(1.-.82*cloud);
  colour+=vec3(1.35,.86,.393)*rim*pow(mu,6.)*clear*(.35+.65*soft);
  colour=mix(colour,dust,horizon*.67*clear);
  colour=mix(colour,vec3(.038,.054,.096)*(.28+light)+.12*pow(mu,13.),dusk);
  vec3 evening=mix(vec3(.136,.076,.124),vec3(1.47,.471,.167),light);
  colour=mix(colour,evening+ember*rim*(.17+.54*sunward),sunset*.89);
  float thread=weather(p*vec2(2.42,3.8)+wind*1.4+field.x*.76).x;
  float lace=smoothstep(.55,.95,thread-.27*field.x)*smoothstep(.034,.32,y);
  radiance=mix(radiance,mix(top,vec3(.054,.074,.11),dusk),.077*lace);
  radiance=mix(radiance,colour,optical);
  if(clouds>.07){
    // The lower edge of the storm hangs below the cloud deck. Vertical
    // streaks share its density field, leaving the skyline visible beneath.
    float rainBand=smoothstep(.014,.081,ray.y)*(1.-smoothstep(.102,.335,y));
    float streak=clamp(.39+.53*thread+.126*field.y,0.,1.);
    vec3 veil=mix(vec3(.238,.303,.374),vec3(.048,.066,.099),dusk);
    radiance=mix(radiance,veil,clouds*clouds*rainBand*streak*.67);
    if(thunderhead.w>.001){
      vec3 axis=normalize(thunderhead.xyz);
      float glow=max(.0,dot(axis,ray));
      float glow4=glow*glow*glow*glow;
      float spill=glow4*glow4*glow4;
      float arc=0.;
      if(glow>.94&&y<.34&&ray.y>.008){
        float side=dot(ray.xz,vec2(axis.z,-axis.x));
        float bend=(weather(vec2(y*24.,axis.x*17.)).x-.5)*.065
                   +(weather(vec2(y*104.,axis.z*15.)).x-.5)*.021;
        float wire=abs(side+bend-.184*(y-.15));
        arc=(1.-smoothstep(.00045,.0034,wire))*smoothstep(.012,.105,y)*(1.-smoothstep(.21,.331,y));
      }
      radiance+=vec3(.672,.803,1.)*thunderhead.w*(spill*(.208+.639*optical+.41*rim)+arc*1.73);
    }
  }

  // The actual solar disk is narrow. Its larger apparent size comes from
  // scattered light around the disk and on the cloud edge.
  float radius=length(ray-lightDir);
  float aa=clamp(fwidth(radius),.00036,.0042);
  float disk=1.-smoothstep(.011-aa,.011+aa,radius);
  float sun=pow(mu,107.)*.444 + .00141/(.00038+radius*radius) + 18.*disk;
  vec3 dawn=mix(vec3(1.35,.663,.135),vec3(1.87,.487,.068),sunset)*sun;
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
