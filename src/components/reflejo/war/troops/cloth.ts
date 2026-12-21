import * as T from 'three';
import { boneCount } from './rig';

const vertex=/* glsl */`
uniform highp sampler2D parade;
attribute float joint;
attribute float coat;
attribute float response;
varying vec3 vPattern;
varying float vKind;
varying float vHurt;
mat4 articulation(){
 int column=int(joint)*4;
 int row=gl_InstanceID;
 return mat4(
   texelFetch(parade,ivec2(column,row),0),
   texelFetch(parade,ivec2(column+1,row),0),
   texelFetch(parade,ivec2(column+2,row),0),
   texelFetch(parade,ivec2(column+3,row),0)
 );
}
`;

const surface=/* glsl */`
varying vec3 vPattern;
varying float vKind;
varying float vHurt;
float camo(vec3 a) {
 a=fract(a*vec3(.1077,.1091,.1147));
 a+=dot(a,a.yzx+31.478);
 return fract((a.x+a.z)*a.y);
}
`;

// Samples are in joint-local space, keeping weave and flecktarn attached
// under recoil. Analytic filtering prevents small threaded areas shimmering.
const paint=/* glsl */`
float rivet=0.;
float cloth=1.-step(2.5,vKind);
float texel=max(max(fwidth(vPattern.x),fwidth(vPattern.y)),fwidth(vPattern.z));
float detail=1.-smoothstep(.0013,.0051,texel);
float weave=sin(vPattern.x*1223.+vPattern.z*524.)*sin(vPattern.y*1427.+vPattern.z*766.);
float fleck=camo(floor(vPattern*vec3(38.,55.,43.)));
float mottle=camo(floor(vPattern*vec3(16.,21.,17.)+.23));
if(vKind<1.5){
 float dye=.63*fleck+.37*mottle;
 vec3 colour=dye>.653?vec3(1.37,1.22,1.12):dye<.324?vec3(.37,.441,.43):vec3(.873,1.,.945);
 diffuseColor.rgb*=mix(vec3(1.),colour,1.-smoothstep(.016,.052,texel));
}
diffuseColor.rgb*=1.+cloth*weave*detail*.141;
if(vKind>2.5 && vKind<3.5){
 rivet=.32*detail*step(.919,camo(floor(vPattern*332.)));
 diffuseColor.rgb+=vec3(.156,.121,.09)*rivet;
}
diffuseColor.rgb*=1.+.117*vHurt;
`;

export function combatCloth(count:number){
 const data=new Float32Array(count*boneCount*16);
 const transforms=new T.DataTexture(data,boneCount*4,count,T.RGBAFormat,T.FloatType);
 transforms.minFilter=transforms.magFilter=T.NearestFilter;
 transforms.generateMipmaps=false;
 transforms.needsUpdate=true;
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.073});
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 const shade=(program:T.WebGLProgramParametersWithUniforms)=>{
  program.uniforms.parade={value:transforms};
  program.vertexShader=vertex+program.vertexShader
   .replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    mat3 r=mat3(articulation());
    objectNormal=r*(objectNormal/max(vec3(1.e-7),vec3(dot(r[0],r[0]),dot(r[1],r[1]),dot(r[2],r[2]))));
   `)
   .replace('#include <begin_vertex>',`
    vec3 transformed=(articulation()*vec4(position,1.)).xyz;
    vHurt=response; vPattern=position; vKind=coat;
   `);
 };
 cloth.customProgramCacheKey=()=> 'levante-infantry-2';
 depth.customProgramCacheKey=()=> 'levante-silhouette-2';
 depth.onBeforeCompile=shade;
 cloth.onBeforeCompile=program=>{
  shade(program);
  program.fragmentShader=surface+program.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+paint)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=vKind<1.5?.838+weave*.052*detail:vKind<2.5?.684:vKind<3.5?.392-rivet*.15:.179;
   `)
   .replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    metalnessFactor=vKind<2.5?.013:vKind<3.5?.522:.247;
   `)
   .replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
    totalEmissiveRadiance+=vec3(.41,.069,.018)*vHurt*(.21+rim);
    totalEmissiveRadiance+=diffuseColor.rgb*.14;
    if(vKind>5.5)totalEmissiveRadiance+=vec3(6.,2.81,.591);
    else if(vKind>4.5)totalEmissiveRadiance+=vec3(2.1,.441,.097);
    else if(vKind>3.5)totalEmissiveRadiance+=mix(vec3(.037,.013,.008),vec3(.478,.215,.041),rim);
   `);
 };
 return {cloth,depth,data,transforms,dispose(){cloth.dispose();depth.dispose();transforms.dispose()}};
}
