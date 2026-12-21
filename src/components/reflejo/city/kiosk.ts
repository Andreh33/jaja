import { crownRibs, radialStalls, crockery } from './alcove';
import { Frame, Q, p, sides, type Paint } from './kit';

// Cast iron street kiosks sit on three traversable stone steps. An octagonal
// counter has a different set of products in each open serving window.
export function kiosk(f:Frame,kind:0|1){
  const tone:Paint=kind===1?['steel','#314d43']:['steel','#823c35'];
  crownRibs(f,kind,kind===1?p.bronzeDark:p.bronze);
  radialStalls(f,tone);
  crockery(f,kind===1);
  const enamel={map:'esmalte'} as const;
  const round={shape:'disc'} as const;
  for(let i=0;i<3;i++)f.pole(0,.141+i*.201,0,8.719-i*.586,.217,p.limestone,
    {...round,annulus:.293,tread:i===0?.2315:.201});
  const skirt=f.pole(0,.998,0,5.217,.759,tone,round);
  const base=f.trimOn(skirt);
  base.pole(0,.721,0,5.396,.199,p.ironBlue,round);
  base.pole(0,1.279,0,5.287,.081,p.bronzeDark,round);
  const counter=f.pole(0,1.441,0,5.977,.161,p.limestone,round);
  f.trimOn(counter).pole(0,1.357,0,5.989,.046,p.oak,round);
  f.pole(0,2.371,0,2.344,1.994,p.walnut,round);
  const eaves=f.pole(0,3.376,0,7.035,.308,tone,round);
  const fascia=f.trimOn(eaves);
  fascia.pole(0,3.233,0,7.117,.067,p.bronze,round);
  fascia.pole(0,3.527,0,7.193,.083,p.bronzeDark,round);
  fascia.pole(0,3.628,0,7.371,.136,p.ironBlue,round);
  for(let i=0;i<12;i++){
    const a=Q*i/3+Q/6,s=Math.sin(a),c=Math.cos(a);
    const post=f.pole(s*2.489,2.369,c*2.489,.083,1.838,p.ironBlue);
    const t=f.trimOn(post);
    t.pole(s*2.489,1.664,c*2.489,.148,.269,p.iron);
    t.pole(s*2.489,3.066,c*2.489,.146,.271,p.iron);
    t.pole(s*2.489,2.934,c*2.489,.172,.037,p.bronze);
    t.box(s*2.727,3.108,c*2.727,.084,.093,.927,p.ironBlue,{ry:a});
    t.box(s*3.241,3.082,c*3.241,.077,.213,.067,p.bronzeDark,{ry:a});
    t.orb(s*3.241,2.979,c*3.241,.112,.148,.112,p.light);
    t.box(s*2.609,.958,c*2.609,.161,.475,.081,p.bronzeDark,{ry:a});
  }
  for(const s of sides){
    const t=f.at(0,0,s*2.01,s>0?0:2);
    const sign=t.sign(0,3.393,1.494,3.687,.623,kind===1?'HELADOS':'HORCHATA',p.ivory,p.cobalt);
    sign.serif=true;
    const frame=t.trimOn(sign);
    frame.box(0,3.393,1.37,3.877,.774,.267,p.bronzeDark);
    frame.box(0,3.791,1.392,3.988,.091,.337,p.ironBlue);

    const light=t.box(0,2.362,.22,1.813,.047,.149,p.light);
    const hood=t.trimOn(light,'near');
    hood.box(0,2.39,.253,1.927,.042,.212,p.nickel);
    const casework=t.box(0,1.693,.084,2.336,.417,.712,tone,enamel);
    const trim=t.trimOn(casework,'near');
    trim.box(0,1.917,.093,2.422,.089,.784,p.lead);
    trim.box(0,2.163,.463,2.418,.512,.061,p.mirror,{rx:-.141});
    for(let i=-1;i<=1;i++)trim.box(1.184*i,2.176,.473,.027,.529,.068,p.nickel,{rx:-.141});
    trim.box(0,2.429,.163,2.478,.073,.737,p.verdigris);
    for(const i of [-1,0,1]){
      const shelf=trim.at(i*.693,0,.172);
      shelf.box(0,2.056,0,.573,.119,.496,p.nickel);
      for(const j of sides){
        const color:Paint=i<0?p.paper:i===1?p.terracotta:p.pinkTile;
        if(kind===1){
          shelf.orb(j*.138,2.149,0,.241,.146,.352,color);
          shelf.orb(j*.147,2.177,.089,.222,.112,.227,i===1?p.walnut:p.linen);
          shelf.pole(j*.063,2.252,-.033,.024,.281,p.ivory,{rz:-.388*j});
        }
        else{
          shelf.pole(j*.122,2.183,0,.161,.243,color,{shape:'steppedPot'});
          shelf.pole(j*.122,2.173,0,.167,.057,p.paper);
          shelf.pole(j*.122,2.302,0,.172,.046,p.bronze);
        }
      }
    }
    for(const j of sides){
      trim.box(1.139*j,1.708,.43,.037,.396,.077,p.bronzeDark);
      trim.box(.858*j,1.698,.452,.451,.201,.081,p.ivory,{shape:'pod'});
      trim.pole(.858*j,1.708,.493,.126,.041,j<0?p.bronze:p.gold,{rx:Q});
    }
    const bar=f.at(2.089*s,0,0,s);
    bar.box(0,1.894,-.432,2.12,.748,.392,p.oak);
    const rack=bar.box(0,2.303,-.393,2.23,.126,.461,p.walnut);
    const jars=bar.trimOn(rack);
    for(let i=-3;i<=3;i++){
      jars.pole(.286*i,2.538,-.308,.178,.349,i%2?p.cobalt:p.terracotta,{shape:'vessel'});
      jars.pole(.286*i,2.718,-.308,.123,.079,p.ivory,{shape:'cloche'});
    }
  }
  const cap=f.box(0,3.531,0,7.086,4.084,7.086,tone,{shape:'dome'});
  const top=f.trimOn(cap);
  top.pole(0,3.794,0,7.086,.096,p.bronzeDark,round);
  top.pole(0,5.502,0,1.677,.242,p.ironBlue,round);
  f.pole(0,5.686,0,1.172,.391,p.verdigris,round);
  f.box(0,5.888,0,1.416,.946,1.416,p.bronzeDark,{shape:'dome'});
  f.pole(0,6.427,0,.167,.432,p.iron);
  f.orb(0,6.736,0,.316,.329,.316,p.brass);
}
