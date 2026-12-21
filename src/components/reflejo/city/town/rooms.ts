import { Frame, Q, p, sides, type Paint } from '../kit';
import { first, storey, wing, sideDoor, portal, tablet, alabaster, breccia,
  copper, biscuit, maroon, pale, ink, gilt, walnut } from './layout';

const paper:Paint=['cloth','#ede7d2'];
const jade:Paint=['tile','#317671'];
const white:Paint=['wood','#ffffff'];
const olive:Paint=['cloth','#5f6b55'];
const lacquer:Paint=['wood','#714531'];

function desk(f:Frame,left:boolean,modern:boolean) {
  const block=f.box(0,.388,0,2.1,.776,.832,walnut,{shape:'pedestal',map:'roble'});
  const top=f.trimOn(block,'near');
  top.box(-.061,.781,-.061,1.022,.018,.591,olive,{shape:'ashlar',map:'tela'});
  const side=left?-1:1;
  for(let i=0;i<4;i++){
    top.box(.726*side,.802+.052*i,.037,.394,.049,.529,i%2?paper:maroon,{ry:i*.074-.151,map:'tela',shape:'ashlar'});
    top.box(.728*side,.802+.052*i,.039,.398,.033,.531,paper,{ry:i*.074-.151,map:'tela'});
  }
  top.box(-.228,.811,-.067,.36,.028,.398,paper,{ry:-.078,map:'tela',shape:'ashlar'});
  for(let i=0;i<5;i++)top.box(-.227,.828,-.203+i*.038,.271,.004,.008,ink,{ry:-.078});
  top.pole(.125,.813,-.039,.021,.236,p.walnut,{rz:Q-.048});
  if(modern){
    top.box(-.187,1.177,.194,.896,.533,.094,p.steel,{shape:'ashlar'});
    top.box(-.187,1.174,.141,.825,.478,.019,p.sea,{opaque:true});
    top.box(-.187,1.009,.251,.084,.386,.092,ink);
    top.box(-.187,.808,.192,.317,.057,.244,p.steel,{shape:'ashlar'});
    top.box(.188,.831,-.102,.304,.041,.203,p.steel,{shape:'ashlar'});
    for(let i=0;i<4;i++)top.box(.188,.854,-.181+i*.053,.268,.012,.034,p.slate);
  }else{
    const base=top.at(-side*.799,.771,.138);
    base.pole(0,.084,0,.203,.177,gilt,{shape:'doric'});
    base.pole(0,.241,0,.041,.316,gilt);
    base.orb(0,.454,-.033,.365,.193,.227,copper);
    base.orb(0,.412,-.037,.328,.169,.196,p.light);
    base.pole(0,.54,-.037,.061,.071,gilt);
  }
  const chair=f.box(side*.113,.237,-.943,.584,.476,.53,lacquer,{shape:'deskChair',map:'roble'});
  const k=f.trimOn(chair,'medium');
  k.box(side*.113,.474,-.899,.538,.094,.489,olive,{map:'tela',shape:'seat'});
  const back=f.box(side*.113,.671,-1.18,.568,.571,.096,lacquer,{map:'roble',shape:'ashlar',rx:-.076});
  f.trimOn(back,'medium').box(side*.113,.776,-1.121,.496,.282,.076,olive,{map:'tela',shape:'seat'});
}

