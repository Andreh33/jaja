import { Frame, Q, p, sides, type Paint } from './kit';
import { stay } from './clinker';
import { hullPoint, offset } from './lines';
const rope:Paint=['cloth','#a5865a'];
const white:Paint=['cloth','#ecddbe'];
const dark:Paint=['steel','#443729'];
const red:Paint=['rubber','#cf4930'];
const paint:Paint=['steel','#b25438'];

function lifering(f:Frame,index:number){
  const ring=f.box(0,0,0,.926,.926,.163,index?red:paint,{shape:'lifering',map:'tela'});
  const throwLine=f.trimOn(ring,'near');
  for(let i=0;i<4;i++){
    const a=Q*i+.692;
    const c=Math.cos(a),s=Math.sin(a);
    const strap=throwLine.box(c*.333,s*.333,0,.18,.107,.177,white,{shape:'seat',rz:a});
    strap.map='tela';
    throwLine.pole(.394*c,.394*s,0,.024,.153,white,{rz:a-Q});
  }
  const rack=f.trimOn(ring);
  rack.box(0,.271,-.099,.203,.146,.167,p.ironBlue);
  rack.box(0,-.268,-.099,.203,.146,.167,p.ironBlue);
  rack.box(0,0,-.167,.067,.841,.051,p.zinc);
}

function windlass(f:Frame){
  const base=f.box(0,3.239,5.083,1.147,.162,.797,p.ironBlue,{shape:'seat'});
  const bracket=f.trimOn(base);
  for(const s of sides){
    bracket.box(s*.447,3.414,5.092,.078,.307,.483,dark,{shape:'seat'});
    bracket.pole(.448*s,3.565,5.083,.473,.088,p.brass,{rz:Q});
    bracket.pole(.479*s,3.565,5.083,.339,.099,p.zinc,{rz:Q});
    bracket.pole(.533*s,3.565,5.083,.139,.118,dark,{rz:Q});
    for(let i=0;i<6;i++)bracket.pole(.537*s,3.565+.132*Math.cos(i*Q*2/3),5.083+.132*Math.sin(i*Q*2/3),.042,.037,p.brass,{rz:Q});
  }
  f.pole(0,3.565,5.083,.297,.803,p.ironBlue,{rz:Q});
  bracket.pole(0,3.565,5.083,.345,.359,rope,{shape:'chafe',rz:Q});
  bracket.box(0,3.336,6.247,.054,.072,2.081,rope,{rx:.122});
  const hood=f.box(0,3.201,7.166,.312,.093,.611,p.ironBlue);
  const a=f.trimOn(hood,'near');
  for(const s of sides)a.box(.113*s,3.274,7.141,.053,.131,.592,p.zinc);
  a.pole(0,3.301,7.224,.156,.218,p.brass,{rz:Q});
  f.box(0,3.214,4.173,.836,.117,.984,p.walnut);
  const skylight=f.box(0,3.283,4.173,.735,.046,.836,p.sea,{opaque:true});
  for(const s of sides)f.trimOn(skylight).box(.299*s,3.333,4.173,.041,.046,.679,p.nickel);
}

function fender(f:Frame,sign:number,z:number){
  const {x}=offset(z);
  const drop=f.at(sign*(x+.152),0,z,sign);
  const wrap=drop.pole(0,2.843,0,.221,.617,p.ivory,{shape:'seat',map:'esmalte'});
  const ends=drop.trimOn(wrap,'near');
  for(const k of sides){
    ends.orb(0,2.843+k*.292,0,.221,.219,.221,p.ivory);
    ends.pole(0,2.843+k*.271,0,.226,.069,p.cobalt);
    ends.pole(0,2.843+k*.372,0,.096,.092,p.petrol);
    ends.box(0,2.843+k*.422,0,.069,.069,.021,p.rubber,{shape:'mooringRing'});
  }
  stay(ends,[0,3.237,0],[.037,3.976,-.161],.021,white);
  stay(ends,[0,3.237,0],[-.066,3.967,-.161],.021,white);
  ends.pole(0,4.016,-.182,.096,.098,white,{shape:'chafe',rz:Q});
}

