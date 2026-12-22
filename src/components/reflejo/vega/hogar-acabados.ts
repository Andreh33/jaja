import type { Shell } from './data';

// These are variants of the existing atlas, not additional GPU textures.
// One surfaceRef per vertex works for intact, detached and mobile batches.
export const timber = 96, octagon = 97, terrazzo = 98;
export const upholstery = 99, jacquard = 100, sheer = 101;
export const lining = 102, opal = 103, screen = 104;

const finishes = [
  [timber, 0xb48a63], [octagon, 0xc07e54], [terrazzo, 0xc4b7a3],
  [timber, 0x997455], [octagon, 0xd7c7ac], [terrazzo, 0xb19986],
] as const;

// Follow the real facade axis, including on oblique plots. Every removable
// slab must use this same frame, not start its own row of planks.
export function homeFloor(row: Shell, level: number) {
  if (row[1] !== 0 || row[4] === 17697) return;
  const a = row[8][0]?.[0] ?? 0, b = (a + 1) % row[5][0];
  const dx = row[6][b * 2] - row[6][a * 2];
  const dz = row[6][b * 2 + 1] - row[6][a * 2 + 1];
  const length = Math.hypot(dx, dz) || 1;
  const key = Math.imul(row[4] + 311, 2654435761) >>> 0;
  const [map, tint] = finishes[level > 0 ? (key % 2) * 3 : key % finishes.length];
  return { c: dx / length, s: dz / length, map, tint };
}

// Decode before the exterior code at 32..94 and before atlas derivatives.
export const unpackHome = `
   float roomFinish=pattern>=96.&&pattern<=104.?pattern:0.;
   if(roomFinish>0.){
     pattern=roomFinish==96.?4.:roomFinish<=98.?14.:roomFinish<=100.?10.:roomFinish==102.?0.:16.;
   }
`;

export const domesticFinish = `
 if(roomFinish>0.){
   vec2 st=vRegion.xy;
   vec2 fw=bathAA;
   if(roomFinish<=98.){
     bool wood=roomFinish==96.;
     bool inlay=roomFinish==97.;
     vec2 q=1.76*st;
     vec2 cell=wood?vec2(1.34,.154):inlay?vec2(.335):vec2(.456);
     if(wood) q.x+=1.34*pigmentChip(vec2(17.,floor(q.y/cell.y)));
     vec2 seam=fract(q/cell)-.5;
     vec2 dist=(.5-abs(seam))*cell;
     float aa=min(.047,.88*max(fw.x,fw.y));
     float seed=pigmentChip(floor(q/cell));
     float edge=min(dist.x,dist.y);
     float joint=wood?.0012:.0027;
     diffuseColor.rgb*=1.+(seed-.5)*(wood?.32:.13);
     if(inlay){
       // Hand-set small blue cabochons between clipped ceramic corners.
       float corner=dist.x+dist.y-.062;
       diffuseColor.rgb=mix(vec3(.029,.069,.086),diffuseColor.rgb,
         smoothstep(-aa,aa,corner));
       edge=corner<0.?-corner:min(edge,corner);
     }else if(!wood && aa<.014){
       vec2 chip=q*58.;
       float hue=pigmentChip(floor(chip));
       vec2 p=fract(chip)-.5;
       float grain=(1.-smoothstep(.018,.111,dot(p,p))) *(1.-smoothstep(.002,.014,aa));
       diffuseColor.rgb*=1.+grain*(hue-.485)*1.59;
     }
     float reveal=1.-smoothstep(.0004-aa,joint+aa,edge);
     float lip=1.-smoothstep(.0012-aa,.005+aa,edge);
     diffuseColor.rgb*=1.-.19*lip-.37*reveal;
     roughnessFactor=mix((wood?.492:.348)+seed*.086,.83,reveal);
     vec2 slope=sign(seam)*(vec2(1.)-smoothstep(vec2(.001-aa),vec2(.004+aa),dist));
     normal=vegaBump(px,py,stu,stv,normal,slope*.19*(1.-smoothstep(.003,.019,aa)));
   }else if(roomFinish<=100.){
     // Woven fibres, with filtered chevrons on throws and cushions only.
     if(roomFinish==100.){
       vec2 leaf=abs(fract(st*vec2(7.5,9.5))-.5);
       float diamond=abs(leaf.x+leaf.y-.46);
       float line=1.-smoothstep(.038,.088,diamond);
       float band=(1.-smoothstep(.004,.043,max(fw.x,fw.y)));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.538,.341),line*band*.68);
     }
     vec2 warp=abs(fract(st*vec2(292.,224.))-.5);
     vec2 fade=vec2(1.)-smoothstep(vec2(.0006),vec2(.0044),fw);
     diffuseColor.rgb*=1.+dot(warp-.25,fade)*.47;
     roughnessFactor=.96;
   }else if(roomFinish==101.){
     // Pleated voile over the inside glazing. The crossbars show through
     // in daylight, with the fabric picking up the room light at night.
     float shade=smoothstep(.021,.034,abs(st.x)) * smoothstep(.014,.025,abs(st.y-.76));
     float fold=cos(st.x*59.7+st.y*.146);
     float pleat=.8+.24*fold*(1.-smoothstep(.012,.065,fw.x));
     diffuseColor.rgb*=pleat*(.56+.31*shade);
     totalEmissiveRadiance+=vec3(.88,.934,.96)*pleat*(.19+.57*shade)*(1.-.96*dusk);
   }else if(roomFinish==102.){
     st=vec2(abs(st.x),st.y*2.);
     float aa=min(.036,fw.y*2.);
     float dado=1.-smoothstep(.833-aa,.838+aa,st.y);
     float trim=1.-smoothstep(.018-aa,.029+aa,abs(st.y-.84));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.41,.553,.525),dado);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.209,.119,.067),trim);
     // Shade the jamb and paint a warm pool at the actual wall light.
     diffuseColor.rgb*=.71+.29*smoothstep(.04,.44,abs(st.x));
     vec2 offset=(st-vec2(.433,1.816))*vec2(1.53,1.32);
     float pool=max(0.,1.-dot(offset,offset));
     totalEmissiveRadiance+=vec3(1.,.634,.31)*pool*pool*(.092+.274*dusk);
   }else if(roomFinish==103.){
     totalEmissiveRadiance+=vec3(1.,.724,.398)*(.86+.64*dusk);
     roughnessFactor=.31;
   }else{
     vec3 env=reflect(-normalize(vViewPosition),normal);
     float streak=1.-smoothstep(.16,.27,abs(env.x-env.y*.18+.32));
     float sky=smoothstep(-.4,.8,env.y);
     diffuseColor.rgb*=.527+.45*sky;
     totalEmissiveRadiance+=vec3(.154,.197,.224)*streak*(.25+.75*sky)*(1.-.8*dusk);
     roughnessFactor=.164;
   }
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.787,.565)*(.062+.142*dusk);
 }
`;
