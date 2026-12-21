import { Frame, Q, p, sides, type Paint } from '../kit';
import { escutcheon } from '../masonry';
import { first, storey, terrace, wing, south, span, north, portal, tablet, alabaster, breccia,
  copper, biscuit, maroon, pale, ink, gilt, walnut, porcelain } from './layout';

const white:Paint=['steel','#ffffff'];
const mahogany:Paint=['wood','#592a23'];
const cherry:Paint=['wood','#783725'];
const fabric:Paint=['cloth','#742630'];
const running:Paint=['cloth','#884235'];
const turquoise:Paint=['tile','#31685f'];
const ironwood:Paint=['wood','#ffffff'];
const cloud:Paint=['glass','#b4c7bd'];

// Lightweight barrel roof. Each glass leaf breaks independently of its
// transom, so the daylight outline and the roof walk share the same holes.
export function vault(f:Frame) {
  const x=9.83,edge=-21.214,end=north+5.372;
  const roof=f.at(0,terrace,0);
  const bay=(edge-end)/4;
  const rise=4.089,h=.73;
  const rib=(i:number)=>Math.PI*(.5-i*.1);
  const profile=(i:number)=>[x*Math.sin(rib(i)),rise*Math.cos(rib(i))];
  for(let j=0;j<4;j++) {
    const z=edge-(j+.5)*bay;
    for(let i=0;i<10;i++){
      const [x0,y0]=profile(i),[x1,y1]=profile(i+1);
      const rz=Math.atan2(y0-y1,x0-x1);
      const w=Math.hypot(y0-y1,x0-x1);
      const sill=roof.at((x0+x1)*.5,h+(y0+y1)*.5,z);
      const pane=sill.box(0,0,0,w,.119,bay,i%4===0?p.glass:cloud,{roof:true,rz});
      const copperwork=sill.trimOn(pane,'medium');
      copperwork.box((x0-x1)*.491,(y0-y1)*.491,0,.112,.166,bay-.042,copper,{rz});
      for(const s of sides)copperwork.box(0,0,s*bay*.23,w,.144,.083,ink,{rz});
    }
    for(const s of sides){
      const cornice=roof.at(s*(x+.094),.14,z,s);
      const base=cornice.box(0,.122,0,bay,1.116,1.139,pale,{map:'losa'});
      const edge=cornice.trimOn(base,'medium');
      edge.box(0,.53,.152,bay,.441,1.212,alabaster,{map:'losa',shape:'moulding'});
      edge.box(0,.321,-.491,bay,.354,.432,maroon,{map:'azulejo'});
      edge.box(0,.756,0,bay,.162,1.549,copper);
    }
  }
  for(let j=0;j<=4;j++){
    const a=roof.at(0,0,edge-j*bay);
    const rib=a.box(0,h+rise*.47,0,2*x,rise*1.096,.311,white,
      {shape:'ogive',map:'acero',solid:false});
    // Real extruded beam below each arch for support and broadside damage.
    const bottom=a.box(0,.031,0,2*x+.271,.312,.376,copper);
    const t=a.trimOn(bottom,'medium');
    for(let i=-3;i<=3;i++){
      const u=x*i/4,height=h+rise*Math.sqrt(1-(i/4)**2);
      t.pole(u,height*.5,0,.079,height,p.bronzeDark);
      t.pole(u,.172,0,.231,.131,gilt);
    }
    const flowers=a.trimOn(rib,'medium');
    flowers.box(0,h+.222,-.042,2*x,.347,.283,copper,{shape:'ashlar'});
    if(j===0||j===4){
      const end=a.at(0,0,0,j===0?0:2);
      for(let i=-4;i<=4;i++){
        const u=(i/4.5),x0=u*x;
        const height=h+rise*Math.sqrt(1-(Math.abs(i)+.341)**2/4.5**2);
        const pane=end.box(x0,height*.5,.019,2*x/9,height,.119,cloud);
        const detail=end.trimOn(pane,'medium');
        for(const s of sides)detail.box(s*x/9+x0,height*.5,.099,.108,height,.195,copper);
      }
    }
  }
  // Trusses carry the bronze lampholders, even when individual glass panes
  // have been removed from the roof. Pendants hang over the clear aisle.
  for(const z of [-26.421,-36.817])chandelier(f.at(0,terrace,z),6.236,1.754);
}