function records(f:Frame,w:number,books:boolean,sequence:number){
  const block=f.box(0,1.592,-.232,w,3.187,.418,walnut,{map:'roble'});
  const mould=f.trimOn(block,'medium');
  mould.box(0,.182,.047,w,.343,.193,lacquer,{shape:'ashlar',map:'roble'});
  mould.box(0,3.169,-.022,w+.079,.268,.512,p.oak,{shape:'moulding',map:'roble'});
  for(const x of [-.485,0,.485]){
    mould.box(w*x,1.585,.067,.067,3.172,.266,lacquer,{map:'roble',shape:'ashlar'});
    mould.box(w*x,1.547,.21,.023,2.671,.039,gilt);
  }
  for(let i=0;i<6;i++) {
    const bottom=.361+i*.444;
    const shelf=f.box(0,bottom,.091,w-.157,.052,.283,lacquer,{map:'roble'});
    const t=f.trimOn(shelf,'near');
    for(const s of sides){
      const offset=s*w*.246;
      if(books&&(sequence+i+s)%4!==0){
        t.box(offset,bottom+.209,.129,w*.432,.376,.239,white,{map:'tela',shape:'stacks',ry:0});
      }else {
        t.box(offset,bottom+.207,.129,w*.439,.361,.244,(sequence+i)%4===0?p.ochre:p.dust,{shape:'ashlar',map:'tela'});
        t.box(offset,bottom+.207,.26,w*.293,.117,.037,paper,{shape:'ashlar',map:'tela'});
        t.box(offset,bottom+.216,.288,w*.083,.028,.021,ink);
        t.box(offset,bottom+.112,.283,w*.042,.038,.034,gilt);
      }
    }
  }
}

function partition(f:Frame,colour:Paint){
  for(const s of sides){
    const c=f.at(7.06*s,0,0);
    const block=c.box(0,2.638,0,9.428,5.291,.383,colour);
    const m=c.trimOn(block,'medium');
    for(const d of sides){
      const side=m.at(0,0,0,d===1?0:2);
      side.box(0,.772,.184,9.427,1.578,.147,maroon,{map:'azulejo'});
      side.box(0,1.549,.25,9.429,.088,.197,walnut,{map:'roble'});
      side.box(0,4.836,.213,9.426,.512,.328,biscuit,{map:'losa',shape:'moulding'});
      for(let j=-1;j<=1;j++){
        side.box(j*2.913,3.066,.169,2.839,2.379,.171,alabaster,{shape:'plaque',map:'losa'});
        side.box(j*2.913,3.064,.229,2.517,2.12,.154,colour,{map:'cal',shape:'ashlar'});
      }
    }
  }
  portal(f.at(0,3.112,0),4.699,2.143,.387,pale);
  for(const s of sides){
    const edge=f.at(2.411*s,0,0);
    const jamb=edge.box(0,1.561,0,.318,3.123,.55,breccia,{map:'losa'});
    const t=edge.trimOn(jamb,'medium');
    t.box(0,.352,0,.427,.696,.623,alabaster,{shape:'ashlar',map:'losa'});
    t.box(0,3.023,.053,.556,.181,.688,biscuit,{shape:'moulding',map:'losa'});
  }
}

function pendant(f:Frame) {
  const stick=f.pole(0,4.569,0,.058,1.567,p.bronzeDark);
  const a=f.trimOn(stick,'medium');
  a.pole(0,5.176,0,.549,.219,gilt,{shape:'casting'});
  a.pole(0,3.963,0,.546,.357,copper,{shape:'cloche'});
  f.orb(0,3.769,0,.487,.571,.493,p.light);
}

function model(f:Frame,store:number){
  // Planning room model in wood and porcelain on a brass-rimmed table. A
  // smaller version of the lantern is the visual key to the street plan.
  const table=f.box(0,.407,0,3.622,.81,2.663,p.walnut,{shape:'ashlar',map:'roble'});
  const base=f.trimOn(table,'medium');
  base.box(0,.833,0,3.818,.146,2.819,gilt,{shape:'seat'});
  base.box(0,.912,0,3.712,.071,2.691,alabaster,{map:'plaza',shape:'ashlar'});
  for(const s of sides){
    base.box(0,.966,.873*s,3.672,.032,.278,p.slate,{map:'losa'});
    base.box(1.322*s,.964,0,.312,.034,2.672,p.slate,{map:'losa'});
    for(let n=0;n<6;n++){
      base.box((n-2.5)*.371,.971,.873*s,.132,.013,.028,p.cornice);
    }
    for(const z of [-.439,0,.439])base.orb(1.003*s,1.06,z,.181,.239,.181,p.leaf);
  }
  const city=f.box(0,1.148,0,1.75,.413,.952,p.sand,{map:'cal'});
  const roofs=f.trimOn(city,'near');
  for(const s of sides){
    roofs.box(s*.683,1.441,.278,.331,.274,.399,p.chalk,{map:'cal'});
    roofs.box(s*.683,1.564,.278,.411,.421,.411,copper,{shape:'dome'});
  }
  if(store!==2){
    roofs.pole(0,1.362,.219,.498,.324,p.sand);
    roofs.box(0,1.503,.219,.515,.584,.515,jade,{shape:'dome'});
    roofs.pole(0,1.824,.218,.133,.216,gilt);
  }else for(let i=-1;i<=1;i++){
    const h=.116*(i+3);
    roofs.box(i*.33,1.359+h*.5,0,.289,h,.491,p.chalk);
  }
  for(let i=-4;i<=4;i++)roofs.box(.173*i,1.157,.489,.097,.241,.044,ink);
}

