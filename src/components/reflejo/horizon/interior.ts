/** Trace a shallow room through an exterior pane. All coordinates derive from the
 * local frame, so a curtain keeps its position as a boat or the camera moves. */
export const interior = `
vec3 behindGlass(vec2 uv, float tag, vec3 eye, vec3 N, float lit, float range, out vec3 glow){
  vec3 right=normalize(cross(vec3(0.,1.,0.),N));
  vec3 ray=vec3(-dot(eye,right),-eye.y,max(.15,dot(eye,N)));
  vec2 pane=(uv-.5)*vec2(1.38,1.88);
  vec3 record=vec3(pane,0.);
  vec3 inv=1./max(abs(ray),vec3(.001));
  vec3 hit=(vec3(1.13,1.39,1.65)-sign(ray)*record)*inv;
  float t=min(min(hit.x,hit.y),hit.z);
  vec3 point=record+t*ray;
  float dim=smoothstep(.15,.43,tag);
  float warm=fract(5.41*tag);
  float level=fract(9.49*tag);
  float fine=1.-smoothstep(70.,151.,range);
  vec2 frame=abs(uv-.5)*2.;
  float edge=smoothstep(.66,.93,max(frame.x,frame.y));
  float bevel=smoothstep(.92,.97,max(frame.x,frame.y));
  float frameShade=.91-.43*edge+.41*bevel;
  float sideWall=step(.994,abs(point.x)/1.13);
  float ceiling=step(1.385,point.y);
  float spot=exp(-dot(point.xy-vec2(.09,.8),point.xy-vec2(.09,.8))*.57);
  float furniture=1.-smoothstep(-.46+level*.24,-.39+level*.24,point.y);
  float cabinet=smoothstep(-.28,.0,point.y)*step(.18+.41*warm,point.x)*step(point.y,.53);
  float shelves=.4+.53*smoothstep(.13,.21,fract(point.y*4.62));
  float light=(.56+.61*spot-.17*sideWall+.28*ceiling)*(1.-.75*furniture-.38*cabinet*shelves);
  // A separate plane of drapes just behind the glass carries a stronger parallax.
  vec2 curtain=uv+ray.xy*.067/max(.27,ray.z);
  float folds=.74+.23*sin(curtain.x*81.)+.13*cos(curtain.x*32.+tag);
  float arch=abs(curtain.x-.47-.08*level)+.12*curtain.y*curtain.y;
  float drape=smoothstep(.24+level*.17,.26+level*.17,arch)*step(.14,warm);
  light=mix(light,folds*(.33+.46*warm),drape*.91);
  vec3 tint=mix(vec3(.79,.49,.21),vec3(.59,.71,.83),smoothstep(.72,.93,warm));
  float skylight=smoothstep(.18+.31*level,.68+.17*level,uDusk)*lit;
  float led=.57+.48*dim;
  vec3 lamp=vec3(1.,.51,.22)*(1.-smoothstep(.021,.12,length(point.xy-vec2(.18,.59))));
  glow=(tint*light+lamp*(1.-drape)*fine)*led*skylight*frameShade;
  vec3 cloth=mix(vec3(.29,.187,.134),vec3(.619,.511,.373),level);
  vec3 behind=mix(vec3(.026,.023,.026),cloth,drape*(.41+.48*warm))*light;
  behind*=1.-.77*uDusk;
  vec3 sky=mix(vec3(.029,.05,.058),vec3(.16,.29,.39),smoothstep(-.04,.23,reflect(-eye,N).y));
  float shine=.23+.71*pow(max(0.,1.-dot(eye,N)),3.);
  vec3 result=mix(behind,sky,shine)*frameShade;
  float band=uv.x+.37*uv.y-.24-.86*level-.46*ray.x;
  float gleam=1.-smoothstep(.06,.22,abs(band));
  result+=vec3(.014,.019,.027)*gleam*fine*dim;
  return result;
}
`;
