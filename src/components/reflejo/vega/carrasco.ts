import type { Site,Box } from './linderos';
import { barrierBase } from './barriers';
import { claim } from './masking';
import { type as lettering } from './bazar-nave';
import { stone, glazing, zinc, bark, plaster } from './avenidas-acabados';

// The game still calls this segment Vegas Bajas. In the street-level
// reference the bank and the small pollards are on José Manuel Carrasco.
const posts = [10.33,15.675,20.528,24.132,30.23];
const trees = [20.913,24.157,30.461];
const ash=0x9b9389, red=0xb6222c, white=0xeee9dc, gold=0xb4a580;
const blocks: Box[]=[
  ...posts.map((t):Box=>[2.62,.307,-t,.18,.468,.206,ash]),
  ...trees.map((t):Box=>[-2.331,1.027,-t,.117,1.91,.117,ash]),
];
const street: Site = {
  name:'Carrasco · bolardos y arbolado', x:2818.01,z:944.72,yaw:Math.atan2(5.71,35.83),
  breakaway:i=>i<posts.length?barrierBase.carrasco+i:undefined,
  custom:true,blocks,dress(f,_heads,_mobile,slices){
    for(const [i,t] of posts.entries()){
      const first=f.ids.length;
      f.box(2.62,.303,-t,.18,.478,.206,ash,stone);
      f.box(2.62,.55,-t,.164,.023,.187,0xd3cfc6,stone);
      f.panel(2.62,.397,-t+.106,.089,.056,0xe6d4a3);
      claim(slices,barrierBase.carrasco+i,first,f.ids.length);
    }
    for(const t of trees){
      const x=-2.331,z=-t;
      f.box(x,.081,z,.25,.016,.421,0x423930);
      f.rod([x,.082,z],[x+.037,1.895,z],.057,0x795b42,bark,.046,8);
      for(let i=0;i<8;i++){
        const a=i*2.39;
        const u=x+.235*Math.sin(a),v=z+.231*Math.cos(a),y=2.183+f.random()*.32;
        f.rod([x+.031,1.667+f.random()*.184,z],[u,y,v],.025,0x795b42,bark,.019,5);
        for(let j=0;j<3;j++)
          f.rod([u,y,v],[u+.166*Math.sin(a+j),y+.136+f.random()*.31,v+.192*Math.cos(a+j)],.012,0x795b42,bark,.004,4);
      }
    }
  },
};

const bank:Site={
  name:'Carrasco · escaparate y cajero', shell:17828,x:2819.735,z:932.095,yaw:-1.4500601343,
  custom:true,blocks:[],dress(f){
    f.box(0,4.296,.014,13.349,8.588,.075,0xd3cbb9,plaster);
    for(let i=0;i<6;i++)f.panel(0,.248+i*.51,.058,13.348,.494,0xe3dbce,stone);
    for(const x of [-4.593,-.636]){
      f.box(x,1.486,.084,2.833,2.539,.073,0x626963,zinc);
      f.panel(x,1.486,.128,2.738,2.444,0x697772,glazing);
      f.panel(x,1.34,.136,2.725,1.778,x< -1?0x405eaa:0xba4272);
      f.box(x,1.038,.148,1.619,.174,.017,0x8497ae,zinc);
      lettering(f,x< -1?'HOLA':'AHORRO',x,1.654,.148,1.792,.324,white,.009);
    }
    f.box(0,3.073,.143,13.369,.648,.248,red);
    f.box(0,3.528,.253,13.41,.148,.64,0xbeb39f);
    lettering(f,'SANTANDER',.926,3.093,.277,3.308,.308,white,.017);
    lettering(f,'AGENTES',3.298,3.066,.277,1.16,.145,white,.017);
    f.box(2.456,1.357,.106,.976,1.248,.205,red);
    f.panel(2.456,1.365,.218,.818,1.079,0x44484a,zinc);
    f.panel(2.456,1.523,.226,.547,.322,0x668596,glazing);
    f.box(2.456,1.13,.263,.619,.074,.191,0xb1b5b3,zinc);
    f.box(2.456,.953,.236,.396,.052,.064,0x262b2c);
    f.box(4.589,1.349,.075,1.55,2.686,.057,0x463b32);
    f.panel(4.589,1.423,.109,1.373,2.318,0x53504a,glazing);
    f.rod([5.898,3.067,.729],[6.017,3.067,.729],.389,red,0,.389,24);
    f.box(5.957,3.067,.261,.063,.071,.544,0x574e44,zinc);
    for(const x of [-4.827,-1.689,1.658,4.764]){
      f.box(x,5.363,.143,1.858,2.461,.218,white);
      f.panel(x,5.363,.257,1.547,2.195,0x544d42,glazing);
      f.box(x,5.363,.271,.052,2.191,.062,gold);
      f.box(x,5.944,.31,1.557,1.084,.111,0xcac1ab);
      for(let i=0;i<11;i++)f.panel(x,5.492+i*.089,.369,1.55,.012,0x968b76);
    }
    for(const y of [7.28,7.44,8.55])f.box(0,y,.07,13.365,.11,.266,0xe3dbce);
  },
};

