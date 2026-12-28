import { opening, thresholdOffset } from './access';
import type { Shell } from './data';
import type { Batch } from './geometry';

// Keep the street material, index ranges, and the same three attributes.
// The low three bits select limewash / brick / metal and a real doorway.
// A nonzero storey count marks a surveyed street face. Party walls, inner
// courts and short boundary walls are always blind, even at long range.
const shellStart = 32;

// A surveyed finish only decorates a blind edge. Binary fractional
// steps are exact in the existing float attribute and still round to 32.
// Neither these shutters nor the high vents introduce a playable opening.
export function boundaryCode(id: number, face: number) {
  if (id===9027 && face===0) return 1;   // Carreras · cobalt wash
  if (id===12687 && face===1) return 2;  // Elvira Quintana · pale block
  if (id===12686 && face===1) return 3;  // corrugated end gate
  if (id===15464 && face===0) return 4;  // Pintor Murillo · green steel
  if (id===15442 && face===2) return 5;  // ochre band and high vents
  if ((id===12687 || id===12686) && face===0) return 6; // block around the corner
  // Diego Caballero · one high grille facing the street. Continue only the
  // observed base and cornice along the pedestrian side of the corner.
  if (id===9586 && face===3) return 7;
  if ((id===9586 && face===2) || (id===9588 && face===0) || (id===9585 && face===3)) return 6.5;
  return 0;
}

export function elevation(
  b: Batch, row: Shell, i: number, j: number, col: number, brick: boolean,
  x: number, z: number, u: number, v: number, base: number, top: number,
) {
  const [height, kind, , levels, id, , xy, , fronts] = row;
  const h = height * .01;
  const metal = kind === 1;
  const originX = xy[i*2] * .01, originZ = xy[i*2+1] * .01;
  const cut = opening(row,i);
  // Use the entire edge, even if this call emits a small surviving fragment.
  const width = Math.hypot(xy[j*2]*.01 - originX, xy[j*2+1]*.01 - originZ);
  // Keep the windows clear of shop entrances and off-centre real doors.
  const street = width >= (metal?4.6:2.3) && h >= (metal?4:2.45) && (!cut || (!thresholdOffset(id) && cut[1]-cut[0]<2))
    && fronts.some(([face, place]) => face===i && place===-1);
  const floors = street ? metal ? 1 : Math.max(1,Math.min(7,Math.round(levels),Math.floor(h/2.39))) : 0;
  const code = shellStart + floors*8 + (cut ? 4 : 0) + (metal ? 2 : brick ? 1 : 0);
  const detail = code===shellStart ? boundaryCode(id,i) : 0;
  // Use one UV origin for both jambs and the lintel. Odd bay counts leave
  // a complete central bay on a street entrance, even on an oblique lot.
  const along = x===originX && z===originZ ? 0 : Math.hypot(x-originX,z-originZ);
  let offset = -width*.5;
  let scale = brick ? 1.12 : 2.2;
  if (street || (metal && width>=3.2)) {
    const target = metal ? 5.8 : 3.28;
    let bays = cut ? 1 + 2*Math.floor(width/(target*2)) : Math.max(1,Math.round(width/target));
    if(cut && !metal && width>=4.85) bays = Math.max(3,bays);
    // Keep the panel grid on the exact centres of ironwork.returns().
    if(metal && !street && !cut && fronts.length && width>=5.2)
      bays = Math.min(7,Math.max(2,bays));
    if(!(bays%2)) offset += width/(2*bays);
    scale = width/(bays*(metal ? 2.625 : brick ? 3 : 1.5));
  }
  b.wall(x,z,u,v,base,top,col,code+detail/16,.51+.57*base/h,.51+.57*top/h,along+offset,base-h,scale);
}

export const unpackElevation = `
   float elevationCode=pattern-${shellStart}.;
   if(elevationCode>=0.){
     float coat=mod(elevationCode,4.);
     pattern=coat==2.?5.:coat==1.?2.:0.;
   }
`;