function chandelier(f:Frame,drop:number,scale:number) {
  const y=-drop;
  const chain=f.pole(0,y*.5,0,.066,drop,gilt);
  const hanger=f.trimOn(chain,'medium');
  hanger.pole(0,-.166,0,.379,.395,copper,{shape:'turning'});
  for(let i=1;i<6;i++)hanger.orb(0,y*i/6,0,.117,.198,.117,p.brass);
  const flower=f.box(0,y,0,scale*2.08,scale*2.11,scale*2.08,gilt,{shape:'vineLamp'});
  const c=f.trimOn(flower,'medium');
  c.pole(0,y-.429*scale,0,.412*scale,.627*scale,copper,{shape:'turning'});
  c.orb(0,y-.932*scale,0,.214,.248,.214,p.light);
  for(let i=0;i<8;i++){
    const a=Q*i/2,x=scale*Math.sin(a),z=scale*Math.cos(a);
    c.orb(x,y+.204*scale,z,.297*scale,.331*scale,.297*scale,p.light);
    c.pole(x,y+.006*scale,z,.339*scale,.092*scale,gilt);
    c.pole(x,y-.296*scale,z,.049*scale,.507*scale,whiteGold);
    c.orb(x,y-.624*scale,z,.104*scale,.224*scale,.104*scale,p.mirror);
  }
  f.orb(0,y-.246*scale,0,.683*scale,1.014*scale,.683*scale,p.light);
}
const whiteGold:Paint=['gold','#efd4a1'];

function corridorBay(f:Frame,span:number,open:boolean,accent:Paint){
  const high=storey-.298;
  const low=3.274;
  if(open){
    portal(f.at(0,low,0),span-.743,high-low,.523,accent);
    for(const s of sides){
      const w=f.box(s*(span-.377)*.5,high*.5,0,.385,high,.527,accent);
      const t=f.trimOn(w,'medium');
      t.box(s*(span-.377)*.5,low-.161,.048,.522,.302,.686,biscuit,{map:'losa',shape:'moulding'});
      t.box(s*(span-.377)*.5,.583,.009,.465,1.165,.634,breccia,{map:'losa',shape:'ashlar'});
    }
    return;
  }
  const sill=f.box(0,.566,0,span,1.127,.512,turquoise,{map:'azulejo'});
  const edge=f.trimOn(sill,'medium');
  edge.box(0,1.108,.014,span,.122,.683,p.oak,{map:'roble',shape:'ashlar'});
  edge.box(0,.122,.031,span,.259,.601,p.walnut);
  const clerestory=f.box(0,4.615,0,span,1.292,.548,accent,{map:'cal'});
  const t=f.trimOn(clerestory,'medium');
  t.box(0,4.507,.251,span-.524,.651,.214,biscuit,{shape:'plaque',map:'losa'});
  t.box(0,4.528,.363,span-1.189,.251,.058,copper,{shape:'ashlar'});
  for(const s of sides){
    const x=(span-.554)*.5*s;
    f.box(x,2.553,0,.554,2.862,.527,accent);
  }
  const panel=f.box(0,2.538,0,span-1.089,2.857,.101,p.glass);
  f.trimOn(panel,'medium').box(0,2.551,.027,span-1.031,2.859,.245,walnut,{shape:'grille'});
}

export function colonnade(f:Frame){
  for(const s of sides){
    for(let i=0;i<8;i++){
      const z=south-(i+.5)*span;
      for(let store=0;store<3;store++){
        const floor=f.at(wing*s,first+store*storey,z,-s);
        corridorBay(floor,span,[0,3,5,7].includes(i),store===0?p.cream:p.plaster);
        const lintel=floor.box(0,storey-.269,.336,span,.439,.537,biscuit,
          {map:'losa',shape:'moulding'});
        floor.trimOn(lintel,'medium').box(0,storey-.524,.368,span,.217,.446,gilt,{shape:'ashlar'});
      }
    }
    const ring=f.at(0,first,0);
    for(const z of [-8.729,-14.217,-19.728,-25.241,-30.828,-36.284,-41.819]){
      const pillar=ring.at(s*wing,0,z,-s);
      for(let store=0;store<3;store++){
        const face=pillar.at(0,store*storey,0);
        const trunk=face.box(0,2.621,.177,.487,5.264,.561,alabaster,{map:'losa',shape:'ashlar'});
        const c=face.trimOn(trunk,'medium');
        c.box(0,.651,.144,.547,1.291,.772,breccia,{map:'granito',shape:'ashlar'});
        c.box(0,1.329,.197,.582,.207,.762,p.cornice,{map:'losa',shape:'moulding'});
        c.box(0,4.727,.168,.635,.534,.752,biscuit,{map:'losa',shape:'moulding'});
        c.pole(0,2.949,.512,.227,3.257,p.cornice,{shape:'pulvinus',map:'losa'});
      }
    }
  }
}