const bravo:Site={
  name:'Bravo Murillo · casa de balcones', shell:8665,x:3494.495,z:-872.13,yaw:1.96272749,
  custom:true,blocks:[],dress(f){
    const dark=0x282826;
    for(const s of [-1,1]){
      f.box(6.018*s,1.144,.012,10.552,2.288,.085,0xe3c691,plaster);
      f.box(.936*s,1.177,.104,.364,2.354,.162,white,stone);
    }
    f.box(0,4.62,.018,22.58,4.712,.082,0xe3c691,plaster);
    f.box(0,2.483,.098,2.259,.26,.174,white,stone);
    for(const x of [-9.321,-6.366,-3.246,0,3.211,6.298,9.428]){
      for(const y of [1.525,4.627]){
        if(!x&&y<2)continue;
        f.panel(x,y,.069,1.424,2.179,dark,glazing);
        f.panel(x,y+.594,.083,1.414,1.002,0xd8d0bb);
        for(const s of [-1,1]) {
          f.box(x+s*.773,y,.117,.141,2.197,.168,white);
          for(let j=-6;j<=6;j++)f.panel(x+s*.773,y+j*.155,.21,.128,.027,0xac9976);
        }
        f.arch(x,y+.974,.155,1.514,.173,.147,white);
        const b=y>2;
        const d=b?.526:.228;
        if(b)f.box(x,3.486,.253,1.978,.149,.68,white);
        for(let j=-6;j<=6;j++){
          f.box(x+j*.117,b?4.026:y,d,.018,b?1.008:2.112,.021,dark,zinc);
          if(b&&!(j%2))f.arch(x+j*.117,3.734,d,.182,.087,.015,dark,zinc);
        }
        for(const h of b?[3.632,3.84,4.524]:[.559,1.502,2.476])
          f.box(x,h,d,1.537,.036,.034,dark,zinc);
        if(b)for(const s of [-1,1])f.box(x+s*.744,4.522,.271,.03,.032,.543,dark,zinc);
      }
    }
    for(const y of [3.34,6.432,6.53,6.94])f.box(0,y,.132,22.61,.083,.301,white);
    for(let i=-45;i<=45;i++)f.box(i*.246,6.738,.115,.093,.376,.071,white);
  },
};
// The workshop has its playable entrance on the opposite street.
const frihostec:Site={
  name:'La Soledad · Frihostec', shell:16944, x:2784.11,z:1110.535,yaw:-1.444371418,
  custom:true,blocks:[],dress(f){
    const blue=0x1d4373;
    f.box(0,1.81,.02,5.386,3.62,.08,white,plaster);
    f.box(0,.378,.065,5.383,.756,.039,0x928e87,stone);
    f.box(0,1.29,.109,4.235,2.52,.066,0x48515a,zinc);
    f.box(0,1.28,.157,4.064,2.407,.045,0xaeafb0,zinc);
    for(let i=0;i<30;i++)f.panel(0,.139+i*.079,.186,4.06,.013,0x73787b);
    for(const s of [-1,1])f.box(s*2.08,1.294,.169,.065,2.502,.064,0x697074,zinc);
    f.box(0,3.164,.106,4.484,.714,.166,0xf6f3eb);
    for(const [i,name] of ['FRI','HOS','TEC'].entries())
      lettering(f,name,(i-1)*1.242,3.163,.199,1.242,.427,i===1?red:blue,.023);
    for(let i=-11;i<=11;i++){
      const u=i*.187-.0935,tint=i%2?blue:white;
      f.quad([u,2.475,.86],[u+.187,2.475,.86],[u+.187,2.78,.106],[u,2.78,.106],tint);
      f.box(u+.0935,2.412,.859,.187,.134,.019,tint);
    }
    for(const s of [-1,1])f.rod([s*2.104,2.26,.105],[s*2.104,2.476,.852],.014,ash,zinc);
  },
};

