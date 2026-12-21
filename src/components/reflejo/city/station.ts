import { dressing, downpipe, rainHopper, revealGuard, stonePier } from './repair';
import { Frame, Q, p, sides, type Paint } from './kit';
import { arc, cornice, escutcheon, ironSconce, pilaster, plinth, railing, stroke } from './masonry';

function roman(f:Frame,n:number,r:number,a:number){
  const numerals=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
  const word=numerals[n];
  const [c,s]=[Math.cos(a),Math.sin(a)];
  const line=(u:number,v:number,x:number,y:number)=>{
    const x0=r*(u*c+(.65+v)*s),y0=r*((.65+v)*c-u*s);
    const x1=r*(x*c+(.65+y)*s),y1=r*((.65+y)*c-x*s);
    stroke(f,x0,y0,x1,y1,.357,.021*r,.014,p.iron);
  };
  const measure=(letter:string)=>letter==='I'?.054:.107;
  let pen=-[...word].reduce((w,letter)=>w+measure(letter),0)/2;
  for(const letter of word){
    if(letter==='I'){
      line(pen+.027,-.085,pen+.027,.085);
      line(pen+.009,.085,pen+.045,.085);
      line(pen+.009,-.085,pen+.045,-.085);
    }else{
      const dx=letter==='X'?.045:0;
      line(pen+.009,.085,pen+.054+dx,-.085);
      line(pen+.099,.085,pen+.054-dx,-.085);
    }
    pen+=measure(letter);
  }
}

// Old station dials use IIII for four. Minute indexes lie in the enamel band
// and the complete brass bezel falls with the clock when its core breaks.
function clock(f:Frame,r:number){
  const dial={rx:Q,shape:'disc'} as const;
  const base=f.pole(0,0,0,r*2.35,.418,p.cornice,dial);
  const relief=f.trimOn(base);
  for(const [w,z,t,paint] of [
    [2.216,.164,.123,p.lead],[2.124,.225,.143,p.bronzeDark],
    [2.053,.267,.126,p.bronze],[1.975,.316,.048,p.ironBlue],
    [1.817,.336,.042,p.brass],
  ] as const)relief.pole(0,0,z,w*r,t,paint,dial);
  const face=f.pole(0,0,.305,r*1.758,.091,p.putty,{...dial,map:'losa'});
  const numeral=f.trimOn(face);
  for(let i=0;i<60;i++){
    const a=Q*i/15;
    numeral.box(r*.809*Math.sin(a),r*.809*Math.cos(a),.358,i%5?.016:.033,r*(i%5?.033:.076),.014,p.iron,{rz:-a});
    if(i%5===0)roman(numeral,i/5,r,a);
  }
  arc(numeral,r*.512,r*.512,.358,.014,.017,p.bronze,36,0,4*Q);
  for(let i=0;i<12;i++){
    const a=Q*i/3;
    numeral.box(r*.97*Math.sin(a),r*.97*Math.cos(a),.334,.061,.061,.061,p.brass,{rz:-a+Q*.5});
  }
  const hour=f.box(-.25*r,.14*r,.428,r*.65,.071,.061,p.iron,{rz:-.48});
  const minute=f.box(.22*r,.264*r,.459,.048,r*.79,.058,p.iron,{rz:-.71});
  const second=f.box(0,.29*r,.516,.024,r*.94,.032,p.red);
  f.animate(hour,0,0,0,'z',-Math.PI/21600);
  f.animate(minute,0,0,0,'z',-Math.PI/1800);
  f.animate(second,0,0,0,'z',-Math.PI/30);
  f.pole(0,0,.451,r*.136,.256,p.bronze,dial);
  f.pole(0,0,.58,r*.079,.058,p.ironBlue,dial);
}

