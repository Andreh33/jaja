import { Frame, Q, p, sides, type Paint } from '../kit';
import { tablet, alabaster, breccia, gilt, copper, biscuit, maroon, pale } from '../town/layout';
import { orangeTree } from '../streets';
import { avenueLight } from './roads';

const tau=4*Q;
const ivory:Paint=['stone','#ded2b7'];
const Siena:Paint=['brick','#a35c41'];
const umber:Paint=['wood','#573d2c'];
const white:Paint=['wood','#ffffff'];
const stoneware:Paint=['tile','#486558'];
const enamel:Paint=['tile','#f0eadc'];
const dark:Paint=['steel','#253332'];
const plum:Paint=['cloth','#7e2834'];
const sheet:Paint=['cloth','#ded7bc'];
const height=5.627;
const r=12.442;
const count=20;
const angle=tau/count;
const step=Math.tan(angle/2);
const depth=5.982;
const body=r+depth;
const upper=9.889;
const index=[0,5,10,15];

function radial(f:Frame,radius:number,a:number,y:number){
  return f.at(Math.sin(a)*radius,y,Math.cos(a)*radius);
}

function spinner(f:Frame){
  const plinth=f.pole(0,.176,0,5.723,.352,ivory,{shape:'disc',map:'losa'});
  const base=f.trimOn(plinth,'medium');
  base.pole(0,.212,0,5.912,.084,breccia,{shape:'disc',map:'granito'});
  base.pole(0,.387,0,4.608,.122,p.ochre,{shape:'disc',map:'losa'});
  base.box(0,.461,0,4.108,4.108,.071,['steel','#ffffff'],{rx:-Q,shape:'rose',map:'bronce'});
  f.pole(0,1.076,0,1.742,1.528,breccia,{shape:'doric',map:'losa'});
  const spine=f.pole(0,2.273,0,.309,3.862,dark,{shape:'casting'});
  const t=f.trimOn(spine,'medium');
  t.pole(0,4.301,0,.223,.521,gilt,{shape:'turning'});
  // The colophon folds on a brass pin. The four leaves share the spindle
  // but remain four shootable objects. The turning axis is above eye level.
  for(let i=0;i<4;i++){
    const a=Q*i;
    const spread=radial(f,.991,a,3.039);
    const group=i%2?'atlas-impar':'atlas-par';
    const book=spread.box(0,0,0,.327,2.299,2.085,i%2?plum:stoneware,{ry:a,shape:'ledger',group,map:'roble'});
    f.animate(book,0,3.035,0,'y',.354);
    const page=spread.box(0,0,0,.242,2.111,1.943,sheet,{ry:a,shape:'folio',group,map:'tela'});
    f.animate(page,0,3.035,0,'y',.354);
  }
  const cap=f.pole(0,4.616,0,.546,.671,gilt,{shape:'turning'});
  f.trimOn(cap,'medium').orb(0,5.016,0,.294,.311,.294,gilt);
}

function cabinets(f:Frame,a:number,width:number,level:number,i:number){
  const h=level===0?3.469:2.683;
  const panel=f.box(0,h*.5,0,width,h,.348,umber,{ry:a,map:'roble'});
  const t=f.trimOn(panel,'medium');
  t.box(0,.248,0,width,.47,.497,p.walnut,{ry:a,shape:'ashlar',map:'roble'});
  t.box(0,h-.107,0,width+.046,.293,.516,p.oak,{ry:a,shape:'moulding',map:'roble'});
  const c=Math.cos(a),s=Math.sin(a);
  for(const x of [-.47,0,.47]){
    t.box(x*width*c,h*.53,-x*width*s,.109,h*.94,.58,p.oak,{ry:a,shape:'ashlar',map:'roble'});
  }
  // Alternate shelves carry folios and binders, indicated by embossed
  // labels rather than an illegible texture crammed full of titles.
  const n=level===0?7:5,dy=(h-.621)/n;
  for(let k=0;k<n;k++){
    const y=.481+(k+.5)*dy;
    const pigment=(k+i)%3===0?sheet:white;
    const books=f.box(.232*s,y,.232*c,width*.872,dy*.959,.257,pigment,{ry:a,map:'tela',shape:'stacks'});
    const ledge=f.trimOn(books,'near');
    ledge.box(.192*s,y-dy*.48,.192*c,width*.923,.039,.384,p.oak,{ry:a,map:'roble'});
  }
}

