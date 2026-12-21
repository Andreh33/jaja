/** Centimetre-scale limestone and calcified shells at the old wharf.
 * The algae band follows the waterline in metres, including the side walls. */
export const tide = `
vec3 seawall(vec3 stone,vec2 p,vec3 grain,float coarse,float dust,float range,
             inout float rough,bool drain) {
  vec2 wear=texture2D(uNoise,p*.037).br-.5;
  float tideHeight = vWorld.y+.237*coarse+.056*grain.b+.099*wear.r;
  float wet=1.-smoothstep(-.949,-.375,tideHeight);
  float algae=1.-smoothstep(-.83,-.64,tideHeight+.181*wear.y-.23*dust);
  vec2 cell = vec2(p.x+.021*wear.r,p.y+.006*grain.g+.016*coarse)*vec2(.799,2.411);
  cell.x+=.43*mod(floor(cell.y),2.);
  vec2 seam = min(fract(cell),1.-fract(cell));
  float band = min(seam.x*1.3,seam.y*.415);
  float grout = 1.-smoothstep(.007,.018+fwidth(band),band);
  stone*=1.+grain.r*.176+coarse*.306+dust*.398+.174*(hash(floor(cell))-.5);
  stone*=1.-.56*grout*(1.-smoothstep(.012,.068,fwidth(band)));
  stone*=1.-.165*(1.-smoothstep(.014,.059,band));
  stone=mix(stone,vec3(.042,.077,.022)*(.9+.73*grain.x+wear.r*.65),.79*algae);
  stone*=1.-.39*wet;
  rough=.964-.476*wet;
  if(drain) {
    vec2 streak=texture2D(uNoise,vec2(p.x*.215,p.y*.009)).rg-.5;
    float run=abs(vPane.x-.5)+.1*wear.y+.143*streak.g+.066*grain.b;
    float water=1.-smoothstep(.082,.296,run);
    float rusty=1.-smoothstep(.142,.424,run-.05*streak.x);
    float fade=smoothstep(.04,.44,vPane.y)*(1.-smoothstep(.72,.963,vPane.y));
    stone=mix(stone,vec3(.151,.049,.016)*(.54+streak.r),.766*rusty*fade);
    stone*=1.-.587*fade*water;
    rough-=.254*water*fade;
  }
  if(range<18.) {
    vec2 shell=vec2(p.x+.21*p.y,p.y-.18*p.x)*vec2(31.,34.)+wear*1.63;
    vec2 key=floor(shell);
    float radius=hash(key);
    vec2 q=fract(shell)-.5+vec2(.43*radius-.215,.39*hash(key+31.)-.195);
    float r=length(q)*(1.35+.59*wear.x-.57*radius);
    float aa=.72*min(.25,fwidth(r));
    float bed=smoothstep(.48,.78,.344+wear.y*.97+.56*grain.r+.71*coarse+.21*radius);
    float density=bed*(1.-smoothstep(-.73,-.47,tideHeight))*(1.-smoothstep(3.,8.,range));
    float rim=1.-smoothstep(.29-aa,.33+aa,r);
    vec3 pearl=mix(vec3(.39,.35,.271),vec3(.127,.119,.086),radius);
    pearl*=.574+.42*step(-.01,q.y)+.11*sin(12.*atan(q.y,q.x+.00001));
    stone=mix(stone,pearl*mix(.17,1.,smoothstep(.094-aa,.152+aa,r)),density*rim);
  }
  return stone;
}`;
