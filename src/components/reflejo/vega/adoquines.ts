import type { Street } from './aceras'
import type { Lane } from './data'

export const footStone=30

// Pintor Rosales and Luis Braille remain accessible to vehicles in the
// street graph. The older interior views corroborate the flush section,
// the two entrances supply the current finish.
export const sharedSpace=([,,,,,kind,i,town]:Lane)=>town===1&&kind===0&&(i===419||i===435)

// Keep garage access on the road graph. One reference frame per alley
// keeps joints aligned across tile seams, even on overlapping footways.
const alcazaba={x:3615.94,z:-806.72,dx:-8.5/Math.hypot(8.5,29.55),dz:-29.55/Math.hypot(8.5,29.55)}
const unamuno={x:2887.16,z:780.44,dx:-6.78/Math.hypot(6.78,30.37),dz:-30.37/Math.hypot(6.78,30.37)}
const isidoro={x:3301.47,z:-796.28,dx:19.04/Math.hypot(19.04,18.6),dz:-18.6/Math.hypot(19.04,18.6)}
export function garageSurface(row:Lane) {
  const [x,z,u,,w,k,i,town]=row
  if(k!==0)return
  // M37. The wider approach from Macías de Porras remains asphalt.
  if(town===0 && i===184 && w===235 && x>=361233 && x<=362042)return alcazaba
  // M50. Only the narrow part of the IGN San Isidoro axis.
  if(x===330147 && z===-79628 && u===332051)return isidoro
  // P55. Three segments between Gabriel y Galán and the first junction.
  if(town===1 && i===389 && (x===289694 || x===288716 || x===288038))return unamuno
}

// OSM 1078299717 (© OpenStreetMap contributors, ODbL). Average the
// opposite ends of this nearly rectangular lawn. One continuous frame
// aligns the red and cream courses between Diego Caballero and Juan Pablo II.
const length=Math.hypot(27.04,100.46)
export const cabezas={x:3690.815,z:-335.015,dx:27.04/length,dz:100.46/length,length,r:5.942,ext:0}
export const parkWalk=([x,,u,,,kind]:Lane)=>kind===2 && (
  (x===369540 && u===370477)||(x===370477 && u===371520)||(x===371520 && u===372805)||
  (x===371175 && u===370133)||(x===370133 && u===369092)||(x===369092 && u===368050)
)
export function lawnAt(x:number,z:number){
  if(x<3685||x>3724||z< -337||z> -233)return false
  const u=x-cabezas.x,v=z-cabezas.z
  const t=u*cabezas.dx+v*cabezas.dz
  return t>=0 && t<=length && Math.abs(v*cabezas.dx-u*cabezas.dz)<=cabezas.r
}

// Station and offset measured in one frame for the six sides of the loop.
const murillo={id:26,x:3491.48,z:-883.99,dx:9.7/Math.hypot(9.7,22.74),dz:22.74/Math.hypot(9.7,22.74)}
const carrasco={id:27,x:2818.01,z:944.72,dx:-5.71/Math.hypot(5.71,35.83),dz:-35.83/Math.hypot(5.71,35.83)}
const brailleAxis={id:27,x:2812.30,z:908.89,dx:16.43/Math.hypot(16.43,2.43),dz:-2.43/Math.hypot(16.43,2.43)}
const rosalesAxis={id:footStone,x:2648.72,z:1016.66,dx:-.42/Math.hypot(.42,12.65),dz:-12.65/Math.hypot(.42,12.65)}
export function stoneFrame(s:Street, map:number, height:number) {
  if(map===footStone){
    // Luna has flush concrete and narrow edge channels without a raised kerb.
    if(s.town===1 && s.x>=2263 && s.x<2364 && s.z>960 && s.z<965)
      return {id:footStone+.25,x:s.x,z:s.z,dx:s.dx,dz:s.dz}
  }
  if(map!==3 || height!==.02)return
  if(s.i===291 && s.town===0 && s.mx>3486 && s.mx<3518 && s.mz> -891 && s.mz< -861)return murillo
  const [x,z,u,v]=s.row
  if(x===281801 && z===94472 && u===281230 && v===90889)return carrasco
  if(x===350118 && z===-86125 && u===349313 && v===-85738)
    return {id:footStone-.25,x:s.x,z:s.z,dx:s.dx,dz:s.dz}
}