function bay(f:Frame,i:number){
  const a=i*angle,c=Math.cos(a),s=Math.sin(a);
  const pierAngle=a+angle*.5;
  const spring=2.932,top=height-.41;
  const center=radial(f,r,a,0);
  const outer=radial(f,body,a,0);
  const w=r*2*step,backWidth=body*2*step;
  const shaft=radial(f,r/Math.cos(angle*.5),pierAngle,0);
  const base=shaft.pole(0,.616,0,1.026,1.221,breccia,{map:'granito',shape:'doric'});
  shaft.trimOn(base,'medium').pole(0,.649,0,.936,.078,stoneware);
  shaft.pole(0,2.036,0,.691,2.114,p.cream,{map:'losa',shape:'pulvinus'});
  const capital=shaft.pole(0,spring,0,1.043,.613,biscuit,{map:'losa',shape:'acanthus'});
  shaft.trimOn(capital,'medium').box(0,spring+.124,0,1.13,.195,1.01,alabaster,{ry:pierAngle,map:'losa',shape:'ashlar'});
  for(const sign of sides){
    const dx=w*.25*sign,x=dx*c,z=-dx*s;
    const facing=a+(sign===1?0:2*Q);
    const vault=center.box(x,(top+spring)*.5,z,w*.5+.011,top-spring,.694,Siena,{ry:facing,shape:'spandrel',map:'ladrillo'});
    const mould=center.trimOn(vault,'medium');
    mould.box(x,.5*(top+spring)-.041,z,w*.515,top-spring-.096,.792,ivory,{ry:facing,shape:'voussoir',map:'losa'});
    mould.box(x-.183*s,.5*(top+spring)-.033,z-.183*c,w*.507,top-spring-.151,.558,maroon,{ry:facing,shape:'voussoir',map:'ladrillo'});
  }
  const gallery=radial(f,r+depth*.5,a,0);
  const landing=gallery.box(0,height-.238,0,backWidth,.473,depth+.508,ivory,{ry:a+2*Q,shape:'ringStone',map:'plaza'});
  const soffit=gallery.trimOn(landing,'medium');
  soffit.box(0,height-.479,0,w+.123,.159,depth-.067,pale,{ry:a,shape:'caisson',map:'losa'});
  const baluster=center.box(0,height+.484,0,w+.011,.981,.323,breccia,{ry:a,shape:'balustrade',map:'losa'});
  const rail=center.trimOn(baluster,'medium');
  rail.box(0,height+1.019,0,w,.131,.4,p.cornice,{ry:a,shape:'ashlar',map:'losa'});
  rail.box(-.311*s,height-.213,-.311*c,w+.023,.369,.314,breccia,{ry:a,shape:'ashlar',map:'losa'});
  rail.box(-.481*s,height-.208,-.481*c,w+.001,.241,.015,enamel,{ry:a+2*Q,shape:'cenefa',map:'esmalte'});
  const stem=shaft.pole(0,height+2.041,0,.416,4.093,copper,{map:'bronce',shape:'pulvinus'});
  const clip=shaft.trimOn(stem,'medium');
  clip.pole(0,height+3.872,0,.761,.371,gilt,{shape:'acanthus'});
  clip.pole(0,height+.588,0,.716,1.231,p.cream,{shape:'doric'});
  if(index.includes(i)){
    for(const dir of sides){
      const offset=backWidth*.392*dir,x=offset*c,z=-offset*s;
      const jamb=outer.box(x,2.381,z,backWidth*.23,4.821,.868,Siena,{ry:a,map:'ladrillo'});
      outer.trimOn(jamb,'medium').box(x,.683,z,backWidth*.243,1.363,.979,breccia,{map:'granito',ry:a});
      outer.box(x,7.53,z,backWidth*.237,3.998,.714,Siena,{ry:a,map:'ladrillo'});
    }
    const cornice=outer.box(0,5.047,0,backWidth,1.241,.941,ivory,{ry:a,map:'losa'});
    const t=outer.trimOn(cornice,'medium');
    t.box(0,5.525,0,backWidth,.469,1.329,breccia,{ry:a,shape:'moulding',map:'losa'});
    t.box(0,4.557,0,backWidth,.174,.992,stoneware,{ry:a,map:'azulejo'});
    outer.box(0,9.239,0,backWidth,.727,.934,breccia,{ry:a,map:'losa'});
  }else{
    for(const floor of [0,1]){
      const high=floor?height:0,h=floor?upper-height:height;
      const wall=outer.box(0,high+.424*h,0,backWidth+.197,.848*h,.578,i%4===0?p.ochre:Siena,{ry:a,map:'ladrillo'});
      const edge=outer.trimOn(wall,'medium');
      if(floor===0)edge.box(0,.703,0,backWidth+.314,1.428,.902,breccia,{ry:a,map:'granito'});
      edge.box(.253*s,high+.437*h,.253*c,backWidth-.483,h*.596,.466,biscuit,{ry:a,map:'losa',shape:'plaque'});
      edge.box( .506*s,high+.437*h,.506*c,backWidth*.756,h*.447,.022,enamel,{ry:a,map:'esmalte',shape:'azulejos'});
      const pane=outer.box(0,high+.916*h,0,backWidth,.169*h,.119,p.glass,{ry:a,opaque:true});
      const vents=outer.trimOn(pane,'medium');
      vents.box(0,high+.911*h,0,backWidth,.175*h,.229,dark,{ry:a,shape:'grille'});
      if(!floor)vents.box(.242*s,high+.951*h,.242*c,backWidth+.128,.22,.528,biscuit,{ry:a,shape:'moulding',map:'losa'});
      if((i%3!==0||!floor)&&(i%5!==4||floor))cabinets(radial(f,body-.497,a,high),a+2*Q,4.847,floor,i);
    }
  }
  const lintel=outer.box(0,upper-.195,0,backWidth+.225,.607,.927,Siena,{map:'ladrillo',ry:a});
  const crown=outer.trimOn(lintel,'medium');
  crown.box(0,upper+.023,0,backWidth+.288,.359,1.233,ivory,{shape:'moulding',map:'losa',ry:a});
  const roof=gallery.box(0,upper+.242,0,backWidth+.413,.283,depth+.81,p.terracotta,
    {shape:'ringStone',map:'teja',ry:a+2*Q});
  const tiles=gallery.trimOn(roof,'medium');
  tiles.box(-2.951*s,upper+.163,-2.951*c,w+.136,.567,.683,umber,{ry:a,map:'roble',shape:'ashlar'});
  tiles.box(-3.299*s,upper+.158,-3.299*c,w+.076,.34,.031,enamel,{ry:a+2*Q,map:'esmalte',shape:'cenefa'});
  for(const dir of sides){
    const delta=dir*.172;
    tiles.box(c*delta,upper+.429,-s*delta,.051,.121,depth+.779,maroon,{ry:a,map:'losa'});
  }
}

