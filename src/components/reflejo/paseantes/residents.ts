import {phone} from './model-limbs';
import {Pattern} from './model-pattern';
import {joint,type Detail} from './rig';
import {ivanOutfit,luisOutfit} from './ivan-outfit';
import {cristianOutfit} from './cristian-outfit';
import {andresOutfit} from './andres-outfit';
import {neighbours,plazaHead,type Resident} from './portrait-plaza';

const outfits={ivan:ivanOutfit,andres:andresOutfit,cristian:cristianOutfit,luis:luisOutfit};
export const wardrobeAtlas='/district/reflejo/tertulia-v1.webp';

export function residentModel(who:Resident,detail:Detail,streetPortrait=false){
 const m=new Pattern(detail,streetPortrait);
 outfits[who](m);
 if(!m.far&&(who==='andres'||who==='luis')){m.joint=joint.rightHand;phone(m)}
 plazaHead(m,who);
 const geometry=m.bake();
 const {joint:bone,finish,uv,position:p}=geometry.attributes;
 const slot=neighbours.indexOf(who);
 // Mark whole surfaces, never single triangles. Keep rest coordinates
 // through skeletal blending so that the printed fabric moves with the arm.
 for(let i=0;i<bone.count;i++){
  const j=bone.getX(i),f=finish.getX(i);
  if(f===7)finish.setX(i,7+slot);
  else if(f===0&&j===joint.chest&&who!=='andres')finish.setX(i,11+slot);
  else if(f===1&&who==='ivan'&&(j===joint.rightArm||j===joint.rightForearm)){
   finish.setX(i,15);
   uv.setY(i,p.getY(i)+(j===joint.rightArm?.296:0));
  }
  else if(f===1&&who==='andres'&&j===joint.head)finish.setX(i,16);
  else if(f===1&&who==='andres'&&j===joint.rightHand)finish.setX(i,17);
 }
 return geometry;
}

