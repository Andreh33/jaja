import type { Frame } from './kit';
import { p, sides } from './kit';
import { alto as c, guard, ledge, line, pier, seedOf, span, climb } from './alto-kit';

export const crossing={west:144.4,east:202,north:-102,end:-83.137,height:10.5,span:7.2};

/** Narrower upper storey and repeated changes of masonry across an old
 * inspection gallery. The intact one-metre track is always walkable. */
function aqueduct(f:Frame,count:number,pitch:number,post:boolean,damaged:boolean){
  const reach=2.616;
  const seed=seedOf(20121+count);
  const height=crossing.height;
  for(let i=0;i<=count;i++){
    const wall=f.at(pitch*i,0,0);
    if(i<count||post){
      const base=pier(wall,1.248,2.658,3.825,i%3?p.brick:c.brick);
      const t=wall.trimOn(base,'medium');
      for(const s of sides){
        const edge=t.at(0,0,s*1.331,s===1?0:2);
        edge.box(0,1.606,.015,.661,2.713,.271,c.brick,{map:'ladrillo'});
        edge.box(0,.419,.067,.972,.798,.291,p.curb,{shape:'saltSlab'});
        edge.box(0,2.561,.138,.791,.197,.15,c.turquoise,{shape:'brickInlay'});
        edge.box(0,3.393,.014,.923,.144,.247,c.chalk,{shape:'castLedge'});
        if(i%3===0)edge.box(0,2.191,.206,.243,.492,.087,c.slate,{shape:'dripTrail'});
      }
      const pierTop=wall.box(0,5.044,0,1.252,2.449,reach,c.brick,{map:'ladrillo'});
      wall.trimOn(pierTop,'medium').box(0,5.741,0,1.289,.147,reach+.166,c.biscuit,{shape:'castLedge'});
    }
    if(i===count)break;
    const run=wall.at(pitch*.5,0,0);
    span(run.at(0,3.784,0),pitch-1.228,2.482,reach,c.brick);
    const slab=run.box(0,6.506,0,pitch,.51,reach+.109,p.brickDark,{map:'ladrillo'});
    const bracing=run.trimOn(slab,'medium');
    for(const s of sides){
      const rib=bracing.at(0,0,s*1.326,s===1?0:2);
      rib.box(0,6.681,0,pitch+.011,.232,.391,c.biscuit,{shape:'castLedge'});
      rib.box(0,6.448,.01,pitch,.091,.171,c.turquoise,{shape:'brickInlay'});
      if(i%3===1){
        const x=(seed()-.5)*pitch*.49;
        rib.box(x,6.167,.106,.61,.725,.064,c.biscuit,{shape:'saltBloom'});
      }
    }
    const half=pitch*.5;
    for(const s of sides){
      const x=half*.5*s;
      const bay=run.at(x,6.758,0);
      pier(run.at(x-half*.5,6.758,0),.646,1.87,1.937,c.brick);
      span(bay.at(0,1.692,0),half-.642,1.339,1.867,c.brick);
      run.box(x-half*.5,9.163,0,.652,1.441,1.87,c.brick,{map:'ladrillo'});
      const top=run.box(x,9.986,0,half,.21,2.167,c.biscuit);
      const trim=run.trimOn(top,'medium');
      for(const dir of sides){
        trim.box(x,10.05,dir*1.175,half,.266,.314,c.chalk,{shape:'castLedge'});
      }
      // A broken gutter to hop over beside a continuous raised coping.
      const absent=damaged&&((i===2&&s===1)||(i===5&&s===-1));
      ledge(run,x,height,.917,half,1.074,c.chalk,.427);
      const plate=ledge(run,x,height-.085,-.337,half,1.504,i%2?c.slate:p.dust,.337);
      const grain=run.trimOn(plate,'medium');
      grain.box(x,10.429,.228,half-.078,.017,.106,c.teal,{map:'azulejo'});
      if(absent){
        grain.box(x-.231,10.429,-.25,half*.481,.026,1.122,p.curb,{shape:'fissure'});
        continue;
      }
      const lintel=run.box(x,10.624,-1.207,half,.381,.34,c.brick,{map:'ladrillo'});
      run.trimOn(lintel,'medium').box(x,10.84,-1.208,half,.12,.43,c.biscuit,{shape:'coping'});
    }
    if(i===count-1&&post){
      pier(wall.at(pitch,6.758,0),.646,1.87,1.937,c.brick);
      wall.box(pitch,9.163,0,.659,1.441,1.868,c.brick);
    }
    if(!damaged || (i!==2&&i!==5&&i!==7)){
      guard(run.at(0,10.5,1.286),pitch-.11,c.deep,true);
    }
  }
}

function foretower(f:Frame) {
  const cap=ledge(f,0,10.5,0,5.1,5.421,c.biscuit,.365);
  const deck=f.trimOn(cap,'medium');
  for(let i=0;i<4;i++){
    const face=f.at(0,0,0,i);
    if(i!==3&&i!==0)guard(face.at(0,10.5,2.557),4.859);
    for(const s of sides){
      deck.at(0,0,0,i).box(s*1.946,10.038,2.306,.58,.699,.59,c.chalk,{shape:'keystone'});
    }
    face.box(0,9.637,1.973,3.942,.921,.618,c.brick,{map:'ladrillo'});
    if(i<2)continue;
    span(face.at(0,6.686,2.04),3.409,2.508,.621,c.brick);
    span(face.at(0,3.941,2.04),3.409,2.704,.621,c.brick);
  }
  for(const x of sides)for(const z of sides){
    pier(f.at(2.04*x,0,2.04*z),.695,.722,4.007,c.brick);
    f.box(x*2.04,6.827,z*2.04,.724,5.59,.78,c.brick,{map:'ladrillo'});
  }
}

export function viaduct(city:Frame){
  const {east,west,north,end}=crossing;
  const pitch=(east-west-2.55)/8;
  const f=city.at(east,0,north);
  aqueduct(city.at(west,0,north),8,pitch,true,true);
  aqueduct(f.at(0,0,2.71,3),3,(end-north-2.71)/3,true,false);
  foretower(f);
  // Access to the covered walk from both faces of the old works.
  climb(city.at(west+pitch*2,0,north-1.439,2),10.50,.124);
  climb(city.at(west+pitch*6,0,north+1.471),10.50,.121);
  const breaker=f.at(-pitch*1.5,0,0);
  breaker.sign(0,6.121,1.404,3.218,.466,'CAUCE DE LEVANTE',p.ivory,c.deep).serif=true;
  const pipe=city.at(west+pitch*.773,0,north-1.451);
  const host=pipe.pole(0,3.649,0,.173,6.455,c.copper,{map:'bronce'});
  const t=pipe.trimOn(host,'medium');
  for(let i=0;i<5;i++){
    t.pole(0,.664+i*1.379,0,.221,.115,c.deep);
    t.box(0,.664+i*1.379,.358,.048,.118,.716,p.steel);
  }
  line(t,-1.44,.187,0,.443,0,.16,c.copper);
}
