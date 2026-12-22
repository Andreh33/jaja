import type { Front, Part } from './facades';
import { thresholdOffset } from './access';
import { groundBays, randomFor } from './hogar-vanos';

const { abs, max, min, round } = Math;
const steel = 13, concrete = 1, cladding = 16, vent = 7, glass = 19, lamp = 27;
const white = 0xe9e9e3, graphite = 0x343d46, nickel = 0xa2a9ae;
const shell = [0xcac9c1,0xc0c0ba,0xb6b8b2,0xd3d1c9,0xc5c5bf];
const rail = [0x38596b,0x44615d,graphite,0x743c3a,0x677079,0x526372];
const shutters = [0xbfc4c6,0xe1e1dc,0xcfd4d9,0xa0aaa9,0x87909b,0xc8cdcf];
const sides = [-1,1];

export function warehouse(f:Front,mobile:boolean) {
  const {w,h,shellId:id,edgeId,threshold:jamb}=f;
  const montijo = id===13352 && edgeId===3;
  const puebla = id===14936 && edgeId===0;
  const lot = id??f.seed;
  const edge = w*.5;
  const inner = w-2*min(.181,w*.069);
  const seed = randomFor(f.seed+352)();
  const wall = puebla ? 0xeeeae0 : montijo ? 0xbfbcb2 : shell[lot%shell.length];
  const trim = puebla ? graphite : montijo ? 0x959b9e : rail[lot%rail.length];
  const girt = h-min(h*.289,puebla?1.52:montijo?1.12:1.04+seed*1.011);
  const parts:Part[]=[];
  function put(x:number,y:number,z:number,width:number,height:number,depth:number,colour:number,code=steel,low=.866,high=1.018){
    if(width<.003||height<.003)return;
    if(mobile&&code===steel&&depth<.14&&min(width,height)<.19)depth=0;
    parts.push({x,y,z,w:width,h:height,d:depth,colour,code,bottom:low,top:high,rz:0,rx:0,seed});
  }
  function lettering(x:number,y:number,z:number,width:number,height:number,text:string,style:'indigo'|'maroon'){
    put(x,y,z,width,height,0,white);
    parts[parts.length-1].label={text,style};
  }
  function ribbon(x:number,y:number,width:number,height:number,z:number,paint:number=nickel,n=3){
    put(x,y,z,width,height,.078,paint);
    put(x,y,z+.004,width-.11,height-.109,0,0x46525b,glass);
    for(let i=1;i<n;i++)put(x+(i/n-.5)*width,y,z+.029,.049,height-.031,.043,paint);
    put(x,y-height*.5,z+.082,width+.087,.068,.135,paint);
  }
  function downspout(x:number) {
    put(x-.033,(h-.126)*.5,.137,.129,h-.134,0,0x535356);
    put(x,(h-.128)*.5,.235,.092,h-.144,.115,nickel);
    put(x,.424,.247,.114,.832,.131,graphite);
    for(let y=.879;y<h-.21;y+=2.81)put(x,y,.251,.123,.052,.082,trim);
    put(x,h-.244,.266,.177,.212,.126,nickel);
  }
  // Prefabricated panels form a single strip behind the portal. openStore
  // cuts the live opening once, so the reveal and the damage mask agree.
  put(0,girt*.5,.047,w-.006,girt,.045,wall,concrete,.732,1.016);
  put(0,.229,.064,w-.008,.458,.026,0x9d9c97,concrete,.56,.882);
  put(0,(h+girt)*.5,.078,w-.006,h-girt,.071,montijo?wall:white,montijo?concrete:cladding,.81,.975);
  put(0,girt,.106,w-.005,.089,.073,nickel);
  const lip=parts.length;
  put(0,h-.136,.189,w-.004,.195,.184,trim);
  put(0,h-.036,.234,w-.002,.072,.301,nickel);
  for(let i=lip;i<parts.length;i++)parts[i].roof=true;
  if(w<.88)return parts;

  const joints=min(22,max(1,round(w/2.597)));
  for(let i=1;i<joints;i++){
    const x=(i/joints-.5)*w;
    put(x,girt*.5,.066,.032,girt,0,0x696964);
    if(!mobile)put(x+.026,girt*.5,.067,.017,girt,0,0xdedbd2);
  }
  const spans=min(8,max(1,round(w/(puebla?6.62:7.36))));
  const bay=w/spans;
  for(let j=0;j<=spans;j++){
    const x=(j/spans-.5)*(w-.211);
    const post=puebla||!j||j===spans;
    if(post||!montijo){
      put(x,h*.5,.129,.186,h-.172,.108,post?0x9e9d99:wall,concrete,.691,1.022);
    }
    if(j===spans||bay<2.15||montijo)continue;
    const u=(j+.5-.5*spans)*bay;
    if(puebla&&u>edge-8.8)continue;
    const y=(h+girt-.13)*.5;
    const width=min(3.84,bay*.591),height=min(.621,h-girt-.486);
    if(puebla||(j+lot)%3!==1){
      put(u,y,.123,width,height,.043,graphite);
      put(u,y,.134,width-.087,height-.097,0,0x8e9798,vent);
      put(u,y-height*.5,.183,width+.048,.033,.091,nickel);
    }else if(bay>3.74) ribbon(u,y,width,height,.149,trim);
  }
  if(w>3.36)downspout(-edge+.215);
  if(w>12.73&&!puebla)downspout(edge-.215);
  if(w<1.78)return parts;

  function sectional(x:number,width:number,top:number,k:number,z=.154,paint=trim){
    const y=.061+(top-.061)*.5, height=top-.061;
    const enamel=montijo||puebla?white:shutters[(k+lot)%shutters.length];
    const skin=montijo||puebla||((lot+k)%3!==1)?34:33;
    put(x,y,z-.015,width+.188,height+.056,z-.049,graphite);
    put(x,y,z,width-.022,height-.029,0,enamel,skin,.69,1.016);
    for(const s of sides){
      const u=x+s*(width*.5+.013);
      put(u,y,z+.081,.094,height+.008,.108,paint);
      put(u-.028*s,y,z+.086,.019,height-.034,0,graphite);
    }
    put(x,top+.036,z+.141,width+.268,.206,.211,paint);
    put(x,top-.072,z+.139,width+.201,.032,0,0x1d2126);
    put(x,.082,z+.011,width,.051,0,graphite);
    // Section rails, loop handle and rubber-framed inspection glazing.
    const sections=max(4,round(height/.596));
    const pitch=height/sections;
    for(let i=1;i<sections;i++)put(x,.061+i*pitch,z+.006,width-.073,.023,0,0x62686c);
    put(x,.557,z+.031,min(.34,width*.42),.047,.031,0x4c535b);
    if(width>2.42&&height>2.59&&skin===34){
      const n=min(6,max(2,round(width/.89)));
      const step=(width-.32)/n;
      const at=.061+(sections-1.5)*pitch;
      for(let j=0;j<n;j++){
        const u=x+(j+.5-.5*n)*step;
        put(u,at,z+.014,step*.769,.263,0,graphite);
        put(u,at,z+.021,step*.769-.072,.207,0,0x344251,glass,.711,.946);
      }
    }
    if(!mobile&&width>2.4){
      const u=x+width*.5-.271;
      put(u,1.18,z+.056,.138,.212,.062,graphite);
      put(u,1.19,z+.063,.073,.067,0,0xb55738);
      put(x,top+.248,z+.169,.477,.123,.196,graphite);
      put(x,top+.251,z+.177,.394,.071,0,0xedebe1,lamp);
    }
  }

  // Street-verified fronts. Both retain the same structural doorway and
  // loading-bay rhythm as the road and railing data.
  if(montijo){
    for(let i=0;i<3;i++)ribbon(-2.732-i*3.351,1.594,3.126,2.877,.224,0xd1d4d1,2);
    put(-5.43,4.217,.092,11.947,1.736,.038,0xd9d8d1,concrete);
    lettering(-5.431,4.504,.114,11.413,.761,'TOLDOS Y TAPICERÍA','indigo');
    lettering(-5.43,3.786,.118,2.316,.556,'de la O','maroon');
  }
  function access(x:number,width:number){
    const y=1.174;
    put(x,y,.173,width,2.287,.138,trim);
    put(x,y,.183,width-.122,2.161,0,0x939fa1,cladding);
    put(x,1.637,.197,width-.254,.774,0,graphite,glass);
    put(x-.282,1.072,.226,.159,.036,.048,nickel);
  }
  function bayAt(x:number,pitch:number,k:number,width:number) {
    if(jamb&&pitch<=3.342){
      if(pitch>1.3)ribbon(x,1.712,min(2.07,pitch-.426),1.142,.177,nickel,2);
      return;
    }
    const salt=randomFor(f.seed+k*953)();
    const top=min(girt-.422,3.189+1.655*salt,.641*h);
    if(puebla&&x>10){
      // Projecting two-storey office to the right of the vents.
      const rise=h-.248, span=min(8.37,pitch-.288);
      put(x,rise*.5,.342,span,rise,.321,0xefece7,concrete);
      for(const s of sides)put(x+s*(span*.5-.092),rise*.5,.402,.163,rise,.097,graphite);
      put(x,rise-.024,.472,span,.135,.254,graphite);
      ribbon(x,rise-1.228,span-.742,1.481,.444,graphite,5);
      sectional(x,min(width,span-.93),min(rise-2.489,4.526),k,.421,graphite);
      return;
    }
    if(montijo&&abs(x)<13){
      if(x>0){
        sectional(x,width,4.277,k,.157,0x202f63);
        put(x,5.119,.174,4.727,.948,.118,white);
        lettering(x,5.119,.206,1.869,.746,'GLS','indigo');
        access(x-width*.5-1.127,1.256);
      }
      return;
    }
    sectional(x,width,top,k);
    if(pitch>10.9&&jamb){
      const offset=width*.5+1.377;
      ribbon(x+offset,1.919,1.722,1.228,.176,trim,2);
    }
  }

  if(jamb){
    const centre=thresholdOffset(id);
    let i=0;
    groundBays(inner,jamb,centre,6.818,true,(x,pitch)=>bayAt(x,pitch,i++,min(5.773,pitch-.784)));
    const width=min(inner-.039,jamb*2+.677);
    put(centre,2.431,.391,width,.154,.356,trim);
    if(h>4.687&&width>1.63)ribbon(centre,3.177,width-.364,.773,.182,trim,2);
    if(w>3.218) {
      put(centre+jamb+.294,1.303,.198,.151,.277,.137,graphite);
      put(centre+jamb+.294,1.346,.209,.113,.113,0,nickel,vent);
    }
  }else{
    const n=max(1,min(4,round(inner/9.328)));
    const span=inner/n;
    for(let i=0;i<n;i++){
      const x=(i+.5-.5*n)*span;
      const wide=span>6.941;
      const width=min(5.773,span*(wide?.63:.817));
      if(wide)access(x-span*.348,1.17);
      bayAt(x+(wide?span*.113:0),span,i,width);
    }
  }
  return parts;
}
