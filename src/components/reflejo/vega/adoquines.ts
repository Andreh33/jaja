import type { Street } from './aceras'

// Station and offset measured in one frame for the six sides of the loop.
const murillo={id:26,x:3491.48,z:-883.99,dx:9.7/Math.hypot(9.7,22.74),dz:22.74/Math.hypot(9.7,22.74)}
const carrasco={id:27,x:2818.01,z:944.72,dx:-5.71/Math.hypot(5.71,35.83),dz:-35.83/Math.hypot(5.71,35.83)}
export function stoneFrame(s:Street, map:number, height:number) {
  if(map!==3 || height!==.02)return
  if(s.i===291 && s.town===0 && s.mx>3486 && s.mx<3518 && s.mz> -891 && s.mz< -861)return murillo
  const [x,z,u,v]=s.row
  if(x===281801 && z===94472 && u===281230 && v===90889)return carrasco
}

// The strips, joints, inlet and parking paint are part of the coloured
// surface. Neither relief nor depth precision can detach them from it.
// Several roads own overlapping horizontal slabs at the same height.
// Select these by their world position so all owners agree on the joint
// and paint locations, and the finish stops at the actual square boundary.
const axis=(f:typeof murillo)=>`vec2(${f.dx.toFixed(9)},${f.dz.toFixed(9)})`
export const settFinish=`
 vec2 settPoint=vRegion.xy;
 vec2 settAxis=vec2(1.,0.);
 bool sharedSlab=pattern==1. && abs(vStreetWorld.y-.075)<.0001;
 if(sharedSlab){
   vec2 site=vStreetWorld.xz;
   if(abs(site.x-3502.)<17. && abs(site.y+876.)<16.){
     settAxis=${axis(murillo)};
     vec2 local=site-vec2(${murillo.x},${murillo.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     if(pt.y<=max(.0,-.342*pt.x) && pt.x<=24.72+.174*pt.y &&
        pt.x>=-6.64-.37*pt.y && pt.y>=min(-7.43-.267*pt.x,-4.99-.635*pt.x)){
       settPoint=pt;
       pattern=26.;
     }
   }else if(abs(site.x-2815.)<8. && abs(site.y-927.)<19.){
     settAxis=${axis(carrasco)};
     vec2 local=site-vec2(${carrasco.x},${carrasco.z});
     vec2 pt=vec2(dot(local,settAxis),dot(local,vec2(-settAxis.y,settAxis.x)));
     if(pt.x>=0. && pt.x<=36.28 && abs(pt.y)>2.195 && abs(pt.y)<4.58){
       settPoint=pt;
       pattern=27.;
     }
   }
 }
 if(pattern==26.||pattern==27.){
   bool bravo=pattern==26.;
   vec2 p=settPoint, aa=sharedSlab?bathAA*1.75:bathAA;
   bool flagstone=!bravo && abs(p.y)>1.60;
   vec2 pitch=flagstone?vec2(.497,.344):bravo?vec2(.211,.108):vec2(.122,.114);
   vec2 st=p.yx, footprint=aa.yx;
   float row=floor(st.y/pitch.y);
   if(!flagstone && !bravo){
     // Successive courses of hand-set granite differ in size and offset.
     float shift=pigmentChip(vec2(row,9.17));
     pitch.x+=.029*(shift-.5);
     st.x+=.081*shift;
   }
   vec2 tile=st/pitch;
   tile.x+=.5*mod(row,2.);
   vec2 edgeUV=fract(tile)-.5;
   vec2 gap=(.5-abs(edgeUV))*pitch;
   float cut=flagstone?.0027:bravo?.004:.0053;
   vec2 focus=1.-smoothstep(.15*pitch,.75*pitch,footprint);
   vec2 joints=focus*(1.-smoothstep(vec2(cut)-footprint*.5,vec2(cut)+footprint*.5,gap));
   joints*=min(vec2(1.),vec2(2.*cut)/footprint);
   vec2 bevel=(1.-smoothstep(vec2(.001),vec2(cut+.007),gap))*focus;
   float salt=pigmentChip(floor(tile))-.5;
   float fleck=pigmentChip(floor(st*93.))-.5;
   float pixel=max(aa.x,aa.y);
   vec3 base=flagstone?vec3(.343,.337,.321):bravo?vec3(.45,.322,.213):vec3(.119,.123,.129);
   base*=1.+(flagstone?.14:bravo?.27:.49)*salt*focus.x*focus.y
     +.209*fleck*(1.-smoothstep(.003,.019,pixel))-.54*max(joints.x,joints.y);
   vec2 tilt=sign(edgeUV.yx)*bevel.yx;
   float iron=0.;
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
   }else{
     vec2 drain=abs(p-vec2(21.10,0.));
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