function archivolt(f:Frame){
  const r=2.78,n=21,d=Math.PI/n;
  // Radial voussoirs, separate archivolts, intrados and a raised keystone.
  for(let i=0;i<n;i++){
    const a=d*(i+.5);
    const key=i===(n-1)/2;
    const c=-Math.cos(a),s=Math.sin(a);
    const th=key?.782:.505;
    const stone=f.box(r*c,r*s,.138,2*(r+th*.5)*Math.tan(d/2)-.003,th,1.263,
      key?p.cornice:i%2?p.dressed:p.limestone,{shape:key?'keystone':'springer',rz:Q-a,map:'losa'});
    const t=f.trimOn(stone);
    const rib=(rad:number,gauge:number,z:number,depth:number,paint:Paint)=>{
      t.box(rad*c,rad*s,z,2*rad*Math.tan(d/2)+.006,gauge,depth,paint,{rz:Q-a,map:'losa'});
    };
    rib(2.517,.073,.716,.218,p.cornice);
    rib(2.568,.049,.743,.144,p.limestone);
    rib(2.97,.052,.77,.081,p.dressed);
    rib(3.045,.093,.805,.181,p.cornice);
    rib(3.124,.053,.805,.109,p.cornice);
    rib(2.746,.31,.769,.085,i%3?p.limestone:p.dust);
    if(key)escutcheon(t.at(0,2.785,.882),.236,p.bronzeDark);
  }
  // Fill the spandrels from the rear and sink the jambs into the brickwork.
  for(const side of sides){
    // The soffit meets both springing piers in a true quarter ellipse.
    // Backing starts behind the voussoirs, clear of the daylight opening.
    const block=f.box(side*1.424,1.6825,-.047,2.848,3.365,.891,p.brick,
      {shape:'spandrel',ry:side<0?2*Q:0,map:'ladrillo'});
    const lining=f.trimOn(block,'medium');
    lining.box(side*1.489,1.495,-.449,2.978,2.989,.127,p.limestone,
      {shape:'voussoir',ry:side<0?2*Q:0,map:'losa',solid:false});
    lining.box(side*1.484,1.489,-.517,2.971,2.979,.045,p.dressed,
      {shape:'voussoir',ry:side<0?2*Q:0,map:'losa'});
    const rosette=f.pole(2.34*side,2.64,.558,.82,.22,p.limestone,{rx:Q});
    escutcheon(f.trimOn(rosette).at(2.34*side,2.64,.69),.319,p.cobalt);
  }
}

function pier(f:Frame,inner:boolean,side:number){
  const base=f.box(0,3.54,.02,.912,7.08,1.21,p.brick);
  const t=f.trimOn(base);
  stonePier(f,base,side,inner);
  plinth(t.at(0,0,.602),1.041,1.12,p.curb);
  pilaster(t.at(0,1.085,.637),.797,5.651,p.dressed,true);
  t.box(0,4.35,.729,.473,3.974,.051,p.brick);
  for(const side of sides)t.box(.26*side,4.36,.782,.068,3.982,.121,p.brickDark);
  for(const [y,w,h] of [[1.018,1.066,.12],[1.116,1.14,.11],[2.048,.958,.14],[6.281,.994,.067],[6.534,1.074,.133]]){
    t.box(0,y,.178,w,h,1.38,p.limestone);
  }
  if(inner){
    f.box(0,3.077,.395,1.107,.197,1.201,p.limestone);
    ironSconce(f.at(0,2.464,.923));
  }else{
    ironSconce(f.at(0,2.486,.783));
    const cap=f.box(0,7.128,.128,1.18,.532,1.451,p.limestone);
    const m=f.trimOn(cap);
    m.box(0,7.41,.117,1.31,.109,1.61,p.cornice);
    m.box(0,7.569,.041,.826,.271,1.03,p.brick);
    m.pole(0,7.787,.041,.671,.166,p.cornice);
    m.pole(0,7.88,.041,.472,.1,p.brickDark);
    m.orb(0,8.225,.041,.717,.734,.717,p.limestone);
    m.orb(0,8.644,.041,.16,.173,.16,p.bronze);
  }
  cornice(t.at(0,6.905,.56),1.227,.514);
}

