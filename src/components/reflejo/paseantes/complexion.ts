import type {BufferGeometry} from 'three';
import {eyeSpacing} from './model-face';
import {joint} from './rig';

// Only close passers-by in a portrait batch use these surface codes.
// Reuse the existing material byte, UVs and eye pose, without a new atlas.
export function shadePasserby(g:BufferGeometry,style:number){
 const {position,finish,dye,expression,uv,joint:bone}=g.attributes;
 for(let i=0;i<position.count;i++){
  const j=bone.getX(i),f=finish.getX(i),d=dye.getX(i);
  if(j===joint.chest||j===joint.leftArm||j===joint.rightArm||
     j===joint.leftForearm||j===joint.rightForearm){
   if(f===0&&d===1)finish.setX(i,30+style);
   continue;
  }
  if(j!==joint.head)continue;
  const e=expression.getX(i);
  if(e>.87&&e<.93){
   finish.setX(i,26);
   const x=position.getX(i)/1.114,y=(position.getY(i)-.15)/1.107+.15;
   uv.setXY(i,x-Math.sign(x)*eyeSpacing(style),y-.1198);
  }else if(f===1&&d===3)finish.setX(i,18+style);
  else if(f===2&&d===4)finish.setX(i,27);
  else if(f===5)finish.setX(i,28);
 }
}

export const complexionGLSL=`
 float wash(vec2 uv,vec2 origin,vec2 extent){
   vec2 d=(uv-origin)/extent;
   float t=max(0.,1.-dot(d,d));
   return t*t;
 }
 float pore(vec2 p){
   vec3 t=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   t+=dot(t,t.yzx+33.33);
   return fract((t.x+t.y)*t.z);
 }
 float weave(float t,float width){
   float aa=clamp(.65*fwidth(t),.007,.5);
   return (1.-smoothstep(width-aa,width+aa,abs(fract(t+.5)-.5)))*
     (1.-smoothstep(.26,.46,aa));
 }
`;

