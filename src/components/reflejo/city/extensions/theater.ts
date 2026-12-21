import { Frame, Q, p, sides, type Paint } from '../kit';
import { tablet, alabaster, breccia, gilt, copper, biscuit, maroon, pale } from '../town/layout';
import { shaft } from '../town/order';
import { avenueLight } from './roads';

const hard:Paint=['stone','#ac8c68'];
const thera:Paint=['stone','#c5a67c'];
const cane:Paint=['wood','#8c633d'];
const ox:Paint=['steel','#635335'];
const ochre:Paint=['stone','#a5825d'];
const white:Paint=['steel','#ffffff'];
const grey:Paint=['slate','#676562'];
const curtain:Paint=['cloth','#832c27'];
const paleSand:Paint=['stone','#cfb395'];
const tau=4*Q;
const radius=9.4;
const rise=.319;
const rows=14;
const going=.817;
const count=23;
const delta=Math.PI/count;

function ledge(f:Frame,x:number,z:number){
  const plinth=f.pole(x,.351,z,1.227,.679,breccia,{shape:'doric',map:'granito'});
  const t=f.trimOn(plinth,'medium');
  t.pole(x,.233,z,1.131,.109,biscuit);
  const a=f.pole(x,2.396,z,.786,3.885,p.cornice,{map:'losa',shape:'pulvinus'});
  const m=f.trimOn(a,'medium');
  m.pole(x,3.883,z,.914,.151,ochre);
  f.pole(x,4.292,z,1.431,.631,p.limestone,{map:'losa',shape:'acanthus'});
}

function cavea(f:Frame){
  const apse=f.pole(0,.067,0,2*radius,.134,paleSand,{map:'granito',shape:'disc'});
  const mosaic=f.trimOn(apse,'medium');
  for(const [w,h,tone] of [[17.871,.141,maroon],[17.423,.15,thera],[17.182,.16,p.cream],
    [11.362,.17,ochre],[10.981,.179,paleSand],[6.994,.188,grey],[6.511,.197,p.cornice]] as const){
    mosaic.pole(0,h-.021,0,w,.043,tone,{shape:'disc',map:'losa'});
  }
  for(let i=0;i<36;i++){
    const a=i*tau/36,s=Math.sin(a),c=Math.cos(a);
    mosaic.box(s*7.022,.177,c*7.022,.634,.031,.633,i%2?hard:maroon,{ry:a+Q*.5,map:'granito'});
    mosaic.box(s*7.022,.194,c*7.022,.424,.028,.427,alabaster,{ry:a,map:'granito'});
  }
  const inlay=f.box(0,.211,0,5.935,5.935,.038,white,{shape:'rose',map:'bronce',rx:-Q,solid:false});
  f.trimOn(inlay,'near').pole(0,.249,0,.733,.033,copper,{map:'esmalte',shape:'disc'});
  // Five radial stair aisles connect the orchestra to the ring road. In
  // between, each limestone seat can be unseated as a separate stone.
  for(let line=0;line<count;line++){
    const a=(line-11)*delta,s=Math.sin(a),c=Math.cos(a);
    const stair=[0,5,11,17,22].includes(line);
    for(let i=0;i<rows;i++){
      const r=radius+(i+.5)*going;
      const h=rise*(i+1);
      const x=r*s,z=r*c;
      // Adjacent seats meet on their tangents. The narrower inside edge on
      // the surface mesh leaves a hairline shadow along every radial seam.
      const w=2*(r+going*.5)*Math.tan(delta*.5);
      const stone=f.box(x,h*.5,z,w,h,going+.007,(line+i*5)%9===0?hard:thera,
        {shape:'theatron',map:'losa',ry:a+2*Q,tread:rise});
      const t=f.trimOn(stone,'medium');
      if(stair){
        t.box(x,h-.046,z,w*.975,.086,going-.05,alabaster,{shape:'theatron',map:'losa',ry:a+2*Q});
        t.box((r-.277)*s,h+.003,(r-.277)*c,w*.766,.012,.054,maroon,{map:'granito',ry:a});
      }else if(i%2!==0){
        t.box(x,h+.013,z,w*.971,.048,going*.668,p.limestone,{shape:'theatron',map:'losa',ry:a+2*Q});
        if((i+line)%7===0)t.box(x,h+.049,z,w*.674,.051,.451,curtain,{shape:'seat',map:'tela',ry:a});
      }
    }
  }
  // Individually jointed radial blocks with through passages behind the
  // ruined screen, open on both sides to the street and botanical terrace.
  const r=radius+rows*going;
  for(let i=0;i<18;i++){
    const a=(i-8.5)*Math.PI/18,s=Math.sin(a),c=Math.cos(a);
    const balcony=f.box((r+1.236)*s,4.267,(r+1.236)*c,4.029,.412,2.593,hard,
      {shape:'theatron',ry:a+2*Q,map:'granito'});
    const t=f.trimOn(balcony,'medium');
    t.box((r+2.189)*s,4.311,(r+2.189)*c,4.079,.411,.683,biscuit,
      {shape:'moulding',map:'losa',ry:a});
    if(i!==8&&i!==9){
      const o=f.box((r+2.276)*s,4.894,(r+2.276)*c,4.046,.862,.279,biscuit,{map:'losa',ry:a,shape:'balustrade'});
      f.trimOn(o,'medium').box((r+2.277)*s,5.311,(r+2.277)*c,4.113,.088,.317,p.cornice,{ry:a});
    }
    const rim=r+1.696;
    const px=Math.sin(a+Math.PI/36),pz=Math.cos(a+Math.PI/36);
    if(i!==8)ledge(f,rim*px,rim*pz);
    if(i===0)ledge(f,-rim,0);
    for(const dir of sides){
      const x=rim*s+.888*c*dir,z=rim*c-.888*s*dir;
      f.box(x,3.368,z,1.786,1.498,.711,hard,
        {shape:'spandrel',map:'losa',ry:a+(dir<0?2*Q:0)});
      const reveal=f.box(x,3.329,z,1.832,1.419,.822,alabaster,
        {shape:'voussoir',map:'losa',ry:a+(dir<0?2*Q:0),solid:false});
      f.trimOn(reveal,'near').box(rim*s+.961*c*dir,2.686,rim*c-.961*s*dir,.31,.16,.911,p.dust,{ry:a,map:'granito'});
    }
  }
  // The open centre bay receives the outside staircase from street
  // level. Top tread precisely meets the ceremonial axis of the gallery.
  const low=f.at(0,0,r+2.449+rows*.435);
  for(let i=0;i<rows;i++){
    const h=(i+1)*rise;
    const t=low.box(0,h*.5,-(i+.5)*.435,5.92,h,.435,thera,{tread:rise,map:'losa'});
    low.trimOn(t,'medium').box(0,h-.037,-i*.435,5.92,.078,.073,biscuit,{shape:'ashlar',map:'losa'});
  }
}