// Coordinates belong to the unbroken party wall. A repair or a narrow
// remnant must never acquire a second gate, sill or strip of paint.
export const boundaryCoat = `
  vec2 aa=bathAA*vec2(1.1,1.);
  if(endKind==1.){
    float line=.614+.024*(mineralPatch(face*17.)-.5)*(1.-smoothstep(.007,.03,aa.x));
    float skirt=1.-smoothstep(line-aa.y,line+aa.y,face.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.076,.199,.498),skirt);
  }else if(endKind==2.||endKind==3.||endKind==6.){
    float coping=1.-smoothstep(.073-aa.y,.085+aa.y,abs(face.y-2.705));
    float shadow=1.-smoothstep(.025-aa.y,.08+aa.y,abs(face.y-2.593));
    diffuseColor.rgb*=1.+.281*coping-.332*shadow;
    if(endKind==2.){
      float brick=1.-smoothstep(.118-aa.y,.14+aa.y,abs(face.y-2.916));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.606,.316,.231),brick);
    }
  }else if(endKind==5.){
    float foot=1.-smoothstep(.724-aa.y,.744+aa.y,face.y);
    float belt=1.-smoothstep(.162-aa.y,.182+aa.y,abs(face.y-3.32));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.948,.795,.657),1.-smoothstep(3.13-aa.y,3.14+aa.y,face.y));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.789,.514,.273),belt);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.636,.572,.594),foot);
    // Narrow vents with dark reveals and ironwork high above the pavement.
    vec2 inset=vec2(.553,.146)-abs(vec2(mod(face.x+2.96,5.92)-2.96,face.y-2.615));
    float d=min(inset.x,inset.y), blur=max(aa.x,aa.y);
    float lip=smoothstep(-.046-blur,-.036+blur,d);
    float vent=smoothstep(-blur,blur,d);
    float bars=(1.-smoothstep(.021-aa.x,.026+aa.x,abs(mod(face.x,.16)-.08)))
               *(1.-smoothstep(.014,.064,aa.x));
    diffuseColor.rgb*=1.-.206*lip+(.716*bars-.662)*vent;
  }
  if(endKind>=6.5){
    float base=1.-smoothstep(.684-aa.y,.701+aa.y,face.y);
    float band=1.-smoothstep(.104-aa.y,.127+aa.y,abs(face.y-3.314));
    float rim=1.-smoothstep(.009-aa.y,.016+aa.y,abs(abs(face.y-3.32)-.048));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.525,.497,.506),base);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.764,.694,.606),band)*(1.-.286*rim);
    if(endKind==7.){
      vec2 inset=vec2(1.235,.243)-abs(vec2(face.x,face.y-2.565));
      float d=min(inset.x,inset.y), blur=max(aa.x,aa.y);
      float edge=smoothstep(-.052-blur,-.042+blur,d);
      float pane=smoothstep(-blur,blur,d);
      float frame=min(abs(face.x),d);
      float bar=(1.-smoothstep(.004-aa.x,.011+aa.x,abs(mod(face.x,.109)-.0545)))
                *(1.-smoothstep(.014,.047,aa.x));
      vec3 glass=mix(vec3(.211,.241,.248),vec3(.473,.497,.489),smoothstep(.02,.224,inset.y));
      glass=mix(glass,vec3(.719,.714,.669),1.-smoothstep(.042-blur,.059+blur,frame));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.146*edge),glass*(1.-.941*bar),pane);
      roughnessFactor=mix(roughnessFactor,.267+.174*bar,pane);
      float depth=5.1*bar*pane-5.3*edge;
      normal=reliefNormal(px,py,normal,vec2(dFdx(depth),dFdy(depth)));
    }
  }
  if(endKind==3.||endKind==4.){
    bool green=endKind==4.;
    vec2 inset=(green?vec2(.857,2.52):vec2(1.394,2.37))-vec2(abs(face.x),face.y);
    vec2 mask=smoothstep(-aa,aa,inset);
    float body=mask.x*mask.y;
    float d=min(inset.x,inset.y), blur=max(aa.x,aa.y);
    float rim=1.-smoothstep(.018-blur,.026+blur,abs(d));
    float seam=green?abs(face.x):abs(inset.x-.061);
    float fold=1.-smoothstep(.007-aa.x,.012+aa.x,seam);
    float fitting=0.;
    if(green){
      vec2 door=abs(vec2(face.x+.324,face.y-1.024))-vec2(.302,.962);
      float edge=abs(max(door.x,door.y));
      fold=max(fold,1.-smoothstep(.004-blur,.009+blur,edge));
      vec2 lever=vec2(.012,.065)-abs(face-vec2(-.112,1.154));
      fitting=smoothstep(-blur,blur,min(lever.x,lever.y))*(1.-smoothstep(.009,.041,blur));
    }
    float rib=green?0.:cos(face.x*87.27)*(1.-smoothstep(.005,.019,aa.x));
    float patina=mineralPatch(face*vec2(13.,2.757));
    float oxide=(1.-smoothstep(.025,.384,face.y))*patina;
    vec3 plate=mix(green?vec3(.226,.254,.158):vec3(.219,.246,.271),vec3(.203,.09,.04),oxide);
    plate*=.77+.14*rib-.606*fold+.14*mineralPatch(face*1.72)+.234*patina;
    if(green){
      float scuff=smoothstep(.647,.83,patina+.147*mineralPatch(face*vec2(91.,11.)));
      float weld=1.-smoothstep(.003-aa.y,.007+aa.y,min(abs(face.y-1.),abs(face.y-2.)));
      plate*=1.-.273*scuff-.173*weld;
    }
    plate=mix(plate,vec3(.473,.437,.394),fitting);
    diffuseColor.rgb=mix(diffuseColor.rgb,plate,body)*(1.-.538*rim);
    roughnessFactor=mix(roughnessFactor,.454+.23*oxide-.074*storm,body);
    metalnessFactor=mix(metalnessFactor,.328,body);
    float depth=(rib*2.7-6.1*fold+7.*fitting)*body-6.4*rim;
    normal=reliefNormal(px,py,mix(normal,wallPlane,body),vec2(dFdx(depth),dFdy(depth)));
  }
`;