// Tie the set-back wing to the street line between the two party walls.
// The active door is farther down the street on edge 4.
const nave:Site={
  name:'La Soledad · cierre del taller',x:2772.535,z:1111.53,yaw:1.716890838,
  custom:true,blocks:[[0,1.77,-1.785,7.072,3.54,3.57,white]],
  dress(f){
    f.box(0,1.77,-1.799,7.075,3.54,3.604,white,plaster);
    f.box(0,.338,.018,7.074,.676,.038,0x8e8d88,stone);
    f.box(0,3.533,.017,7.08,.089,.159,0xd5cfbf,stone);
    f.box(0,3.559,-1.825,7.071,.039,3.584,0x82786d,zinc);
    for(let i=-16;i<=16;i++)f.box(i*.214,3.586,-1.825,.031,.023,3.574,0x918479,zinc);
    f.panel(2.01,2.079,.024,1.81,.964,0x464745,glazing);
    for(let i=-7;i<=7;i++)f.box(2.01+i*.127,2.079,.061,.022,1,.025,0x272623,zinc);
    for(const y of [1.587,1.732,2.441,2.571])f.box(2.01,y,.067,1.84,.036,.041,0x272623,zinc);
  },
};

const porton:Site={
  name:'La Soledad · portón y rejas',shell:15903,x:2773.91,z:1120.365,yaw:1.730621051,
  custom:true,blocks:[],dress(f){
    f.box(0,1.783,.011,10.795,3.566,.082,white,plaster);
    f.box(0,.34,.058,10.785,.68,.038,0x8e8d88,stone);
    f.panel(-3.61,2.079,.073,1.832,.964,0x393e3d,glazing);
    for(let j=-7;j<=7;j++)f.box(-3.61+j*.127,2.079,.098,.021,1,.025,0x242421,zinc);
    for(const y of [1.587,1.732,2.441,2.571])f.box(-3.61,y,.102,1.884,.036,.042,0x272526);
    f.box(3.079,1.388,.101,3.697,2.746,.079,0x44332c);
    for(let j=-12;j<=12;j++)f.box(3.079+j*.144,1.389,.147,.128,2.658,.025,0x594138,zinc);
    for(const y of [.191,1.372,2.595])f.box(3.079,y,.161,3.655,.067,.034,0x382820,zinc);
    f.box(3.079,1.394,.166,.064,2.704,.044,0x382820,zinc);
    f.box(0,3.526,.079,10.811,.092,.183,0xd5cfbf,stone);
  },
};

const balboa:Site={
  name:'Vasco Núñez de Balboa · balcones',shell:17440,x:2956.045,z:750.075,yaw:1.6583989695,
  custom:true,blocks:[],dress(f){
    const iron=0x262625, cream=0xe7d7b8;
    for(const s of [-1,1]){
      f.box(2.003*s,1.158,.02,2.496,2.316,.072,cream,plaster);
      f.box(2.003*s,.332,.067,2.496,.664,.058,0xae9e87,stone);
      f.box(.799*s,1.167,.092,.108,2.334,.08,white);
      for(let i=0;i<4;i++)f.box(s*(1.121+i*.571),1.497,.062,.009,1.67,.008,0xb6a790);
    }
    f.box(0,4.507,.02,6.502,4.394,.074,cream,plaster);
    f.box(0,2.353,.089,1.703,.113,.124,white);
    for(const y of [3.312,6.481,6.676])f.box(0,y,.102,6.499,.082,.241,white);
    for(const [x,y,w,h,balcony] of [[-2.013,1.667,1.788,1.821,0],[-1.714,4.581,1.302,2.137,1],[1.624,4.581,1.302,2.137,1]]){
      f.box(x,y,.088,w,h,.066,iron,zinc);
      f.panel(x,y,.127,w-.119,h-.124,0x526266,glazing);
      f.box(x,y,.134,.043,h,.045,iron);
      f.box(x,y+h*.343,.161,w,h*.314,.079,white);
      for(let j=0;j<7;j++)f.panel(x,y+h*.21+j*.072,.206,w,.012,ash);
      const d=balcony?.532:.235,base=y-h*.5;
      f.box(x,base,d*.5,w+.311,.106,d+.106,white,stone);
      for(const a of [.135,.72,.811]){
        f.box(x,base+a,d,w+.207,.029,.031,iron,zinc);
        for(const s of [-1,1])f.box(x+s*(w+.207)*.5,base+a,d*.5,.025,.031,d,iron,zinc);
      }
      for(let i=-7;i<=7;i++)f.box(x+i*(w+.207)/14,base+.433,d,.018,.761,.026,iron,zinc);
    }
  },
};
export const townDetails=[street,bank,bravo,frihostec,nave,porton,balboa];
export function detailFront(id?:number,edge?:number) {
  if ((id===16944&&edge===1)||(id===15903&&(edge===1||edge===3))||(id===17440&&edge===2)) return true;
  return id===16972 || (id===9077&&edge===5) || (id===8665&&edge===6) || (id===17828&&edge===2);
}
