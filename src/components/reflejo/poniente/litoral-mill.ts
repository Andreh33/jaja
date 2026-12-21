import {Q,p,sides,type Frame} from '../city/kit';
import {throughArch} from '../city/arcades';
import {panelAngle,radius,wall} from './litoral-mesh';

const {sin,cos,PI}=Math;
const tau=2*PI;
const salt=['lime','#efe7ce'] as const;
const cedar=['wood','#985c37'] as const;
const indigo=['wood','#315370'] as const;
const iron=['steel','#352f29'] as const;
const axle=7.684;
const millRate=.392;

function windshaft(f:Frame){
  const host=f.pole(0,axle,-1.774,.415,4.865,p.timber,{rx:Q});
  const t=f.trimOn(host,'medium');
  t.box(0,7.248,-2.613,.643,.992,.582,p.walnut,{shape:'cornerStone'});
  t.pole(0,axle,-2.962,.752,.381,iron,{rx:Q});
  for(const z of [-3.23,-3.62,-3.884]){
    t.pole(0,axle,z,.507,.088,iron,{rx:Q});
  }
  for(const s of sides){
    const sail=f.box(0,axle,-4.216+s*.085,1.259,11.42,.421,['wood','#f1e7d9'],
      {shape:'millWing',rz:PI/4*s,map:'tela',group:'sal-aspas'});
    f.animate(sail,0,axle,-4.216,'z',millRate);
  }
  const boss=f.pole(0,axle,-4.425,.847,.52,iron,{rx:Q,group:'sal-aspas'});
  const ends=f.trimOn(boss,'medium');
  ends.pole(0,axle,-4.691,.704,.115,p.brass,{rx:Q,shape:'outerRing'});
  ends.pole(0,axle,-4.746,.428,.133,p.oak,{rx:Q});
  for(let i=0;i<8;i++){
    const a=PI*i/4;
    ends.orb(.293*cos(a),axle+.293*sin(a),-4.728,.077,.077,.077,p.bronzeDark);
  }
}

function casing(f:Frame){
  const inside=(radius-wall)*cos(panelAngle);
  const center=(inside+radius+.022)*.5;
  const depth=radius+.032-inside;
  const width=radius*2*sin(panelAngle)+.024;
  for(let i=0;i<12;i++){
    const a=i*panelAngle*2;
    const x=center*sin(a),z=center*cos(a);
    if(i%6!==0){
      const host=f.box(x,1.693,z,width,3.396,depth,salt,{shape:'millCourse',ry:a,map:'cal'});
      const t=f.trimOn(host,'medium');
      t.box((radius-.029)*sin(a),.81,(radius-.029)*cos(a),width-.015,.117,.072,p.aqua,{ry:a,map:'azulejo'});
    }else{
      const gate=f.at(0,0,(radius-.423)*cos(a),i===0?0:2);
      throughArch(gate.at(0,1.928,0),1.597,.758,.814,p.cream,p.sand);
      gate.box(0,3.054,0,1.677,.646,.842,salt);
      for(const s of sides){
        const post=gate.box(s*.743,.984,0,.177,1.987,.858,p.limestone,{map:'granito'});
        const t=gate.trimOn(post,'medium');
        t.box(s*.739,.209,0,.254,.422,.947,p.sand,{shape:'cornerStone'});
        t.box(s*.741,1.882,0,.231,.135,.945,p.cornice,{shape:'moulding'});
      }
      if(i===6){
        gate.sign(0,3.023,.444,2.411,.441,'MOLINO DE LA SAL',indigo,p.ivory).serif=true;
        const door=gate.box(1.09,1.014,.364,.641,2.018,.142,indigo,{shape:'shutterDoor',ry:.354});
        const trim=gate.trimOn(door,'medium');
        for(const y of [.339,1.712])trim.box(1.126,y,.442,.588,.083,.047,iron,{ry:.354});
        trim.pole(1.32,.93,.404,.157,.052,p.brass,{rx:Q,shape:'outerRing'});
      }
    }
    const u=.946*x,v=.946*z;
    const w=width*.95,d=depth*.952;
    if(i%3===0){
      const q=f.at(u,3.366,v,i/3);
      q.box(0,.492,0,w,.988,d,salt);
      for(const s of sides)q.box(.584*s,1.578,0,.426,1.201,d,salt);
      const head=q.box(0,2.648,0,w,.963,d,salt);
      const t=q.trimOn(head,'medium');
      for(const y of [1.01,2.18])t.box(0,y,.048,.946,.12,d+.183,p.sand,{shape:'moulding'});
      for(const s of sides){
        t.box(.535*s,1.566,.38,.313,1.058,.083,indigo,{shape:'shutterDoor'});
        t.box(.356*s,1.562,.361,.067,1.209,.09,p.oak);
        t.box(.517*s,1.947,.427,.309,.051,.041,p.iron);
        t.box(.517*s,1.228,.427,.309,.051,.041,p.iron);
      }
      for(let j=0;j<4;j++)t.pole((j-1.5)*.165,1.541,.311,.029,1.13,p.bronzeDark);
      // A few sheltered wall boxes of sea lavender below the shutters.
      if(i!==6){
        const urn=q.box(0,.866,.519,1.163,.262,.376,p.terracotta,{shape:'cornerStone'});
        const vines=q.trimOn(urn,'medium');
        vines.box(0,.954,.534,1.233,.106,.428,p.clay,{shape:'moulding'});
        for(const s of sides){
          vines.box(.432*s,.654,.51,.079,.401,.086,p.ironBlue,{rx:.876});
          vines.box(.29*s,1.109,.516,.505,.423,.433,['plant','#f5e9f1'],{shape:'westLavender'});
          q.box(.32*s,.817,.694,.549,.877,.309,p.pine,{foliage:'vine',rx:-.173});
        }
      }
    }else{
      f.box(u,4.919,v,w,3.135,d,salt,{shape:'millCourse',ry:a});
    }
  }
  for(const [h,r] of [[3.352,6.586],[6.461,6.298]]){
    const ring=f.pole(0,h,0,r,.182,p.cornice,{shape:'outerRing',solid:false});
    const t=f.trimOn(ring);
    t.pole(0,h-.107,0,r-.049,.061,p.cobalt,{shape:'outerRing'});
    t.pole(0,h+.113,0,r-.078,.089,p.terracotta,{shape:'outerRing'});
  }
  const drum=f.pole(0,6.644,0,6.329,.318,p.walnut,{shape:'disc'});
  const t=f.trimOn(drum,'medium');
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    t.box(2.897*sin(a),6.864,2.897*cos(a),.104,.293,.828,cedar,{ry:a});
  }
  f.pole(0,7.901,0,6.837,2.368,['tile','#a25a39'],{shape:'millRoof',map:'cubierta'});
  f.pole(0,9.214,0,.989,.681,p.verdigris,{shape:'footing'});
  f.pole(0,9.921,0,.256,1.081,p.brass,{shape:'finial'});
}