// The low-detail fronts live on the existing solid. The detailed geometry
// sits outside it when streamed in. The outward normal of a parcel edge
// points away from the front of the solid's triangles (see data.edge).
export const exteriorFinish = `
   if(elevationCode>=0. && !gl_FrontFacing){
     float courses=floor(elevationCode*.125);
     bool shed=pattern==5.;
     vec2 wallUV=vRegion.xy;
     vec2 span=vec2(wallUV.x*(pattern==2.?1.12:2.2),vStreetWorld.y);
     float eave=-2.*wallUV.y;
     float height=max(.1,eave+span.y);
     vec2 foot=bathAA*vec2(pattern==2.?1.12:2.2,2.);
     float aa=min(.38,foot.y)*.5;
     // Broad washed patches and vertical water streaks survive even if
     // the albedo atlas has not arrived yet. Fade fine grain by footprint.
     vec2 p=span*vec2(.79,.43)+height*1.73;
     vec2 tile=floor(p), t=fract(p);
     t=t*t*(3.-2.*t);
     float wear=mix(mix(pigmentChip(tile),pigmentChip(tile+vec2(1.,0.)),t.x),
                    mix(pigmentChip(tile+vec2(0.,1.)),pigmentChip(tile+1.),t.x),t.y);
     float stain=(1.-smoothstep(.15,1.78,eave))*(1.-wear);
     float joint=1.-smoothstep(.45-aa,.56+aa,span.y+.065*wear);
     float shadow=1.-smoothstep(.052-aa,.37+aa,eave);
     float cap=1.-smoothstep(.065-aa,.079+aa,eave);
     float wash=(wear-.5)*(1.-smoothstep(.36,1.62,max(foot.x,foot.y)));
     diffuseColor.rgb*=vec3(1.+wash*.245-.32*shadow-.18*stain+.126*cap);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.701,.722),joint);
     if(max(foot.x,foot.y)<.033){
       float grain=pigmentChip(floor(span*34.))-.5;
       diffuseColor.rgb*=1.+grain*.157*(1.-smoothstep(.005,.033,max(foot.x,foot.y)));
     }
     if(shed){
       // Precast concrete skirt, shadow joint, standing ribs, painted
       // columns and a folded eave trim on the same industrial bay grid.
       float bay=wallUV.x/2.625+.5;
       float pillar=(.5-abs(fract(bay)-.5))*5.775;
       float ax=min(.39,foot.x)*.5;
       float post=1.-smoothstep(.063-ax,.103+ax,pillar);
       float seam=1.-smoothstep(.107-ax,.19+ax,pillar);
       float at=min(1.81,height*.342);
       float skirt=1.-smoothstep(at-aa,at+.023+aa,span.y);
       float flashing=1.-smoothstep(.039-aa,.064+aa,abs(at-span.y));
       float jointY=1.-smoothstep(.009-aa,.027+aa,abs(span.y-at*.5));
       float rib=abs(fract(wallUV.x*(36./2.625))-.5);
       float roll=(1.-smoothstep(.009,.117,foot.x))*(1.-skirt);
       float lip=(1.-smoothstep(.107,.236,rib))*roll;
       float shadowRib=smoothstep(.21,.392,rib)*roll;
       float panel=pigmentChip(vec2(floor(bay),floor(span.y/max(.25,at*.5))));
       vec3 face=diffuseColor.rgb;
       face*=1.+.204*lip-.386*shadowRib-.35*seam;
       vec3 concrete=mix(vec3(.248,.229,.202),vec3(.415,.403,.37),panel);
       concrete*=.9+wash*.27-.35*jointY-.36*joint-.23*seam;
       face=mix(face,concrete,skirt*.95);
       face=mix(face,vec3(.131,.127,.108),flashing*.82);
       face=mix(face,vec3(.455,.451,.402)*(.74+.27*wear),post*.89);
       vec3 trim=mix(vec3(.112,.165,.172),vec3(.313,.153,.106),step(.74,fract(height*1.273)));
       float fascia=1.-smoothstep(.233-aa,.265+aa,eave);
       diffuseColor.rgb=mix(face,trim*(.82+.45*cap),fascia*.92);
     }
     // Respect the player's actual openings. Project distant windows only
     // on the street side, away from interiors, with filtered frames.
     if(courses>.5 && length(vViewPosition)>28.){
       bool doorway=mod(elevationCode,8.)>=4.;
       vec2 grid=vec2(shed?2.625:pattern==2.?3.:1.5,height/courses);
       vec2 cell=vec2(wallUV.x,span.y)/grid;
       vec2 pixel=vec2(bathAA.x,foot.y)/grid;
       vec2 blur=min(vec2(.19),.5*pixel);
       bool clear=doorway && !shed && cell.y<1. && abs(cell.x)<.5;
       // A continuous upper clerestory on workshops, individual shutters
       // with a shaded surround on homes. No geometry or collision change.
       float pass=smoothstep(28.,49.,length(vViewPosition))
                  *(1.-smoothstep(.26,.65,max(pixel.x,pixel.y)));
       if(!clear && pass>.001){
         vec2 st=fract(cell+vec2(.5,0.))-vec2(.5,shed?.795:.508);
         vec2 pane=shed?vec2(.373,.092):vec2(.19,.223);
         vec2 rim=vec2(1.)-smoothstep(pane+.036-blur,pane+.036+blur,abs(st));
         vec2 inset=vec2(1.)-smoothstep(pane-blur,pane+blur,abs(st));
         float salt=pigmentChip(floor(cell+vec2(.5,0.))+height*17.);
         float blind=smoothstep(pane.y*(.69-salt)-blur.y,pane.y*(.69-salt)+blur.y,st.y);
         vec3 glass=vec3(.068,.078,.079)*(.76+.56*salt);
         vec3 reflected=mix(glass,vec3(.269,.236,.186),shed?.15:blind);
         float frame=pass*rim.x*rim.y;
         float opening=pass*inset.x*inset.y;
         diffuseColor.rgb*=1.-.438*frame;
         diffuseColor.rgb=mix(diffuseColor.rgb,reflected,opening);
         if(!shed && salt>.752)totalEmissiveRadiance+=vec3(.56,.294,.108)*opening*dusk*(1.-blind);
       }
     }
   }
`;