function flights(f:Frame){
  for(const s of sides){
    const a=f.at(s*(body+10.171),0,0,s);
    for(let i=0;i<19;i++){
      const landing=height*(i+1)/19;
      const tread=a.box(0,landing*.5,-(i+.5)*.527,2.868,landing,.528,hardStone,{tread:height/19,map:'losa'});
      const t=a.trimOn(tread,'medium');
      t.box(0,landing-.061,-i*.527,2.888,.122,.11,ivory,{shape:'ashlar',map:'losa'});
      for(const d of sides)t.box(d*1.409,landing+.161,-(i+.5)*.527,.181,.322,.52,breccia,{map:'losa'});
    }
  }
}
const hardStone:Paint=['stone','#c9ad8e'];

export function archive(f:Frame) {
  const block=f.at(-91.667,0,-118.502);
  const surface=block.pave(0,0,63.002,45.149,p.paving,.044);
  surface.map='adoquin';
  const lines=block.trimOn(surface,'medium');
  lines.pole(0,.051,0,2*body+.39,.039,p.limestone,{shape:'disc',map:'plaza'});
  block.at(0,0,25.217).visit('archivo','Archivo del Puerto','La Vega',
    'Sigue la galería circular y busca el atlas giratorio entre las estanterías.',undefined,0,0);
  for(let i=0;i<count;i++)bay(block,i);
  spinner(block);
  flights(block);
  for(const s of sides){
    const entrance=block.at(0,0,s*body,s===1?0:2);
    tablet(entrance.at(0,4.948,.571),5.766,.737,s===1?'ARCHIVO DEL PUERTO':'DEPÓSITO');
    for(let i=0;i<3;i++){
      const tree=block.at(s*(20.498-i*4.449),0,15.982+i*1.849);
      orangeTree(tree,i===2);
    }
    for(const z of [-17.474,8.74])avenueLight(block.at(27.632*s,0,z,-s),5.541);
  }
}
