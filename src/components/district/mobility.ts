import type { Group } from 'three';
import { Workshop, black, paper } from './studio';
import { Joinery, chrome, charcoal } from './interiors-shared';
import { inviteMonkey } from './dancing-monkey';
import { mural } from './surfaces';

const {PI,sin,cos}=Math;
const iron='#475358', dark='#141618', rubber='#222125', brake='#c32d22';

function electric(s:Workshop,parent:Group,warm:boolean) {
  const c=new Joinery(s,'scooter/'+warm);
  const tone=warm?'#ee622d':'#4e8ebb';
  const base=s.group(parent);
  const wheel=.139;
  function brakeLines(x:number,side:number){
    const zz=side*.067;
    c.trim([x,wheel,zz],.067,.006,chrome);
    c.pipe([x,wheel,zz],.054,.004,'#7f7973',c.brass,[PI/2,0,0]);
    for(let i=0;i<11;i++){
      const a=i/11*2*PI;
      c.pipe([x+.048*cos(a),wheel+.048*sin(a),zz+.009*side],.005,.014,black,c.matte,[PI/2,0,0],1,6);
    }
    c.block([x+.036,.176,zz*1.04],[.06,.029,.024],brake,c.matte,.004,[0,0,-.644]);
  }
  for(const d of [-1,1]){
    const x=d*.495;
    c.trim([x,wheel,0],.106,.033,rubber,c.matte);
    for(let j=-2;j<=2;j++){
      const radius=.133-.004*Math.abs(j);
      c.trim([x,wheel,.012*j],radius,.004,'#333339',c.matte);
    }
    for(let n=0;n<27;n++){
      const a=n*PI*2/27;
      c.block([x+.135*sin(a),wheel+.135*cos(a),0],[.008,.007,.047],rubber,c.matte,0,[0,0,-a]);
    }
    c.pipe([x,wheel,0],.089,.065,iron,c.brass,[PI/2,0,0],1,24);
    for(const side of [-1,1]){
      const zz=side*.04;
      c.trim([x,wheel,zz],.081,.006,tone);
      for(let n=0;n<9;n++){
        const a=n*PI*2/9;
        c.block([x,wheel,zz],[.007,.142,.004],chrome,c.brass,0,[0,0,a]);
      }
      c.pipe([x,wheel,zz],.024,.083,chrome,c.brass,[PI/2,0,0]);
      brakeLines(x,side);
    }
  }
  c.block([0,.146,0],[.805,.092,.218],iron,c.brass,.011);
  c.block([0,.195,0],[.761,.023,.228],dark,c.matte,.011);
  for(let n=-4;n<=4;n++)c.block([-.022,.21,n*.022],[.712,.006,.003],rubber);
  for(const d of [-1,1]){
    c.block([0,.148,.11*d],[.721,.028,.004],tone);
    c.block([-.32,.145,.116*d],[.074,.022,.005],'#ff4834',c.lit);
    c.line(c.brass,[[-.489,.143,.078*d],[-.394,.138,.076*d],[-.315,.153,.082*d]],.019,5,false,charcoal);
    c.line(c.brass,[[.497,.153,.078*d],[.467,.241,.077*d],[.446,.362,.063*d]],.016,6,false,tone);
    c.pipe([.456,.293,d*.058],.018,.143,chrome,c.brass,[0,0,.196]);
  }
  c.patch(c.matte,18,4,(u,v)=>{
    const a=PI*u;
    return [-.498+.161*cos(a),wheel+.168*sin(a),v*.105-.052];
  },true,dark);
  c.block([-.642,.248,0],[.03,.026,.067],'#ee3924',c.lit,.007);
  c.line(c.brass,[[.31,.135,0],[.4,.202,0],[.461,.35,0]],.04,8,false,charcoal);
  c.line(c.brass,[[.458,.34,0],[.425,.538,0],[.29,1.309,0]],.029,9,false,iron);
  c.line(c.matte,[[.441,.431,0],[.315,1.163,0]],.0299,4,false,tone);
  c.pipe([.445,.407,0],.044,.092,iron,c.brass,[0,0,.181]);
  c.block([.324,1.19,0],[.088,.096,.092],dark,c.matte,.022);
  c.pipe([.378,1.189,0],.039,.044,chrome,c.brass,[0,0,-PI/2]);
  c.pipe([.402,1.189,0],.034,.009,'#fffada',c.lit,[0,0,-PI/2]);
  c.pipe([.283,1.299,0],.017,.621,iron,c.brass,[PI/2,0,0]);
  for(const d of [-1,1]){
    c.pipe([.283,1.299,.247*d],.024,.156,dark,c.matte,[PI/2,0,0]);
    c.pipe([.283,1.299,.169*d],.028,.018,tone,c.brass,[PI/2,0,0]);
    c.line(c.brass,[[.266,1.307,.137*d],[.214,1.273,.166*d],[.193,1.275,.237*d]],.008,6,false,iron);
    c.line(c.matte,[[.28,1.302,.112*d],[.343,1.182,.102*d],[.386,.891,.097*d],[.481,.591,.061*d],[.444,.389,.054*d]],.006,13,false,dark);
  }
  c.block([.236,1.312,0],[.084,.025,.11],dark,c.matte,.008,[0,0,.625]);
  c.block([.224,1.326,0],[.054,.009,.087],'#50aad1',c.lit,.001,[0,0,.625]);
  c.attach(base,true);
  s.light(base,.407,1.196,.03,.441,.274,'#b3e3ff',.652);
  base.scale.setScalar(1.116);
  s.animate(base,t=>{
    const a=s.action('monopatinmonkey');
    base.rotation.y=warm?-.412:.487;
    const rise=(warm?.548:.575)*a;
    base.rotation.z=rise;
    base.position.y=.552*sin(rise)+.157*(1-cos(rise))-.003;
    base.position.x=(-.552*(1-cos(rise))+.157*sin(rise))*cos(base.rotation.y);
    base.position.z=(.552*(1-cos(rise))-.157*sin(rise))*sin(base.rotation.y);
    if(warm)base.rotation.x=.021*a*sin(t*1.837);
  });
}