function atelierBay(f:Frame,index:number){
  const base=f.box(0,.517,0,2.56,1.034,.694,p.brick);
  const masonry=f.trimOn(base);
  dressing(f,base,index);
  masonry.box(0,.249,.016,2.56,.441,.87,p.stone);
  masonry.box(0,.507,.035,2.555,.074,.812,p.dressed);
  masonry.box(0,.931,.067,2.56,.065,.768,p.dust);
  const sill=f.box(0,1.026,.028,2.56,.131,.973,p.cornice);
  const sillFace=f.trimOn(sill);
  sillFace.box(0,1.057,.452,2.558,.038,.17,p.dust);
  const paint=p.ironBlue;
  for(let i=0;i<=1;i++){
    const x=(i-.5)*1.272;
    const pane=f.box(x,2.368,-.102,1.272,2.567,.075,p.sea);
    const m=f.trimOn(pane);
    m.box(x,2.421,-.025,1.27,.048,.118,paint);
    m.box(x,2.365,-.041,.034,2.579,.089,paint);
    for(const y of [1.143,3.565])m.box(x,y,.031,1.279,.055,.084,p.bronzeDark);
    for(const x1 of [-.589,.589])m.box(x+x1,2.371,.015,.04,2.448,.098,p.verdigris);
  }
  f.box(0,2.362,-.008,.089,2.569,.203,paint);
  f.box(0,3.651,-.06,2.56,.101,.325,paint);
  const trumeau=f.box(-1.28,2.913,.016,.174,3.648,.418,p.ironBlue);
  const column=f.trimOn(trumeau);
  for(const y of [1.153,1.349,3.501,3.674,4.611])column.box(-1.28,y,.023,.24,.084,.524,p.verdigris);
  column.box(-1.28,2.409,.255,.091,1.991,.132,p.patina);
  column.box(-1.28,2.41,.325,.031,1.967,.029,p.bronzeDark);
  // Splayed fanlight spandrel with a second, smaller coloured lunette.
  const crown=f.box(0,4.201,-.103,2.56,1.062,.081,p.glass);
  const tracery=f.trimOn(crown).at(0,3.698,0);
  arc(tracery,1.217,.934,.038,.079,.12,paint,14);
  arc(tracery,1.117,.832,.042,.034,.099,p.patina,14);
  arc(tracery,.417,.33,.06,.062,.1,p.verdigris,8);
  for(let i=1;i<8;i++){
    const a=Math.PI*i/8,c=Math.cos(a),s=Math.sin(a);
    stroke(tracery,.412*c,.324*s,1.143*c,.842*s,.016,.049,.092,paint);
  }
  for(const side of sides){
    stroke(tracery,side*1.219,.564,side*.841,1.01,.016,.041,.088,paint);
    stroke(tracery,side*1.219,.301,side*.588,1.01,.016,.041,.088,paint);
  }
  for(let i=-1;i<=1;i++){
    const w=i===0?.34:.209;
    tracery.box(i*.276,.12,-.014,w,.241,.046,index%2?p.teal:p.cobalt,{rz:i*.156});
  }
  f.box(0,4.762,-.031,2.556,.155,.573,p.ironBlue);
}

function tympanum(f:Frame,left:boolean){
  for(let i=-1;i<=1;i++){
    const block=f.box(2.56*i,5.874,-.061,2.56,2.093,.838,p.brick);
    const m=f.trimOn(block);
    for(const y of [4.947,5.055,6.261])m.box(i*2.56,y,.348,2.557,.082,.182,p.brickDark);
    for(let n=0;n<6;n++)m.box(i*2.56+(n-2.5)*.417,6.38,.387,.128,.241,.177,p.dressed);
    cornice(m.at(2.56*i,6.691,.397),2.42,.58,p.cornice);
  }
  const sign=f.sign(0,5.618,.494,left?5.998:6.087,left?.98:1.101,left?'ESTUDIO':'F5 ARQUITECTOS',p.ivory,p.cobalt);
  if(left) sign.serif=true;
  else sign.brand='f5-arquitectos';
  const panel=f.trimOn(sign);
  panel.box(0,5.618,.395,6.174,1.116,.153,p.ironBlue);
  panel.box(0,5.035,.436,6.379,.077,.289,p.cornice);
  panel.box(0,6.193,.436,6.379,.084,.289,p.cornice);
  for(const s of sides)escutcheon(panel.at(s*3.411,5.623,.429),.219,p.cobalt);
  const ledge=f.box(0,6.987,.152,7.728,.337,.987,p.brickDark);
  const coping=f.trimOn(ledge);
  coping.box(0,6.956,.582,7.729,.065,.187,p.limestone);
  coping.box(0,7.112,.177,7.726,.092,1.146,p.dressed);
  coping.box(0,7.154,.187,7.728,.046,1.181,p.lead);
  railing(coping.at(0,7.186,.099),7.689,.96,40);
}

