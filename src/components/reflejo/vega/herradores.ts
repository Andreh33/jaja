import type { Yard } from './puebla';
import type { Site } from './linderos';
import { plaster, stone, timber, lens, glazing, zinc } from './avenidas-acabados';
import { type as lettering } from './bazar-nave';

const peach=0xd6a28e, lime=0xf5edda, wrought=0x392d28, dark=0x362b25;
const sides=[-1,1];
function grille(f:Yard,x:number,y:number,d:number,w:number,h:number,mobile:boolean){
  for(const s of sides) {
    for(const a of [h/2,h/2-.138])f.box(x,y+s*a,d,w,.023,.024,wrought,zinc);
    f.box(x+s*w/2,y,d,.022,h,.023,wrought,zinc);
    if(d>.32)for(let k=1;k<=3;k++)f.box(x+s*w/2,y,d*k/4,.021,h,.021,wrought,zinc);
    f.box(x+s*w/2,y-h/2,d/2,.022,.025,d,wrought,zinc);
  }
  const n=Math.ceil(w/.149);
  for(let j=0;j<=n;j++){
    const u=x+w*(j/n-.5);
    f.box(u,y,d,.017,h,.021,wrought,zinc);
    if(j===0||j===n||j%2)continue;
    for(const s of sides){
      const v=y+s*(h/2-.069);
      const arc=mobile?6:10;
      let a=u+.068,b=v;
      for(let k=1;k<=arc;k++){
        const theta=2*k*Math.PI/arc;
        const p=u+.068*Math.cos(theta),q=v+.068*Math.sin(theta);
        f.quad([a,b,d],[p,q,d],[u+(p-u)*.81,v+(q-v)*.81,d],[u+(a-u)*.81,v+(b-v)*.81,d],wrought,zinc);
        a=p;b=q;
      }
    }
    if(!mobile)for(const s of sides){
      const cy=y+h*.196*s;
      f.arch(u,cy,d,.164,.101,.015,wrought,zinc);
      f.rod([u-.083,cy,d],[u,y,d],.009,wrought,zinc,.009,4);
    }
  }
}

function balcony(f:Yard,x:number,w:number,y:number,mobile:boolean){
  f.box(x,y,.213,w+.218,.163,.533,lime);
  f.box(x,y+.096,.259,w+.248,.071,.584,0xb88563);
  f.box(x,y-.097,.171,w+.104,.114,.498,0xdec7ab);
  grille(f,x,y+.647,.514,w,1.025,mobile);
  for(const s of sides) f.box(x+s*w/2,y+1.15,.269,.03,.037,.531,wrought,zinc);
}

// The two shallow garages step down from the house at no. 3. Fit the
// street plane to the usable pavement, tapering the rear at the party wall.
const herradores:Site={
  name:'Herradores · balcones y cocheras',x:2779.32,z:995.49,yaw:.3351,custom:true,
  blocks:[[-3.73,3.643,-.15,16.383,7.286,.30,peach],
    [-2.149,3.643,-4.48,13.16,7.286,8.48,peach],
    [8.173,3.113,-3.958,7.423,6.226,7.916,peach]],
  dress(f,_,mobile){
    f.prism([-11.924,0,4.49,0,4.49,-8.953,-9.699,-8.953],-.063,7.286,peach,plaster);
    f.prism([4.478,0,11.9,0,13.962,-7.95,4.478,-7.95],-.066,6.226,0xd99078,plaster);
    f.box(-3.712,.313,.021,16.425,.626,.071,0xddd2bb,stone);
    for(const y of [3.512,7.134,7.272]) f.box(-3.716,y,.033,16.431,.105,.138,lime);
    for(const x of [-11.873,4.39])f.panel(x,3.625,.063,.109,7.246,lime);
    for(const x of [-10.226,-7.828,.385,2.833]){
      for(const y of [1.759,4.904]){
        f.box(x,y,.048,1.371,2.249,.106,lime);
        f.panel(x,y,.109,1.162,2.019,0x46433e,glazing);
        f.box(x,y,.113,.048,2.015,.043,wrought);
        const h=y>2?2.034:.649;
        f.panel(x,y+1.025-h*.5,.144,1.16,h,0xd9cbb1);
        for(let i=1;i<h/.083;i++)f.panel(x,y+1.025-i*.083,.149,1.16,.009,0xb8a582);
      }
      grille(f,x,1.751,.226,1.241,2.11,mobile);
      balcony(f,x,1.443,3.644,mobile);
    }
    const mid=-3.722;
    f.panel(mid,1.048,.079,1.654,2.096,0x62563a,timber);
    f.arch(mid,2.096,.08,.002,.001,.827,dark,timber);
    f.arch(mid,2.096,.115,1.654,.827,.166,lime);
    for(const s of sides){
      f.box(mid+s*.909,1.048,.09,.164,2.096,.103,lime);
      f.box(mid+s*.389,1.034,.105,.753,1.991,.041,0x675a41,timber);
      grille(f,mid+s*.391,1.22,.134,.654,1.555,mobile);
    }
    f.panel(mid,4.839,.059,3.26,2.161,lime);
    f.panel(mid,4.839,.065,3.002,2.164,0xad7553,plaster);
    for(let i=0;i<18;i++){
      const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
      const x=mid+1.52*Math.cos(a),u=mid+1.52*Math.cos(b);
      f.quad([x,5.915,.067],[x,5.915+.55*Math.sin(a),.067],[u,5.915+.55*Math.sin(b),.067],[u,5.915,.067],0xad7553,plaster);
    }
    f.arch(mid,5.912,.083,3.04,.551,.123,lime);
    f.panel(mid,4.762,.105,1.794,2.072,0xb7a58d);
    balcony(f,mid,3.277,3.644,mobile);
    for(const x of [6.283,9.972]){
      f.box(x,1.247,.016,3.127,2.494,.069,0x644331,timber);
      for(let i=-16;i<=16;i++)f.box(x+i*.091,1.229,.064,.016,2.458,.033,0x4a3228,timber);
      for(const s of sides) f.rod([x+s*.231,1.13,.061],[x+s*.231,1.13,.105],.041,0xc0ad83,zinc);
    }
    for(let i=0;i<5;i++)f.box(8.186,5.55+i*.139,.023,7.357,.096,.105,lime);
    f.rod([4.424,3.241,0],[4.424,3.461,.746],.034,wrought);
    f.rod([4.424,3.461,.721],[4.424,3.962,.721],.12,lime,lens,.234,8);
    f.rod([4.424,3.962,.721],[4.424,4.116,.721],.25,wrought,zinc,.045,8);
  },
};