// The strips, joints, inlet and parking paint are part of the coloured
// surface. Neither relief nor depth precision can detach them from it.
// Several roads own overlapping horizontal slabs at the same height.
// Select these by their world position so all owners agree on the joint
// and paint locations, and the finish stops at the actual square boundary.
const axis=(f:Pick<Street,'dx'|'dz'>)=>`vec2(${f.dx.toFixed(9)},${f.dz.toFixed(9)})`
export const settFinish=`
 vec2 settPoint=vRegion.xy;
 vec2 settAxis=vec2(1.,0.);
 bool sharedSlab=pattern==1. && abs(vStreetWorld.y-.075)<.0001;
 bool braille=false,rosales=false,paseo=false;
 bool alley=false,interlocked=false,ochre=false;
 if(sharedSlab){
   vec2 site=vStreetWorld.xz;
   if(abs(site.x-3704.)<29. && abs(site.y+285.)<56.){
     settAxis=${axis(cabezas)};
     vec2 local=site-vec2(${cabezas.x},${cabezas.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     if(pt.x>=0. && pt.x<=${length.toFixed(5)} && pt.y>=-10.44 && pt.y<=12.95){
       settPoint=pt;
       pattern=${footStone}.;
       paseo=true;
     }
   }else if(abs(site.x-2848.)<37. && abs(site.y-896.)<16.){
     settAxis=${axis(brailleAxis)};
     vec2 local=site-vec2(${brailleAxis.x},${brailleAxis.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     // Keep the courses continuous through the three changes of heading.
     pt.y+=2.292*clamp((pt.x-16.609)/23.528,0.,1.)
       +4.546*clamp((pt.x-40.137)/15.057,0.,1.)
       +7.817*clamp((pt.x-55.194)/19.393,0.,1.);
     if(pt.x>=3.9 && pt.x<=74.59 && abs(pt.y)<=2.65){
       settPoint=pt;
       pattern=27.;
       braille=true;
     }
   }else if(abs(site.x-2648.)<5. && abs(site.y-987.)<30.){
     settAxis=${axis(rosalesAxis)};
     vec2 local=site-vec2(${rosalesAxis.x},${rosalesAxis.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     pt.y+=1.067*clamp((pt.x-12.657)/7.339,0.,1.)-1.051*clamp((pt.x-19.996)/38.297,0.,1.);
     if(pt.x>=2.46 && pt.x<=58.30 && abs(pt.y)<=2.93){
       settPoint=pt;
       pattern=${footStone}.;
       rosales=true;
     }
   }else if(abs(site.x-3614.)<12. && abs(site.y+809.)<30.){
     settAxis=${axis(alcazaba)};
     vec2 local=site-vec2(${alcazaba.x},${alcazaba.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     // Surveyed bends in Alcazaba's pale central drain.
     pt.y+=2.391*clamp((-pt.x-6.582)/18.875,0.,1.)+.270*clamp(-pt.x/6.582,0.,1.)
       +.210*clamp(pt.x/12.329,0.,1.)-.210*clamp((pt.x-12.329)/18.419,0.,1.);
     if(pt.x>=-24.76 && pt.x<29.02 && abs(pt.y)<2.54){
       settPoint=pt;
       pattern=${footStone}.;
       alley=true;
     }
   }else if(abs(site.x-2888.)<14. && abs(site.y-771.)<33.){
     settAxis=${axis(unamuno)};
     vec2 local=site-vec2(${unamuno.x},${unamuno.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     float bend=4.712*clamp(-pt.x/23.778,0.,1.)+.604*clamp((pt.x-31.12)/11.195,0.,1.);
     if(pt.x>=-20.60 && pt.x<=40.20 && abs(pt.y-bend)<3.74){
       settPoint=pt;
       pattern=${footStone}.;
       interlocked=true;
     }
   }else if(abs(site.x-3311.)<13. && abs(site.y+805.)<13.){
     settAxis=${axis(isidoro)};
     vec2 local=site-vec2(${isidoro.x},${isidoro.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     if(pt.x>=0. && pt.x<25.1 && abs(pt.y)<2.36){
       settPoint=pt;
       pattern=${footStone}.;
       ochre=true;
     }
   }else if(abs(site.x-3502.)<17. && abs(site.y+876.)<16.){
     settAxis=${axis(murillo)};
     vec2 local=site-vec2(${murillo.x},${murillo.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     if(pt.y<=max(.0,-.342*pt.x) && pt.x<=24.72+.174*pt.y &&
        pt.x>=-6.64-.37*pt.y && pt.y>=min(-7.43-.267*pt.x,-4.99-.635*pt.x)){
       settPoint=pt;
       pattern=26.;
     }
   }
   if(pattern==1. && abs(site.x-2815.)<8. && abs(site.y-927.)<19.){
     settAxis=${axis(carrasco)};
     vec2 local=site-vec2(${carrasco.x},${carrasco.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     if(pt.x>=0. && pt.x<=36.28 && abs(pt.y)>2.195 && abs(pt.y)<4.58){
       settPoint=pt;
       pattern=27.;
     }
   }
 }
 if(pattern==26.||pattern==27.||pattern==${footStone}.){
   bool ibanez=pattern==${footStone}.&&!sharedSlab&&vRegion.z<${footStone-.125};
   bool foot=pattern==${footStone}.&&!ibanez;
   bool concrete=rosales||alley||(pattern==${footStone}.&&vRegion.z>${footStone+.125});
   bool bravo=pattern==26.;
   vec2 p=settPoint, aa=sharedSlab?bathAA*1.75:bathAA;
   bool flagstone=foot||braille||(!bravo && !ibanez && abs(p.y)>1.60);
   vec2 pitch=ochre?vec2(.291,.144):braille?vec2(.308,.154):paseo?vec2(.202,.102):flagstone?vec2(.497,.344):
     (bravo||ibanez)?vec2(.211,.108):vec2(.122,.114);
   vec2 st=p.yx, footprint=aa.yx;
   float row=floor(st.y/pitch.y);
   if(!flagstone && !bravo && !ibanez){
     // Successive courses of hand-set granite differ in size and offset.
     float shift=pigmentChip(vec2(row,9.17));
     pitch.x+=.029*(shift-.5);
     st.x+=.081*shift;
   }
   vec2 tile=st/pitch;
   tile.x+=.5*mod(row,2.);
   if(interlocked){
     // P55. Pair adjacent squares in alternating directions so the
     // joint stops at the long edge of each perpendicular block.
     vec2 grid=st/.153, cell=floor(grid);
     float n=mod(cell.x+cell.y,4.);
     vec2 brick=n<2.?vec2(2.,1.):vec2(1.,2.);
     vec2 corner=cell-(n<2.?vec2(n,0.):vec2(0.,n-2.));
     tile=corner+(grid-corner)/brick;
     pitch=brick*.153;
   }
   vec2 edgeUV=fract(tile)-.5;
   vec2 gap=(.5-abs(edgeUV))*pitch;
   float cut=paseo?.0036:flagstone?.0027:bravo?.004:.0053;
   vec2 focus=1.-smoothstep(.15*pitch,.75*pitch,footprint);
   vec2 joints=focus*(1.-smoothstep(vec2(cut)-footprint*.5,vec2(cut)+footprint*.5,gap));
   joints*=min(vec2(1.),vec2(2.*cut)/footprint);
   vec2 bevel=(1.-smoothstep(vec2(.001),vec2(cut+.007),gap))*focus;
   float salt=pigmentChip(floor(tile))-.5;
   float fleck=pigmentChip(floor(st*93.))-.5;
   float pixel=max(aa.x,aa.y);
   vec3 base=foot?vec3(.426,.398,.344):flagstone?vec3(.343,.337,.321):bravo?vec3(.45,.322,.213):vec3(.119,.123,.129);
   if(paseo){
     // Stepped chevrons follow whole staggered pavers, never half a brick.
     float zig=abs(mod(row+4.,16.)-8.);
     float red=1.-step(2.,mod(floor(tile.x)-ceil(.5*zig),6.));
     base=mix(vec3(.48,.475,.35),vec3(.448,.207,.149),mix(red,.333,smoothstep(.055,.31,pixel)));
   }else if(ochre){
     base=vec3(.39,.295,.221);
     float channel=abs(abs(p.y)-1.085);
     base*=1.-.44*(1.-smoothstep(.028,.036+pixel,channel))*min(1.,.064/pixel);
   }else if(concrete){
     float drain=abs(abs(p.y)-1.085);
     joints=vec2(1.-smoothstep(.0,.009+pixel,drain),0.)*min(1.,.009/pixel);
     bevel=vec2(0.);
     salt=.31*cos(st.x*1.26+sin(.62*st.y))*sin(st.y*.91+st.x*.83);
     base=vec3(.425,.353,.27)*(1.+.129*smoothstep(1.05,1.10,abs(p.y)));
     base*=1.+.123*(pigmentChip(floor(st*31.))-.5)*(1.-smoothstep(.01,.05,pixel));
     if(alley){
       float rim=min(abs(p.y),abs(abs(p.y)-1.21));
       float joint=abs(fract(p.x/.48+.5)-.5)*.48;
       vec3 graniteBand=vec3(.516,.482,.423)*(1.-.26*(1.-smoothstep(.002,.006+pixel,joint))*min(1.,.008/pixel));
       base=mix(base*.78,graniteBand,1.-smoothstep(.092-pixel,.092+pixel,rim));
     }
   }else if(ibanez){
     base=vec3(.174,.157,.142);
     salt*=.52;
   }
   base*=1.+(flagstone?.14:bravo?.27:.49)*salt*focus.x*focus.y
     +.209*fleck*(1.-smoothstep(.003,.019,pixel))-.54*max(joints.x,joints.y);
   vec2 tilt=sign(edgeUV.yx)*bevel.yx;
   float iron=0.;
   if(rosales){
     // Five short stripes across Pintor Rosales stop at Nueva's kerb.
     float white=abs(fract(p.y/.861+.5)-.5)*.861-.205;
     float t=p.x+.109*p.y;
     float gap=max(max(white,abs(p.y)-1.994),abs(t-3.586)-.714);
     base=mix(base,trafficPaint(vec3(.87,.86,.801),p),1.-smoothstep(-.5*pixel,.5*pixel,gap));
     vec2 tactile=abs(vec2(t,p.y)-vec2(3.50,2.514))-vec2(.58,.385);
     float stud=1.-smoothstep(.016,.03,length(fract(p/.07)-.5)*.07);
     vec3 rose=vec3(.436,.219,.171)*(1.+.19*stud*(1.-smoothstep(.013,.05,pixel)));
     base=mix(base,rose,1.-smoothstep(-pixel,pixel,max(tactile.x,tactile.y)));
   }else if(ibanez){
     float edge=abs(abs(p.y)-1.038);
     float ink=1.-smoothstep(.043-.5*pixel,.043+.5*pixel,edge);
     base=mix(base,trafficPaint(vec3(.79,.451,.067),p),ink*min(1.,.086/pixel));
   }
   if(bravo){
     // Seven perpendicular bays along the SW side of the loop. The
     // short returns face the open aisle. The shop pavement stays clear.
     vec2 d=abs(p-vec2(11.99,-3.85));
     float bar=abs(fract((p.x-3.38)/2.46+.5)-.5)*2.46;
     float stroke=max(bar-.046,d.y-2.27);
     float cap=max(bar-.268,abs(p.y+6.07)-.046);
     float paintGap=max(d.x-8.878,min(stroke,cap));
     float white=(1.-smoothstep(-.5*pixel,.5*pixel,paintGap))*min(1.,.092/pixel);
     vec3 line=trafficPaint(vec3(.86,.834,.78),p);
     base=mix(base,line,.91*white*(1.-.33*max(joints.x,joints.y)));
   }else if(!foot||rosales){
     vec2 inlet=ibanez?vec2(2.49,.02):braille?vec2(6.31,.24):rosales?vec2(3.66,-.968):vec2(21.10,0.);
     vec2 drain=abs(p-inlet);
     float d=max(drain.x,drain.y);
     iron=1.-smoothstep(.204-pixel*.5,.204+pixel*.5,d);
     float rib=abs(fract(p.y*25.+.5)-.5)*.04;
     float slot=1.-smoothstep(.011-aa.y*.5,.011+aa.y*.5,rib);
     float inside=1.-smoothstep(.166-pixel*.5,.166+pixel*.5,d);
     float slit=mix(.53,slot,1.-smoothstep(.006,.036,pixel));
     base=mix(base,vec3(.082,.08,.072)*(1.-.83*inside*slit),iron);
   }
   diffuseColor.rgb=base*(1.-storm*.235);
   roughnessFactor=.832-.28*storm-.32*iron;
   tilt=mat2(settAxis,vec2(-settAxis.y,settAxis.x))*tilt;
   normal=vegaBump(px,py,stu,stv,normal,tilt*(flagstone?.123:.23)*proximity*(1.-iron));
   // The shared rain pass treats both finishes as stone, without tyres.
   pattern=1.;
 }
`