export function mobility(s:Workshop,p:Group){
  const shop=new Joinery(s,'mobility');
  for(const d of [-1,1]){
    const x=d*1.932-.286,z=.773;
    shop.block([x,.239,z],[1.734,.479,1.366],dark,shop.matte,.034);
    shop.block([x,.423,z],[1.748,.019,1.374],d<0?'#e78745':'#5ec7ed',shop.lit);
    shop.block([x,.489,z],[1.721,.039,1.341],iron,shop.brass);
    const saddle=s.group(p,x,.511,z);
    electric(s,saddle,d<0);
    s.shadow(saddle,0,.007,0,1.913,.783);
    s.shadow(p,x,.012,z,3.588,2.77);
    const bench=d*3.661;
    shop.block([bench,.548,-1.342],[.989,1.096,2.612],d<0?'#b44522':iron);
    shop.block([bench,1.128,-1.342],[1.067,.081,2.694],chrome,shop.brass);
    for(let row=0;row<5;row++){
      shop.block([bench,.963-.184*row,-.026],[.969,.161,.044],dark);
      shop.block([bench,.994-.184*row,.005],[.633,.019,.019],chrome,shop.brass);
    }
    for(let n=0;n<5;n++){
      const tz=-1.945+n*.297;
      shop.trim([bench,1.455,tz],.214,.073,'#202326',shop.matte);
      shop.block([bench+(d<0?-.38:.38),1.368,tz],[.132,.397,.116],n%2?paper:'#fa7b35');
    }
    shop.block([bench,2.376,-2.671],[1.301,.744,.077],black);
    mural(s,p,'/district/brands/monopatinmonkey.webp',bench,2.376,-2.619,.625,.625,1);
  }
  shop.pipe([-.361,.097,.917],.842,.194,dark,shop.matte,[0,0,0],1,40);
  shop.pipe([-.361,.173,.917],.848,.027,'#f8a052',shop.lit,[0,0,0],1,40);
  shop.pipe([-.361,.201,.917],.829,.022,iron,shop.brass,[0,0,0],1,40);
  shop.attach(p);
  s.shadow(p,-.361,.218,.917,1.925,1.329,.66);
  inviteMonkey(s,p);
}