function conservatory(f:Frame){
  const pot=f.box(0,.464,0,.973,.927,.968,p.cream,{map:'losa',shape:'urnPot'});
  const dirt=f.trimOn(pot,'near');
  dirt.pole(0,.811,0,.697,.043,p.timber,{map:'corcho'});
  f.orb(0,1.313,0,1.422,1.661,1.348,p.leaf,{foliage:'pot'});
}

function officeLight(f:Frame,store:number,west:boolean){
  if(store===2&&!west){
    model(f.at(0,0,-1),store);
  }else {
    for(const s of sides)desk(f.at(s*2.789,0,.81,2),s===1,store===1);
    for(const s of sides)records(f.at(s*2.822,0,-4.729),3.181,west,store+(s===1?7:3));
  }
  pendant(f);
}

export function rooms(f:Frame){
  for(const s of sides){
    const x=(wing+11.72)*s;
    for(let level=0;level<3;level++){
      const origin=f.at(x,first+level*storey,0);
      const colour=s>0?p.cream:p.plaster;
      partition(origin.at(0,0,-14.169),colour);
      partition(origin.at(0,0,-30.881),colour);
      for(const sign of sides){
        const suite=origin.at(5.849*sign,0,-8.768);
        officeLight(suite,level,s<0);
        if(level===0)conservatory(suite.at(4.361*sign,0,3.715));
      }
      if(level===0){
        tablet(origin.at(0,4.094,-14.531,2),3.329,.536,s>0?'URBANISMO':'SECRETARÍA');
        tablet(origin.at(0,4.096,-30.585),3.547,.56,s>0?'ARCHIVO':'BIBLIOTECA');
      }
      pendant(origin.at(0,0,sideDoor));
      for(const d of sides){
        const rear=origin.at(d*8.435,0,-38.029);
        pendant(rear);
        for(let i=0;i<2;i++)records(rear.at(0,0,-2.712+i*4.62,i?0:2),4.633,s<0,level*3+i+d);
        const info=origin.at(d*4.866,0,-17.722);
        if(level!==1&&d===1)model(info,level);
        else desk(info,s===d,true);
        const reception=origin.at(d*4.841,0,-27.099,2);
        desk(reception,d===1,level===1);
        if(level!==2)conservatory(reception.at(d*1.786,0,-.663));
      }
      if(level===1){
        const hearth=origin.at(0,0,-26.424);
        const table=hearth.box(0,.41,0,2.566,.82,1.654,p.sand,{map:'losa',shape:'ashlar'});
        hearth.trimOn(table,'medium').box(0,.814,0,2.716,.125,1.796,gilt,{shape:'seat'});
        for(let i=-1;i<=1;i++){
          hearth.box(i*.743,1.459,0,.636,1.156,.578,['tile','#ffffff'],{map:'azulejo',shape:'amphora'});
        }
      }
    }
    for(const z of [-7.641,-18.561,-29.824,-40.866]){
      const ornament=f.at(s*18.349,first+storey*3,z);
      conservatory(ornament);
    }
  }
  tablet(f.at(-14+.431,first+4.021,sideDoor,1),3.31,.482,'REGISTRO');
  tablet(f.at(14-.431,first+4.021,sideDoor,-1),3.31,.482,'PROYECTOS');
}