function hawsehole(f:Frame,side:number,z:number,i:number){
  const [x,y]=hullPoint(z,.71);
  const window=f.at(x*side,y,z,side);
  const plate=window.pole(0,0,.024,.326,.079,p.bronzeDark,{rx:Q});
  const bolts=window.trimOn(plate,'near');
  bolts.pole(0,0,.063,.267,.062,p.brass,{rx:Q});
  bolts.pole(0,0,.086,.216,.037,p.ironBlue,{rx:Q});
  bolts.pole(0,0,.106,.183,.017,i%2?p.sea:p.glass,{opaque:true,rx:Q});
  for(let j=0;j<7;j++){
    const a=j*2*Math.PI/7;
    bolts.pole(Math.sin(a)*.144,Math.cos(a)*.144,.063,.027,.023,p.zinc,{rx:Q});
  }
  bolts.box(0,-.219,-.002,.137,.157,.007,['wood','#5c4127'],{shape:'dripTrail',rx:-.211});
}

function stanchion(f:Frame){
  const post=f.pole(0,.089,0,.083,.167,p.zinc);
  const pin=f.trimOn(post,'near');
  pin.pole(0,.173,0,.079,.274,p.bronzeDark,{rx:Q});
  pin.pole(0,.039,0,.204,.059,p.ironBlue);
  pin.box(0,.113,.011,.107,.079,.128,rope,{shape:'chafe'});
}

export function deckHardware(f:Frame,boarding:boolean){
  windlass(f);
  lifering(f.at(1.018,3.638,-6.223,2),1);
  lifering(f.at(-2.656,3.646,1.038,-1),0);
  for(const side of sides){
    for(const z of [-4.864,3.033])fender(f,side,z);
    if(!boarding||side<0)fender(f,side,-.539);
    for(const [i,z] of [-3.911,-2.712,-1.511,.831,1.992].entries()){
      if(boarding&&side>0&&z>.1)continue;
      hawsehole(f,side,z,i);
    }
    for(const z of [-5.289,2.908])stanchion(f.at(side*2.159,3.167,z));
    const post=f.pole(side*1.912,3.395,-4.731,.213,.477,p.zinc);
    const drum=f.trimOn(post,'near');
    drum.pole(side*1.912,3.287,-4.731,.34,.231,p.timber,{shape:'turning'});
    drum.pole(side*1.912,3.49,-4.731,.361,.188,rope,{shape:'chafe'});
    drum.pole(side*1.912,3.673,-4.731,.331,.089,p.bronzeDark);
    drum.box(side*1.866,3.748,-4.731,.496,.046,.079,p.zinc);
    drum.pole(side*1.626,3.829,-4.731,.083,.191,p.walnut);
    drum.box(side*1.282,3.211,-4.928,.791,.076,.731,rope,{shape:'ropeCoil'});
    // Tension strap to the oak cradle. Keep the port-side gangway clear.
    for(const z of [-3.614,3.614]){
      const {x}=offset(z);
      const bolt=f.pole(side*2.831,.756,z,.161,.184,paint);
      const belay=f.trimOn(bolt,'near');
      belay.pole(side*2.831,.857,z,.233,.044,p.ironBlue);
      belay.box(side*2.831,.943,z,.198,.237,.066,p.zinc,{shape:'mooringRing'});
      stay(belay,[side*2.831,.987,z],[side*(x+.051),3.327,z-.139],.041,rope,true);
      stay(belay,[side*2.831,.987,z],[side*(x+.058),3.323,z+.162],.038,rope,true);
      belay.pole(side*(x+.062),3.346,z,.129,.428,rope,{shape:'chafe',rx:Q});
    }
  }
}