function display(f:Yard,x:number,y:number,w:number,h:number){
  f.box(x,y,.086,w+.108,h+.127,.094,0xbfaa80,zinc);
  f.panel(x,y,.137,w,h,0x414345,glazing);
  for(const s of sides) f.panel(x,y+s*h*.438,.146,w,.025,0xb4a89e);
  for(let j=0;j<6;j++){
    const u=x+w*(j-2.5)/6, tint=[0xa8aaa2,0x924444,0xb58d5b,0x697958,0xbbb19a,0x45496a][j];
    const v=y+(j%2)*.123;
    f.panel(u,v,.149,w*.111,.55,tint);
    f.panel(u,v+.261,.155,w*.048,.055,0x443b32);
    for (const s of sides)f.rod([u,v+.31,.154],[u+s*w*.053,v+.227,.154],.009,0xb6ab91);
    f.panel(u,v+.126,.151,w*.148,.164,tint);
    f.panel(u,y-h*.321,.15,w*.131,.199,0xd2c3ad);
  }
  f.panel(x,y+h*.418,.155,w,.144,0xc9bea8);
}

const merceria:Site={
  name:'Herradores · Mercería Ascensión',shell:16972,x:2781.435,z:1006.005,yaw:-2.85223817,
  custom:true,blocks:[],dress(f){
    for(const s of sides){
      f.box(s*4.183,1.149,.021,6.631,2.298,.073,0xc19481,plaster);
      f.panel(s*4.183,.269,.067,6.631,.538,0xd5c4ac,stone);
      f.box(s*.912,1.149,.091,.085,2.298,.088,0xb5a386);
    }
    f.box(0,4.14,.026,14.991,3.706,.081,0xc19481,plaster);
    for(const y of [1.486,4.236]){
      display(f,-3.541,y,4.723,1.814);
      display(f,2.701,y,3.39,1.814);
      f.box(-.804,y+1.105,.129,11.213,.197,.224,0x927160);
    }
    f.panel(0,4.236,.161,1.478,1.819,0x695f57,glazing);
    f.rod([5.938,1.78,.057],[5.938,1.78,.111],.848,dark,zinc,.848,32);
    f.rod([5.938,1.78,.113],[5.938,1.78,.132],.824,lime,0,.824,32);
    lettering(f,'MERCERIA',5.938,1.938,.138,1.037,.148,0x3c656a,.009);
    lettering(f,'ASCENSION',5.938,1.684,.138,1.284,.153,0x3c656a,.009);
    for(const s of sides)f.rod([5.938+s*.158,1.288,.145],[5.938-s*.067,1.481,.145],.011,0x995944,zinc);
  },
};

export const eli:Site={
  name:'Ramón y Cajal · Eli',shell:9077,x:3521.96,z:-689.515,yaw:.34857516,custom:true,blocks:[],
  dress(f){
    const pink=0xb01e45;
    f.box(0,1.517,.024,4.331,3.034,.113,pink,plaster);
    display(f,-.53,1.25,2.55,2.249);
    f.box(1.31,1.151,.103,.971,2.301,.079,0x553836,zinc);
    f.panel(1.31,1.503,.146,.86,1.379,0x413b3f,glazing);
    f.box(.979,1.068,.183,.034,.364,.069,0xcebd9a,zinc);
    for(let i=0;i<9;i++)f.panel(0,2.41+i*.067,.103,3.688,.02,0x79233a);
    f.quad([-1.89,2.328,.616],[1.89,2.328,.616],[1.89,2.606,.15],[-1.89,2.606,.15],0x978375);
    f.box(0,2.314,.618,3.791,.133,.044,0x8c7967);
    f.place(-.952,.543,Math.PI/2);
    f.box(0,2.952,0,.934,.629,.114,pink);
    lettering(f,'ELI',0,2.97,.062,.741,.397,lime,.013);
    f.place(-.952,.543,-Math.PI/2);
    lettering(f,'ELI',0,2.97,.062,.741,.397,lime,.013);
    f.place();
    for(let i=0;i<3;i++){
      const y=4.557+i*3.153;
      f.box(0,y,.022,4.323,3.12,.074,0xd5c5af,stone);
      f.panel(0,y,.071,1.892,2.086,0x474948,glazing);
      f.box(0,y,.11,.057,2.092,.082,lime);
    }
  },
};

export const escaparates=[herradores,merceria];