function scene(f:Frame) {
  // Twenty-one stage planks and two wings. Even if the central steps
  // give way, both outer stairs and the service entrance stay usable.
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const x=(i-3)*4.283,z=-8.004-j*3.012;
    const board=f.box(x,.875,z,4.281,.207,3.011,cane,{map:'cubierta'});
    const t=f.trimOn(board,'near');
    for(let n=0;n<3;n++)t.box(x,.729,z+(n-1)*1.075,4.263,.187,.21,p.walnut);
    if(j===0||j===2)f.box(x,.376,z+(j===0?1.378:-1.378),4.282,.753,.313,hard,{map:'losa'});
  }
  for(const x of [-11.972,0,11.972]){
    for(let i=0;i<4;i++){
      const h=(i+1)*.243;
      const stair=f.box(x,h*.5,-4.866-.478*i,x===0?6.28:3.231,h,.478,biscuit,{map:'losa',tread:.243});
      f.trimOn(stair).box(x,h-.046,-4.631-.478*i,x===0?6.271:3.218,.091,.069,alabaster,{shape:'ashlar'});
    }
  }
  const stage=f.at(0,.978,-13.251);
  for(const s of sides){
    for(let i=0;i<3;i++){
      const x=(6.433+3.628*i)*s;
      const origin=stage.at(x,0,0);
      shaft(origin,1.033,8.483,true);
      const tympanum=origin.box(0,8.963,-.27,3.637,1.095,2.17,hard,{map:'losa'});
      const frame=origin.trimOn(tympanum,'medium');
      frame.box(0,9.456,-.143,3.644,.443,2.324,biscuit,{map:'losa',shape:'moulding'});
      frame.box(0,8.824,.739,3.544,.481,.328,maroon,{map:'azulejo',shape:'plaque'});
      for(let j=0;j<4;j++)frame.box((j-1.5)*.798,9.175,.901,.311,.217,.289,alabaster,{map:'losa',shape:'ashlar'});
      shaft(origin.at(0,9.517,-.544),.641,3.947);
      if(i!==2||s===1){
        const header=origin.box(0,13.775,-.523,3.612,.696,1.432,biscuit,{map:'losa'});
        origin.trimOn(header,'medium').box(0,14.132,-.494,3.692,.322,1.722,p.cornice,{shape:'moulding',map:'losa'});
      }
      const pilaster=origin.box(0,4.357,-1.831,3.632,8.685,.781,i===0?p.ochre:p.brick,{map:'ladrillo'});
      const niche=origin.trimOn(pilaster,'medium');
      niche.box(0,3.42,-1.432,2.697,5.731,.388,breccia,{shape:'plaque',map:'losa'});
      niche.box(0,3.476,-1.196,1.941,5.291,.213,p.cream,{map:'cal',shape:'ashlar'});
      niche.pole(0,5.686,-1.138,1.863,.186,breccia,{rx:Q});
      niche.pole(0,5.683,-.991,1.557,.139,p.cornice,{rx:Q});
      const upper=origin.box(0,11.465,-1.753,3.633,4.166,.717,pale,{map:'cal'});
      origin.trimOn(upper,'near').box(0,11.737,-1.429,2.833,3.247,.233,thera,{shape:'plaque',map:'losa'});
    }
  }
  for(const s of sides){
    const x=2.312*s;
    const portal=stage.box(x,7.452,-1.252,4.639,4.837,1.823,p.brick,
      {shape:'spandrel',ry:s===1?0:2*Q,map:'ladrillo'});
    const v=stage.trimOn(portal,'medium');
    v.box(x,7.23,-.131,4.657,4.793,.782,biscuit,{shape:'voussoir',ry:s===1?0:2*Q,map:'losa'});
    const pier=stage.box(s*4.408,2.546,-1.21,.728,5.343,1.631,p.brick,{map:'ladrillo'});
    stage.trimOn(pier,'medium').box(s*4.421,2.524,-.467,.463,5.167,.492,alabaster,{shape:'ashlar',map:'losa'});
    const textile=stage.box(s*3.101,3.719,.43,2.222,7.345,.552,curtain,{shape:'hemmedFlag',map:'tela'});
    const fold=stage.trimOn(textile,'medium');
    fold.box(s*3.129,3.034,.456,2.417,.205,.687,gilt,{shape:'ashlar'});
    fold.box(s*3.167,.287,.449,2.284,.124,.597,maroon,{shape:'ashlar'});
    const attic=stage.box(x,11.774,-1.278,4.627,4.147,1.349,p.ochre,{map:'cal'});
    const molding=stage.trimOn(attic,'medium');
    molding.box(x,13.694,-1.136,4.675,.629,1.974,alabaster,{shape:'moulding',map:'losa'});
    molding.box(x,10.728,-.664,4.621,.671,.56,biscuit,{shape:'moulding',map:'losa'});
  }
  tablet(stage.at(0,11.767,-.312),8.569,1.014,'TEATRO DE VERANO');
  const pin=stage.pole(0,9.882,.015,1.761,.653,gilt,{rx:Q,shape:'disc'});
  const dial=stage.trimOn(pin,'medium');
  dial.pole(0,9.883,.523,1.573,.167,maroon,{rx:Q,shape:'disc'});
  dial.box(0,9.884,.714,1.584,1.584,.217,white,{shape:'rose',map:'bronce'});
  // The masks rotate on a common spindle. One is gilded and bright, the
  // other oxidised copper, with distinct expression and actual eye holes.
  const pipe=stage.pole(0,6.968,0,.087,6.201,ox);
  stage.trimOn(pipe,'near').pole(0,8.981,.022,.197,.457,gilt,{shape:'casting'});
  for(const s of sides){
    const mask=stage.box(s*.594,4.382,s>.1?.341:-.341,2.526,3.026,.918,s<0?copper:gilt,
      {shape:s<0?'melancholy':'lyric',ry:s<0?Math.PI:0,group:'mascaras'});
    stage.animate(mask,0,4.382,0,'y',.565);
  }
  // A short, separate return flight bridges the stage and the back alley.
  for(let j=0;j<4;j++){
    const h=(j+1)*.2445;
    f.at(0,0,-17.647,2).box(0,h*.5,-(j+.5)*.531,3.713,h,.531,hard,{map:'losa',tread:.2445});
  }
}

export function monument(f:Frame) {
  const block=f.at(92,0,-126.671);
  block.pave(0,-2.681,64.913,47.891,p.paving,.029).map='adoquin';
  block.pave(0,25.478,41.388,9.11,p.salt,.046).map='plaza';
  // A mirrored pair of marble urns introduces the walk from the main avenue.
  block.at(0,0,33.053).visit('teatro','Teatro de Verano','La Vega',
    'Sube a las gradas y cruza la orquesta hasta las dos máscaras que giran en el escenario.',undefined,0,0);
  cavea(block);
  scene(block);
  for(const s of sides){
    for(const z of [-18.573,-4.357,12.886])avenueLight(block.at(27.883*s,0,z,-s),5.113);
    const altar=block.at(13.974*s,0,26.036);
    const plinth=altar.box(0,.618,0,1.618,1.236,1.471,hard,{map:'losa',shape:'ashlar'});
    altar.trimOn(plinth).box(0,1.243,0,1.721,.276,1.776,biscuit,{shape:'moulding',map:'losa'});
    altar.box(0,2.187,0,1.573,1.638,1.163,p.cream,{shape:'urn',map:'losa'});
  }
}