function delegate(f:Frame,x:number,z:number,yaw:number,number:number){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const seat=f.box(x,.525,z,.69,1.05,.676,ironwood,{shape:'velvetSeat',ry:yaw,map:'roble'});
  const trim=f.trimOn(seat,'near');
  trim.box(x-.327*s,.823,z-.327*c,.29,.145,.041,gilt,{shape:'ashlar',ry:yaw});
  const reach=.817,dx=x+reach*s,dz=z+reach*c;
  const desk=f.box(dx,.767,dz,.995,.135,.535,mahogany,{shape:'ashlar',map:'roble',ry:yaw});
  const t=f.trimOn(desk,'medium');
  t.box(dx+s*.224,.421,dz+c*.224,.978,.736,.094,cherry,{map:'roble',ry:yaw});
  t.box(dx+s*.278,.437,dz+c*.278,.764,.447,.063,mahogany,{shape:'plaque',map:'roble',ry:yaw});
  t.box(dx,.846,dz,.669,.025,.366,number%5?ink:p.paper,{ry:yaw,shape:'ashlar'});
  t.box(dx-.273*c,.872,dz+.273*s,.169,.028,.113,gilt,{shape:'ashlar',ry:yaw});
  t.pole(dx-.26*c,.999,dz+.26*s,.026,.267,p.ironBlue);
  t.orb(dx-.26*c,1.152,dz+.26*s,.059,.095,.059,p.iron);
  // One side support holds the top. Breaking it knocks the whole bench free.
  f.box(dx+s*.194,.377,dz+c*.194,.953,.759,.093,walnut,{ry:yaw,map:'roble'});
}

function dais(f:Frame){
  for(const [w,y,d,z] of [[11.883,.178,4.024,-.911],[10.682,.355,3.427,-1.127],[9.414,.533,2.92,-1.389]]){
    const block=f.box(0,y*.5,z,w,y,d,mahogany,{map:'roble',tread:.178});
    const edge=f.trimOn(block,'medium');
    edge.box(0,y-.035,z+d*.5,w,.034,.079,gilt);
    edge.box(0,y+.004,z,w-.336,.011,d-.197,running,{map:'tela'});
  }
  const table=f.at(0,.533,-1.258);
  for(let i=-2;i<=2;i++)delegate(table,i*1.372,-.47,0,i);
  const back=f.box(0,2.778,-3.009,11.38,5.431,.611,mahogany,{map:'roble'});
  const fillet=f.trimOn(back,'medium');
  for(const h of [.353,1.347,5.111]){
    fillet.box(0,h,-2.681,11.567,.166,.296,walnut,{map:'roble',shape:'moulding'});
    fillet.box(0,h-.039,-2.521,11.553,.035,.044,gilt);
  }
  for(let i=-4;i<=4;i++){
    const x=i*1.241;
    fillet.box(x,3.189,-2.731,1.151,3.426,.152,cherry,{map:'roble',shape:'plaque'});
    fillet.box(x,3.173,-2.628,.896,3.124,.068,walnut,{map:'roble',shape:'ashlar'});
  }
  const medal=f.pole(0,3.688,-2.484,2.198,.288,p.cornice,{shape:'disc',rx:Q});
  escutcheon(f.trimOn(medal,'medium').at(0,3.684,-2.326),.974,copper);
  tablet(f.at(0,2.008,-2.449),4.903,.474,'SALÓN DE PLENOS');
  for(const s of sides){
    const standard=f.at(4.622*s,.531,-1.812);
    const post=standard.pole(0,2.081,0,.08,4.188,gilt);
    const t=standard.trimOn(post,'medium');
    t.pole(0,.074,0,.638,.146,breccia);
    t.pole(0,4.319,0,.197,.391,gilt,{shape:'turning'});
    for(const [i,tone] of [[0,s>0?copper:fabric],[1,s>0?porcelain:p.yellow],[2,s>0?ink:fabric]] as const){
      t.box(-s*.443,3.545-i*.382,0,.961,.383,.23,tone,{shape:'hemmedFlag',map:'tela'});
    }
  }
}

export function forum(f:Frame) {
  const hall=f.at(0,first,-38.064);
  dais(hall);
  for(let row=0;row<3;row++){
    const n=3+row;
    const r=6.224+row*2.212;
    for(const s of sides)for(let j=0;j<n;j++){
      const angle=s*(1.021+j*1.224)/r;
      const x=r*Math.sin(angle),z=r*Math.cos(angle);
      delegate(hall,x,z,2*Q+angle,j+row*2);
    }
  }
  // Painted processional carpet leaves the side aisles and the path directly
  // behind the dais free for through traffic.
  const path=hall.box(0,.009,9.296,1.464,.018,16.321,fabric,{map:'tela',solid:false});
  const edge=hall.trimOn(path,'medium');
  for(const s of sides)edge.box(s*.639,.021,9.297,.043,.011,16.311,gilt);
  for(const i of [0,1,2,3]){
    for(const s of sides){
      const section=f.at(s*10.302,first,-23.522-i*5.835,-s);
      const curtain=section.box(0,3.612,.071,.981,6.063,.373,fabric,{shape:'hemmedFlag',map:'tela'});
      const trim=section.trimOn(curtain,'medium');
      trim.box(0,6.584,.03,1.114,.203,.391,maroon,{map:'azulejo',shape:'ashlar'});
      trim.box(0,.66,.097,.996,.181,.482,gilt,{shape:'ashlar'});
    }
  }
}