function tower(f:Frame){
  const front=f.box(0,8.472,-.228,5.963,4.104,1.341,p.brick);
  const m=f.trimOn(front);
  for(const sign of sides){
    const c=f.at(2.689*sign,0,0);
    const pil=c.box(0,8.422,-.103,.747,4.343,1.552,p.brickDark);
    const deco=c.trimOn(pil);
    pilaster(deco.at(0,6.8,.679),.692,3.546,p.dressed,true);
    plinth(deco.at(0,6.381,.673),.841,.497,p.dust);
    deco.box(0,8.557,.781,.303,2.714,.123,p.brick);
    for(const y of [7.28,9.79])deco.box(0,y,.891,.188,.188,.053,p.cobalt,{rz:Q*.5});
    for(const side of sides){
      deco.box(side*.182,8.531,.841,.069,2.792,.069,p.dust);
    }
    const crown=c.box(0,10.733,-.124,1.151,.41,1.776,p.dust);
    const trim=c.trimOn(crown);
    trim.box(0,10.963,-.116,1.173,.093,1.81,p.cornice);
    trim.box(0,11.132,-.203,.741,.332,1.002,p.brick);
    trim.box(0,11.315,-.203,.851,.102,1.202,p.cornice);
    trim.pole(0,11.457,-.203,.551,.172,p.plaster);
    trim.orb(0,11.837,-.203,.664,.664,.664,p.dressed);
    trim.pole(0,12.213,-.203,.127,.148,p.bronze);
    // Brickwork returns behind the face rise from the occupied roof.
    c.box(0,8.656,-1.906,.685,3.147,2.356,p.brick);
    c.box(0,10.228,-1.906,.802,.263,2.47,p.cornice);
    c.box(0,10.526,-1.906,.948,.334,2.525,p.brickDark);
    f.box(sign*1.372,8.497,-3.024,2.745,3.185,.189,p.brick);
    m.box(sign*1.269,8.771,-3.121,1.399,2.463,.13,p.iron);
    for(let i=0;i<14;i++)m.box(sign*1.269,7.691+i*.163,-3.211,1.299,.147,.174,p.verdigris,{rx:-.177});
  }
  for(const y of [6.448,6.542,10.238])m.box(0,y,.483,5.07,.081,.271,p.cornice);
  for(let i=-6;i<=6;i++)m.box(.352*i,10.228,.585,.157,.179,.213,p.dressed);
  const cap=f.box(0,10.546,-1.183,6.051,.26,4.146,p.brickDark);
  cornice(f.trimOn(cap).at(0,10.574,.596),6.125,.451);
  const bell=f.box(0,10.961,-1.006,4.571,.625,3.956,p.brick);
  const pediment=f.trimOn(bell);
  for(const s of sides){
    pediment.box(1.134*s,11.798,-.981,2.272,1.101,3.897,p.brick,{shape:'wedge',ry:s===1?2*Q:0});
    stroke(pediment,0,12.361,2.466*s,11.166,1.071,.175,.44,p.cornice);
    stroke(pediment,0,12.514,2.498*s,11.279,1.116,.107,.483,p.verdigris);
    stroke(pediment,0,12.557,2.451*s,11.336,-1.026,.156,3.873,p.lead);
  }
  pediment.box(0,11.076,1.057,4.756,.106,.227,p.dust);
  escutcheon(pediment.at(0,11.585,1.033),.437,p.cobalt);
  clock(f.at(0,8.412,.592),1.518);
}

/** The main elevation is a rehabilitated railway market. Each of the six
 * glass bays is made from separate door lights, a transom and a fanlight. */
export function station(f:Frame){
  for(const s of sides){
    const wing=f.at(s*7.451,0,0);
    for(let i=-1;i<=1;i++)atelierBay(wing.at(i*2.56,0,0),i+1);
    tympanum(wing,s<0);
    rainHopper(wing.at(0,7.131,.792),7.642);
    downpipe(f.at(s*11.097,0,.556),6.944,s);
    pier(f.at(s*11.721,0,0),false,s);
    pier(f.at(s*3.206,0,0),true,s);
    const jamb=f.at(s*2.704,0,.161);
    const reveal=jamb.box(0,1.603,0,.366,3.206,1.091,p.limestone);
    revealGuard(jamb,reveal,s);
    const moulding=jamb.trimOn(reveal);
    for(const y of [.137,1.087,3.042,3.17])moulding.box(0,y,.032,.448,.11,1.217,p.cornice);
    moulding.box(-s*.089,2.08,.56,.14,1.937,.137,p.cornice);
    moulding.box(-s*.083,.589,.59,.19,.972,.19,p.curb);
    moulding.box(s*.037,2.09,.592,.065,1.921,.106,p.dust);
  }
  archivolt(f.at(0,3.194,0));
  tower(f);
}