export const printShader=`
 varying vec4 vTailor;
 varying vec4 vLook;
 uniform sampler2D localFabric;
 uniform float readyFabric;
 vec3 printed(vec4 rect,vec2 coord){
   vec2 atlas=(rect.xy+clamp(coord,.001,.999)*rect.zw)/vec2(2048.,1024.);
   vec3 tint=texture2D(localFabric,vec2(atlas.x,1.-atlas.y)).rgb;
   vec2 fade=smoothstep(vec2(0.),vec2(.048),min(coord,1.-coord));
   return tint*fade.x*fade.y;
 }
`;
export const applyPrint=`
 if(finishType>6.5){
   float mark=floor(finishType+.5);
   vec3 p=vTailor.xyz;
   vec3 linen=diffuseColor.rgb;
   if(mark<10.5){
     finishType=1.;
     // Decal space follows the joint, including jaw and eyelid movement.
     vec2 q=vec2(-p.x/1.114,(p.y-.15)/1.107+.15);
     // Iris centres measured in each portrait sheet. Keep the corners
     // anchored when looking aside and carry the highlights with the iris.
     float eyeX=mark==7.?mix(.034,.0325,step(0.,q.x)):mark==9.?.032:.033;
     float eyeY=mark==8.?.121:mark==9.?.1206:.120;
     vec2 eye=q-vec2(sign(q.x)*eyeX,eyeY);
     float arch=1.-pow(clamp(abs(eye.x)/.0175,0.,1.),2.);
     float lid=length(eye/vec2(.018,mark==7.?.0068:.0078));
     vec2 track=vLook.xy*vec2(.0043,.00195);
     vec2 source=q-track*(1.-smoothstep(.42,1.08,lid));
     float brow=1.-smoothstep(.004,.019,abs(q.y-.139));
     source.y-=.0038*vLook.z*brow*(1.-smoothstep(.012,.031,abs(eye.x)));
     vec2 uvFace=vec2(.5+source.x/.162,(.19-source.y)/.18);
     vec4 faceCell=vec4((mark-7.)*512.,0.,512.,576.);
     vec3 tone=printed(faceCell,uvFace);
     float blink=vTailor.w;
     float line=.0006*eye.x*sign(q.x)/.0175-.0018*arch;
     float edge=line+arch*(.0063-.0063*blink);
     float lashes=1.-smoothstep(.0001,.0011,abs(eye.y-edge));
     float aperture=smoothstep(edge-.0007,edge+.0004,eye.y);
     float fold=1.-smoothstep(.0001,.001,abs(eye.y-edge-.0021));
     float cover=(1.-smoothstep(.63,1.22,lid))*smoothstep(.0,.32,blink);
     vec3 eyelid=mix(vec3(.30,.119,.074),vec3(.55,.29,.17),smoothstep(.113,.125,q.y));
     tone=mix(tone,eyelid*(1.-.2*fold),cover*max(aperture,blink*blink));
     tone*=1.-lashes*arch*(.24+.56*blink);
     // The portrait sheets have a narrow dark border by the jaw. Fade the
     // decal before it wraps onto the side rather than printing that seam.
     float cheekWidth=mix(.047,.065,smoothstep(.04,.098,q.y));
     float faceEdge=1.-smoothstep(cheekWidth-.020,cheekWidth,abs(q.x));
     float cheekMask=smoothstep(.012,.036,q.y)*(1.-smoothstep(.15,.179,q.y));
     float merge=smoothstep(.023,.058,-p.z)*mix(.035,1.,faceEdge)*cheekMask;
     // Keep the shadows under the chin and hairline independent from direct sun.
     float jaw=smoothstep(.009,.049,q.y);
     float hairShade=1.-.26*smoothstep(.127,.165,q.y);
     tone=mix(tone,vec3(dot(tone,vec3(.27,.58,.15))),.079);
     float sunglow=smoothstep(.38,.74,tone.r)*smoothstep(.13,.41,tone.g);
     tone*=vec3(1.,.992,1.016)*(1.-sunglow*vec3(.16,.095,.037));
     float beard=(1.-smoothstep(.034,.082,q.y)) * smoothstep(.032,.049,abs(q.x));
     linen*=1.-beard*.43;
     float eyes=(1.-smoothstep(.53,1.02,lid))*(1.-blink)*(1.-aperture);
     vec2 iris=eye-track;
     float pupil=1.-smoothstep(.0022,.0033,length(iris));
     float rim=1.-smoothstep(.00012,.00093,abs(length(iris)-.006));
     float shine=1.-smoothstep(.00023,.0012,length(iris-vec2(.0018,.00153)));
     tone*=1.-eyes*(.52*pupil+.26*rim);
     tone+=eyes*(vec3(.026,.024,.021)*(1.-pupil)+vec3(.64,.62,.56)*shine);
     // Keep the underlying photograph intact. The lips stay on the jaw
     // while the widening gap reveals a shaded mouth and upper teeth.
     if(mark!=9.&&vLook.w>.01){
       float span=abs(q.x)/.022;
       float centre=mark==7.?.054:mark==8.?.053:.0546;
       float lip=q.y-centre-.0027*span*span;
       float open=vLook.w*max(0.,1.-span*span);
       float gap=(1.-smoothstep(.00013,.0014,abs(lip+.00012)-.00198*open))*smoothstep(.01,.26,open);
       float tooth=smoothstep(.30,.86,open)*smoothstep(.0000,.0010,lip);
       tone=mix(tone,mix(vec3(.034,.009,.009),vec3(.57,.466,.37),tooth),gap);
     }
     linen*=.65+.35*jaw;
     linen=mix(linen,tone,merge)*hairShade;
   }else if(mark<14.5){
     finishType=0.;
     if(mark<11.5){
       if(p.z<-.05)linen+=printed(vec4(368.,576.,144.,128.),vec2(.5-(p.x+.081)/.112,(.266-p.y)/.07));
       if(p.z>.04)linen+=printed(vec4(0.,576.,368.,448.),vec2(.5+p.x/.313,(.325-p.y)/.397));
     }else if(mark<13.5&&p.z<-.04){
       linen+=printed(vec4(896.,576.,480.,88.),vec2(.5-p.x/.349,(.247-p.y)/.063));
     }else if(mark>13.5&&p.z<-.04){
       linen*=1.-.994*printed(vec4(512.,576.,384.,448.),vec2(.5-p.x/.297,(.293-p.y)/.365)).r;
     }
   }else{
     finishType=1.;
     float ink=0.;
     if(mark<15.5){
       ink=printed(vec4(368.,704.,140.,320.),vec2(.5+(.7*p.z-.65*p.x-.007)/.09,(-.005-vSurface.y)/.204)).r;
       ink*=smoothstep(.006,.026,p.x-p.z);
     }else if(mark<16.5){
       ink=printed(vec4(900.,672.,160.,192.),vec2(.5+(p.z+.004)/.064,(.025-p.y)/.068)).r*step(.028,p.x);
     }else{
       ink=printed(vec4(1068.,672.,160.,160.),vec2(.5+p.z/.064,(-.004-p.y)/.051)).r*step(.002,p.x);
     }
     linen*=1.-.9*sqrt(ink);
   }
   diffuseColor.rgb=mix(diffuseColor.rgb,linen,readyFabric);
 }
`;