// The visible train runs from a horizontal lantern wheel through the
// crown gear to the rotating upper millstone and its collecting trough.
function stonework(f:Frame){
  const wheel=f.pole(0,5.673,0,2.217,.265,cedar,{shape:'millWheel',solid:false});
  f.animate(wheel,0,0,0,'y',-millRate*2);
  const stand=f.pole(0,.325,0,2.013,.652,p.sand,{shape:'disc',map:'granito'});
  const t=f.trimOn(stand,'medium');
  t.pole(0,.541,0,2.108,.088,iron,{shape:'outerRing'});
  t.pole(0,.167,0,2.138,.274,p.cornice,{shape:'outerRing'});
  t.pole(0,.743,0,1.928,.201,cedar,{shape:'outerRing'});
  const stone=f.pole(0,.894,0,1.719,.415,p.dust,{shape:'disc',map:'granito'});
  f.animate(stone,0,0,0,'y',-millRate*2);
  const peg=f.box(0,3.786,0,.311,5.65,.311,p.oak);
  f.animate(peg,0,0,0,'y',-millRate*2);
  for(let i=0;i<4;i++){
    const spoke=f.box(0,5.674,0,2.012,.128,.116,p.oak,{ry:i*PI/4,group:'sal-cabeza'});
    f.animate(spoke,0,0,0,'y',-millRate*2);
  }
  for(const height of [3.827,5.944]){
    const collar=f.pole(0,height,0,.617,.219,p.iron,{shape:'turning'});
    f.animate(collar,0,0,0,'y',-millRate*2);
  }
  for(const s of sides){
    const support=f.box(1.151*s,1.312,0,.195,2.612,.174,p.oak);
    const trim=f.trimOn(support,'medium');
    for(const y of [.219,1.871,2.472])trim.box(1.151*s,y,0,.217,.132,.206,p.iron);
    trim.box(1.151*s,.158,0,.352,.321,.346,p.stone,{shape:'cornerStone'});
    trim.box(.815*s,1.987,0,.101,1.275,.119,cedar,{rz:s*.585});
  }
  f.box(0,2.561,0,2.521,.178,.234,p.timber);
  const hopper=f.pole(0,2.025,0,1.39,.946,cedar,{shape:'cone',rx:PI,solid:false});
  const rim=f.trimOn(hopper,'medium');
  rim.pole(0,2.473,0,1.426,.073,p.iron,{shape:'outerRing'});
  rim.pole(0,2.501,0,1.219,.071,p.walnut,{shape:'disc'});
  rim.pole(0,2.528,0,1.091,.173,salt,{shape:'dome'});
  rim.pole(0,1.586,0,.421,.209,p.bronze,{shape:'outerRing'});
  for(let i=0;i<18;i++){
    const a=tau*i/18;
    rim.box(.376*sin(a),2.01,.376*cos(a),.033,1.087,.036,p.timber,
      {rx:.591*cos(a),rz:-.591*sin(a)});
  }
  for(const s of sides){
    const beam=f.box(0,3.532,s*1.107,5.138,.159,.196,p.walnut);
    const t=f.trimOn(beam,'medium');
    for(const side of sides)t.box(side*2.332,3.219,s*1.107,.145,.879,.153,p.oak,{rz:side*.776});
    f.pole(s*1.615,3.339,s*1.107,.293,.309,p.light,{shape:'cloche'});
  }
}

export function mill(f:Frame){
  casing(f);
  windshaft(f);
  stonework(f);
}