export const applyComplexion=`
 if(finishType>17.5){
   float mark=floor(finishType+.5);
   vec3 pointMM=1000.*vec3(vTailor.x/1.114,(vTailor.y-.15)/1.107+.15,vTailor.z/1.11);
   vec2 p=vec2(abs(pointMM.x),pointMM.y);
   if(mark>29.5){
     finishType=0.;
     vec2 f=1000.*vSurface.xy;
     if(mark==30.||mark==32.){
       // Woven windowpane on the shirt and a smaller overcheck on wool.
       vec2 grid=f/(mark==30.?49.:36.);
       float over=max(weave(grid.x,.054),weave(grid.y,.05));
       float under=weave(grid.x+.116,.017)+weave(grid.y+.115,.019);
       diffuseColor.rgb*=1.-over*vec3(.39,.32,.27)+.14*under;
       diffuseColor.rgb+=vec3(.068,.045,.03)*under;
     }else if(mark==34.||mark==37.){
       float pin=weave((f.x+.11*f.y)/19.,.043);
       diffuseColor.rgb+=vec3(.041,.045,.039)*pin;
     }else if(mark==35.){
       vec2 stitch=f*vec2(.042,.027);
       float diamond=weave(stitch.x+stitch.y,.054)+weave(stitch.x-stitch.y,.054);
       diffuseColor.rgb*=1.-.19*diamond;
     }
   }else if(mark<25.5){
     finishType=1.;
     float type=mark-18.;
     float facing=smoothstep(23.,68.,-pointMM.z);
     float older=float(type==2.||type==5.||type==6.);
     float x=p.x,y=p.y;
     float lids=wash(p,vec2(31.,118.),vec2(24.,14.));
     float hollow=wash(p,vec2(29.,112.),vec2(23.,11.));
     float temple=wash(p,vec2(57.,123.),vec2(18.,23.));
     float bridge=wash(p,vec2(0.,104.),vec2(7.,23.));
     float ala=wash(p,vec2(10.,85.),vec2(13.,10.));
     float lip=wash(p,vec2(0.,51.),vec2(20.,6.));
     float rose=wash(p,vec2(45.,95.),vec2(32.,26.));
     float ridge=wash(p,vec2(38.,102.),vec2(22.,9.));
     float philtrum=wash(p,vec2(0.,73.),vec2(4.,8.));
     float lidArch=1.-min(1.,pow(abs(x-31.)/16.,2.));
     float crease=wash(p,vec2(31.,123.+6.2*lidArch),vec2(19.,2.3));
     float shut=wash(p,vec2(31.,119.-2.*lidArch),vec2(18.,1.62))*smoothstep(.72,.97,vTailor.w);
     float fold=wash(p,vec2(20.+(82.-y)*.38,70.),vec2(3.4,19.));
     float shadow=.41*lids+.19*hollow+.16*temple+.26*lip+.18*philtrum+
       .41*crease+(.107+.18*older)*fold+.38*shut;
     vec3 tone=vec3(1.+.17*bridge+.16*ridge-shadow);
     tone*=vec3(1.07,.985,.965);
     tone*=1.+vec3(.081,-.141,-.142)*(rose+.82*ala);
     tone*=1.+vec3(-.06,-.096,-.01)*hollow;
     float underEye=wash(p,vec2(32.,110.-4.8*lidArch),vec2(17.,1.72));
     tone*=1.-(.11+.26*older)*underEye;
     if(older>.5){
       float creaseY=y-.25*(x-49.);
       float corner=wash(vec2(x,creaseY),vec2(49.,119.),vec2(12.,9.));
       tone*=1.-.24*corner*(.5+.5*cos(creaseY*1.73));
       float furrow=wash(p,vec2(13.,148.),vec2(39.,8.));
       tone*=1.-.13*furrow*(.5+.5*sin(y*1.49+.043*x));
     }
     float clarity=1.-smoothstep(.72,2.1,fwidth(y));
     vec2 cell=pointMM.xy*.305;
     float rand=pore(floor(cell));
     float mote=1.-smoothstep(.067,.239,length(fract(cell)-.5));
     tone*=1.-clarity*rose*step(.76,rand)*mote*.37;
     float edge=1.-smoothstep(68.-.15*x,84.-.15*x,y);
     float beard=float(type==0.||type==4.)+.39*float(type==6.||type==2.);
     tone*=1.-edge*beard*(.19+.23*clarity*pore(floor(pointMM.xy*1.14)));
     float hairline=1.-smoothstep(137.,168.,y);
     float brim=float(type==2.||type==4.||type==6.);
     tone*=mix(.72-.24*brim,1.,hairline);
     diffuseColor.rgb*=mix(vec3(1.),tone,facing);
     diffuseColor.rgb*=mix(vec3(1.07,.82,.79),vec3(1.),1.-smoothstep(69.,82.,x));
   }else if(mark==26.){
     // The cornea follows the eyelid patch. Keep the iris circular under
     // a narrowing lid and clip its edge to the almond-shaped opening.
     finishType=5.;
     vec2 eye=vSurface.xy*1000.;
     eye.y-=vTailor.w*(eye.y+3.4);
     vec2 iris=eye+vec2(4.32*vLook.x,-2.16*vLook.y);
     float r=length(iris);
     float aa=clamp(.65*fwidth(r),.37,1.8);
     float pupil=1.-smoothstep(2.42-aa,2.42+aa,r);
     float irisMask=1.-smoothstep(5.83-aa,5.83+aa,r);
     float crease=smoothstep(1.4,4.2,eye.y+.018*eye.x*eye.x);
     float rays=sin(21.*atan(iris.y,iris.x+.0001)+r*.81);
     vec3 irisTone=vec3(.136,.071,.031)*(.9+.16*rays-.053*iris.y);
     irisTone*=1.-.71*smoothstep(4.41,5.71,r);
     irisTone=mix(irisTone,vec3(.009,.006,.007),pupil);
     vec3 sclera=vec3(.64,.55,.49)*(1.-.38*smoothstep(6.,14.,abs(eye.x)));
     vec3 eyeTone=mix(sclera,irisTone,irisMask)*(1.-.49*crease);
     float glint=1.-smoothstep(.36,1.21,length(iris-vec2(-1.62,1.67)));
     eyeTone+=vec3(.94,.91,.85)*glint+.22*wash(iris,vec2(2.6,-1.7),vec2(.73,.65));
     diffuseColor.rgb=mix(eyeTone,vec3(.033,.019,.016),smoothstep(.68,.94,vTailor.w));
   }else if(mark==27.){
     finishType=2.;
     float comb=pointMM.x+.23*pointMM.z+.16*p.y;
     float part=sin(comb*.46+.029*p.y);
     float sheen=.146*part+.093*cos(comb*1.32-.09*p.y);
     float nape=smoothstep(46.,206.,p.y);
     diffuseColor.rgb*=.78+.38*nape+sheen;
   }else if(mark==28.){
     finishType=5.;
     float sky=smoothstep(109.,133.,p.y+pointMM.x*.065);
     diffuseColor.rgb*=mix(vec3(.57,.48,.42),vec3(1.33,1.91,2.29),sky);
   }
 }
`;
