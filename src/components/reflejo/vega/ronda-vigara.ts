import type { Front, Part } from './facades';
import { thresholdOffset } from './access';

// Ronda del Valle at José Alarcón. All dimensions below are in the frame
// of the individual cadastral edge. +X is right when viewed from the street.
const paint:Record<number,number>={
  6481:0xf7f5eb,6463:0xe8b99d,5465:0xf7e5c4,6508:0xe5e0d1,
};
export const rondaPaint=(id?:number)=>id===undefined?undefined:paint[id];
const plaster=1,plinth=2,shutter=4,wood=5,pane=6,iron=9,metal=13,stone=15,
  fanlight=23,reflection=30;
const black=0x202426,ivory=0xf6f1e4,clay=0xb55e42,rose=0xe6b6af,
  granite=0xbebebb,steel=0x777e81,brass=0xbda270,blue=0x175e9d;
const sides=[-1,1];

export function rondaVigara(f:Front,mobile:boolean){
  const coat=rondaPaint(f.shellId);
  if(!coat)return;
  const parts:Part[]=[],{w,h,shellId:id}=f;
  function put(x:number,y:number,z:number,width:number,height:number,d:number,colour:number,code=0,rz=0){
    const seed=.102+.768*Math.abs(Math.sin(x*37.119+y*5.261+f.seed));
    const part:Part={x,y,z,w:width,h:height,d,colour,code,rz,rx:0,seed,bottom:.82,top:1.034};
    parts.push(part);
    return part;
  }
  const band=(y:number,z:number,height:number,col:number,code:number)=>
    put(0,y,z,w,height,z-.007,col,code);
  const rod=(x:number,y:number,z:number,width:number,height:number,col=black)=>
    put(x,y,z,width,height,mobile?0:.022,col,iron);

  function arch(x:number,y:number,width:number,rise:number,thick:number,col:number){
    // The upper lights and the curved reveal use the same parabola as
    // arcTrim in the district shader. A segment's local X is its chord.
    put(x,y+rise*.5,.135,width,rise,0,black,fanlight);
    const n=mobile?8:14;
    for(let i=0;i<n;i++){
      const a=i/n-.5,b=(i+1)/n-.5;
      const u=rise*(1-4*a*a),v=rise*(1-4*b*b),run=width/n;
      put(x+(a+b)*width*.5,y+(u+v+thick)*.5,.201,Math.hypot(run,v-u)+.018,
        thick,.132,col,stone,Math.atan2(v-u,run));
    }
    for(let i=-3;i<=3;i++){
      const t=i*.125,height=rise*(1-4*t*t);
      rod(x+t*width,y+height*.5,.166,.019,height,steel);
    }
  }
  function frontDoor(x:number,trim:number){
    for(const s of sides){
      put(x+s*.827,1.203,.19,.156,2.284,.127,trim,stone);
      put(x+s*.825,.215,.223,.201,.287,.166,trim,stone);
      put(x+s*.825,2.303,.231,.218,.088,.166,trim,stone);
    }
    arch(x,2.337,1.666,.23,.139,trim);
    put(x+1.079,1.528,.116,.108,.201,.05,steel,metal);
    put(x+1.079,1.49,.129,.051,.041,.017,black,iron);
  }
  function grille(x:number,base:number,width:number,height:number,trim:number,curved:boolean){
    const y=base+height*.5,top=base+height;
    put(x,y,.099,width,height,.042,black,iron);
    put(x,y,.111,width-.064,height-.074,0,0x596a6d,pane);
    const blind=.179+.314*Math.abs(Math.sin(x*5+y));
    put(x,top-.037-blind*.5,.131,width-.083,blind,.027,ivory,shutter);
    for(const s of sides){
      put(x+s*(width*.5+.054),y,.184,.128,height,.125,trim,stone);
      rod(x+s*(width*.5-.035),y,.229,.046,height);
    }
    if(curved)arch(x,top,width+.106,.156,.118,trim);
    else put(x,top+.036,.186,width+.264,.104,.119,trim,stone);
    put(x,base-.051,.297,width+.343,.104,.261,trim,stone);
    put(x,base-.121,.156,width+.209,.037,.103,0x8d7564,stone);
    const bars=Math.ceil(width/.151);
    for(let k=1;k<bars;k++){
      const u=x+width*(k/bars-.5);
      rod(u,y,.225,.019,height);
      if(!mobile&&k%2)rod(u,y+.062,.236,.041,.098);
    }
    for(const t of [.038,.53,.962])rod(x,base+t*height,.239,width,.031);
  }
  function gate(x:number,width:number,top:number,timber:boolean){
    const base=.096,y=(top+base)*.5,height=top-base,leaf=width*.5;
    const colour=timber?0x795034:0x214835,frame=timber?0x533824:0x163a31;
    put(x,y,.093,width,height,.061,0x151d1a,iron);
    for(const s of sides){
      const u=x+s*leaf*.5;
      put(u,y,.107,leaf-.019,height-.025,.024,colour,timber?wood:iron);
      for(const k of [-1,1])put(u+k*(leaf*.5-.045),y,.167,.074,height,.056,frame,timber?wood:iron);
      for(const t of [.043,.349,.879,.988])
        put(u,base+t*height,.158,leaf-.061,.076,.056,frame,timber?wood:iron);
      const count=mobile?6:11;
      for(let j=1;j<count;j++){
        const k=u+(leaf-.134)*(j/count-.5);
        put(k,y-.112,.124,timber?.011:.024,height-.405,.019,timber?0x463023:0x2a5945,timber?wood:metal);
        if(!timber)rod(k,top-.184,.156,.019,.212,0x526555);
      }
      if(!timber)put(u,top-.19,.129,leaf-.133,.202,0,0x142824);
      if(timber)for(const t of [.215,.752]){
        put(u+s*.39,base+t*height,.181,.507,.052,.025,black,iron);
        for(const k of [-1,1])put(u+s*.39+k*.189,base+t*height,.197,.025,.025,.015,steel,metal);
      }
    }
    put(x+.147,1.136,.186,.078,.164,.043,black,iron);
    put(x+.209,1.172,.215,.156,.027,.039,brass,metal);
    put(x,top+.06,.199,width+.28,.121,.143,timber?0xc38c6d:ivory,stone);
    put(x,top+.124,.292,width+.341,.032,.257,0xb3a99b,stone);
  }
  function shop(){
    const corner=f.edgeId===0?-1:1;
    const apron=.392,head=2.783,ceiling=3.595;
    band(1.495,.089,2.99,granite,plinth);
    band(.168,.146,.204,0x696e70,plinth);
    // The returns meet at the corner. Offset each cap towards the mitre
    // so the blue fascia wraps around the building at eye level.
    put(corner*.137,3.167,.316,w+.274,.788,.294,blue,metal);
    put(corner*.159,3.57,.352,w+.318,.059,.342,0x4281b4,metal);
    put(corner*.156,2.765,.351,w+.312,.061,.341,0x123959,metal);
    put(corner*.153,2.837,.323,w+.306,.023,.013,0x78a6c4,metal);
    const title=put(0,3.188,.339,Math.min(w-.974,11.86),.548,0,ivory);
    title.label={style:'vigara',text:'EDUARDO VIGARA FERRETERÍA'};
    const glass=(a:number,b:number,count:number)=>{
      const span=(b-a)/count,mid=(head+apron)*.5;
      for(let i=0;i<count;i++){
        const x=a+span*(i+.5),width=span-.093;
        // Recessed stock silhouettes behind a separate tinted reflective skin.
        put(x,mid,.116,width,head-apron,0,0x415957);
        for(let j=0;j<(mobile?2:3);j++){
          const base=apron+.329+j*.346;
          put(x,base,.128,width-.041,.031,0,0x364844);
          const boxes=mobile?3:6;
          for(let k=0;k<boxes;k++){
            const size=(width-.1)/boxes,ht=.096+.125*Math.abs(Math.sin(k*17+i*3+j));
            const pigment=[0x556563,0x687569,0x344c47,0x6a6958][(k+j*3+i)%4];
            put(x+size*(k-(boxes-1)*.5),base+ht*.5+.018,.136,size-.018,ht,0,pigment);
          }
        }
        put(x,mid,.151,width,head-apron,0,0xffffff,reflection);
        put(x,head-.365,.187,width,.043,.063,0x274551,metal);
        put(x,apron+.248,.18,width,.072,.036,blue,metal);
      }
      for(let i=0;i<=count;i++)put(a+span*i,mid,.199,.092,head-apron,.108,0x253d48,metal);
      put((a+b)*.5,apron,.22,b-a+.11,.071,.149,steel,metal);
      put((a+b)*.5,apron-.104,.199,b-a+.086,.139,.111,blue,metal);
    };
    const side=w*.5-.368;
    if(f.threshold){
      glass(-side,-1.167,3);glass(1.167,side,3);
      for(const s of sides)put(s*.862,1.393,.236,.169,2.65,.183,blue,metal);
      put(0,2.531,.199,1.573,.311,0,0x354f54);
      put(0,2.534,.208,1.57,.313,0,ivory,reflection);
    }else glass(-side,side,5);
    for(const s of sides)put(s*(w*.5-.123),1.422,.235,.242,2.756,.208,granite,plinth);
    // Retain the two upper residential floors of parcel 6508.
    const n=f.edgeId===0?4:5,pitch=w/n;
    for(let level=0;level<2;level++){
      const base=ceiling+level*3.073;
      band(base+.142,.146,.135,0xc0bcb2,stone);
      for(let i=0;i<n;i++){
        const x=pitch*(i+.5-n*.5),width=1.582,y=base+1.661;
        put(x,y,.102,width+.139,1.697,.076,0xbebdb8,stone);
        put(x,y,.12,width,1.538,0,0x53818b,pane);
        const blind=.211+.86*Math.abs(Math.sin(5.3*x+y));
        put(x,y+(1.54-blind)*.5,.139,width,blind,.033,ivory,shutter);
        put(x,y-.813,.237,width+.219,.07,.217,0xe3ded2,stone);
      }
    }
    band(h-.171,.224,.187,0xd8d2c5,stone);
  }
  if(id===6508)shop();
  else {
    const base=id===6481?rose:id===6463?0xa35e45:0xc2a188;
    band(.345,.082,.688,base,plinth);
    band(.695,.105,.032,base,stone);
    band(h-.255,.147,.179,coat,plaster);
    band(h-.097,.233,.137,id===5465?clay:coat,stone);
    band(h-.011,.287,.051,0xcfbfa3,stone);
    if(id===6481){
      gate(-3.219,3.391,2.901,false);
      grille(.221,.99,1.317,1.4,ivory,false);
      frontDoor(thresholdOffset(id),0xc7bdae);
    }else if(id===6463){
      gate(-3.116,3.037,2.652,true);
      grille(2.991,.912,1.287,1.312,0xd99872,false);
      frontDoor(0,0xba7a58);
    }else{
      frontDoor(0,clay);
      put(-1.183,2.158,.137,.313,.273,.077,0xf6ede1,stone);
      put(-1.183,2.162,.154,.298,.225,0,black).label={text:'40',style:'tile'};
      band(3.233,.209,.107,clay,stone);
      band(3.315,.266,.073,0xf3ddaf,stone);
      for(const s of sides){
        const x=s*2.319;
        grille(x,.791,1.205,1.507,clay,true);
        grille(x,4.089,1.264,1.504,clay,true);
        put(s*(w*.5-.112),h*.5,.124,.198,h-.146,.093,clay,stone);
      }
      grille(0,4.089,1.264,1.504,clay,true);
    }
    const pipe=w*.5-.122;
    put(pipe,(h-.172)*.5,.197,.077,h-.207,.092,0x9c978b,metal);
    for(let j=0;j<h-1;j+=1.625)put(pipe,j+.51,.227,.098,.039,.127,steel,metal);
  }
  return parts;
}
