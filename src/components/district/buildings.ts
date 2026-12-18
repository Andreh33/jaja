import type { Group } from 'three';
import { Workshop, black, steel, paper, amber } from './studio';
import { randomSequence, type Season } from './street';
import { hedge, tree } from './foliage';
import { upperFloor } from './residential';
import { store } from './storefront';
import { finish } from './surfaces';

export const block = 11.8;
const fronts = [
  '#284162', '#a06568', '#69584a', '#8b909b', '#556c60', '#b25a38', '#8b5444', '#dab496',
  '#425874', '#c1876c', '#9f757c', '#746043', '#315762', '#a93e37', '#784031', '#88433d', '#a8a691', '#b6ada2',
];
const frames = [
  '#223149', '#66303c', '#37504d', '#2c3343', '#3c543c', '#4b5c42', '#325245', '#32516e',
  '#25374d', '#407080', '#514450', '#42312b', '#2f3641', '#b23426', '#292835', '#302738', '#234633', '#124db2',
];

function lantern(s:Workshop,p:Group,x:number,z:number) {
  const rim=s.metal('#2c3b4e');
  s.tube(p,x,2.213,z,.089,4.12,rim,.66,10);
  s.tube(p,x,.721,z,.196,1.035,rim,.69);
  s.tube(p,x,1.23,z,.158,.068,amber);
  s.tube(p,x,.321,z,.261,.162,rim);
  s.tube(p,x,4.218,z,.267,.098,rim);
  s.tube(p,x,4.586,z,.208,.666,s.lamp('#ffdb9a',1.7),1.32,6);
  s.cone(p,x,5,z,.406,.267,rim,6);
  s.ball(p,x,5.19,z,.085,rim);
  for (let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    s.pole(p,[x+Math.cos(a)*.215,4.227,z+Math.sin(a)*.215],[x+Math.cos(a)*.29,4.92,z+Math.sin(a)*.29],.022,rim);
  }
  s.light(p,x,4.538,z+.28,2.12,2.12,'#ffc471',.541);
  s.light(p,x,4.62,z+.31,4.218,4.218,'#fb8755',.109);
  s.light(p,x,.299,z,3.034,3.341,'#ffb770',.25,'floor');
  s.light(p,x,4.357,z+.267,1.46,2.84,'#ff9b4b',.161);
}

function balcony(s:Workshop,p:Group,x:number,y:number,z:number,w:number){
  s.box(p,x,y,z+.48,w,.14,1.17,'#93a9b5');
  for (const dir of [-1,1]) s.box(p,x+dir*(w/2-.133),y-.098,z+.339,.12,.324,.58,'#70819a');
  const bars=Math.round(w/.245);
  for(let i=0;i<=bars;i++) s.box(p,x+(i/bars-.5)*w,y+.39,z+1,.04,.777,.04,black);
  s.box(p,x,y+.804,z+1,w+.142,.075,.082,black);
  for(const d of [-1,1]) s.box(p,x+d*w/2,y+.801,z+.572,.06,.073,.911,black);
  hedge(s,p,x+w/2-.46,y+.069,z+.449,.311);
}

function rooftop(s:Workshop,p:Group,index:number,y:number) {
  // A set of rooftop gardens, panels and sports courts rewards the bird's-eye view.
  if([0,3,7,8,14,16].includes(index)) {
    for(let row=0; row<2;row++) {
      const z=-8.183+row*2.016;
      for(let col=0;col<4;col++) {
        const x=(col-1.5)*1.712;
        const panel=s.group(p,x,y+.466,z);
        panel.rotation.x=.355;
        s.box(panel,0,0,0,1.639,.111,1.876,steel);
        s.box(panel,0,.058,0,1.506,.022,1.751,'#1c355a');
        for(let i=-1;i<=1;i++)s.box(panel,i*.396,.074,0,.022,.021,1.744,'#4e6881');
        s.box(panel,0,.075,0,1.523,.027,.026,steel);
        s.tube(p,x,y+.384,z-.73,.055,.756,steel);
        s.shadow(p,x,y+.017,z,3.319,3.56,.54);
      }
    }
  } else if(index===12){
    // Basketball half court.
    const z=-6.029;
    s.box(p,0,y+.031,z,7.825,.058,5.143,'#417c71');
    for(const dir of [-1,1]){
      s.box(p,3.62*dir,y+.072,z,.064,.023,4.657,paper);
      s.box(p,0,y+.072,z+2.301*dir,7.259,.023,.058,paper);
      s.box(p,dir*.966,y+.072,z-1.478,.054,.023,1.597,paper);
    }
    s.box(p,0,y+.071,z-1.475,1.901,.021,1.606,'#d1604d');
    s.ring(p,0,y+.093,z-.75,.936,.033,paper).rotation.x=-Math.PI*.5;
    s.tube(p,0,y+.908,z-2.133,.075,1.76,black);
    s.box(p,0,y+1.768,z-2.134,1.532,.953,.113,paper);
    s.ring(p,0,y+1.546,z-1.718,.345,.098,'#e96939').rotation.x=-Math.PI*.5;
    s.ball(p,1.162,y+.358,z+.364,.294,'#f08b35');
    for(let i=0;i<3;i++)s.ring(p,1.162,y+.361,z+.364,.289,.039,black).rotation.y=i*Math.PI/3;
  } else {
    for(const x of [-3.99,3.997]) for(let i=0;i<3;i++) hedge(s,p,x,y,-8.311+i*1.235,.438);
    const canopy=index===1||index===9||index===10||index===11;
    if(canopy) {
      s.box(p,0,y+.044,-6.649,5.211,.088,3.73,'#946549');
      for(const d of [-1,1]){
        for(const z of [-8.39,-5.03]) s.box(p,d*2.391,y+1.142,z,.123,2.263,.129,'#7f4e3a');
        s.box(p,d*2.396,y+2.226,-6.678,.162,.178,4.311,'#7f4e3a');
        s.box(p,d*1.847,y+.344,-6.55,.726,.657,2.597,'#cc9a75',.103);
        s.box(p,d*2.191,y+.783,-6.55,.151,.519,2.61,'#d7ad96',.12);
      }
      s.tube(p,0,y+.432,-6.78,.619,.737,'#886540');
      s.tube(p,0,y+.809,-6.78,.831,.071,paper);
      for(let i=-4;i<=4;i++)s.box(p,0,y+2.37,-6.677+i*.461,5.507,.136,.231,i%2?paper:'#b08964');
      s.light(p,0,y+.104,-6.48,7.6,5.531,'#ffb673',.441,'floor');
      for (let i=-3;i<=3;i++)s.ball(p,i*.678,y+2.08,-4.958,.075,s.lamp('#ffeaa0'),true);
    } else {
      for(let i=0;i<4;i++){
        const x=(i-1.5)*1.522;
        s.box(p,x,y+.181,-7.226,1.394,.409,2.441,'#9d5842');
        for(let j=0;j<5;j++) {
          const z=-8.088+j*.44;
          s.ball(p,x,y+.468,z,.466,j%2?'#69903d':'#4d6c3e',true).scale.x=.68;
          s.ball(p,x+.232,y+.799,z,.133,i%2?'#ffc763':'#df893f',true);
        }
      }
    }
  }
}

function upper(s: Workshop, p:Group, index: number, face:string, holidays:boolean) {
  const height = [1,2,2,2,1,1,2,1,1,2,2,2,2,1,2,1,1,2][index];
  const modern = [0,2,3,8,12,14,16,17].includes(index);
  const width = modern? 11.39 :11.42;
  const cornice = modern?'#7c95a7':'#dbc6a7';
  const base = 5.29, roof = base + 2.71*height;
  p.userData.height=roof+.39;
  const setback=index===7?.536:modern?-.75:.165;
  const frame=modern?'#28364a':'#d6c6b0';
  if(index===4) {
    const loft=s.custom(p,'lodge',[[-5.12,5.25],[-5.12,5.919],[0,8.225],[5.12,5.919],[5.12,5.25]],7.259,'#82513b');
    loft.position.z=-7.862;
    for(let i=-5;i<=5;i++){
      const x=i*.833, length=2.72-.457*Math.abs(x);
      s.box(p,x,5.348+length/2,-.55,.092,length,.141,'#59382a');
    }
    s.box(p,2.891,7.218,-5.418,.914,2.34,1.08,'#9b6152');
    s.box(p,2.891,8.422,-5.418,1.047,.204,1.195,'#584134');
    for(const dir of [-1,1]) {
      s.box(p,dir*2.74,7.01,-4,6.128,.301,8.52,'#554649').rotation.z=-dir*.43;
      s.box(p,dir*2.74,7.18,-4,6.138,.148,8.528,finish(s,'roof',holidays?'#b59981':'#985440')).rotation.z=-dir*.43;
    }
    for (let i=-2;i<=2;i++) {
      const x=i*.834+.416, h=1.862-Math.abs(x)*.392;
      s.box(p,x,5.601+h/2,-.562,.652,h,.105,s.lamp('#ffc576'));
      s.box(p,x,5.963,-.483,.674,.073,.091,'#59382a');
      s.light(p,x,5.89,-.412,1.741,2.49,'#ffb96a',.284,'wall');
    }
    return;
  }
  upperFloor(s,p,index,width,height,base,setback,modern,face,frame,cornice,balcony);
  const centre=(-9.59+setback+.27)/2,depth=9.59+setback+.53;
  s.box(p,0,roof+.197,centre,width+.442,.254,depth,frames[index]);
  s.box(p,0,roof+.348,centre,width+.165,.083,depth-.193,finish(s,'flagstone',cornice));
  const surface=roof+.39;
  s.box(p,0,surface+.22,-9.484,width+.133,.48,.187,frames[index]);
  for(const d of [-1,1]) {
    s.box(p,d*(width/2-.155),surface+.175,centre,.187,.417,depth-.182,frames[index]);
    s.box(p,d*(width/2-.155),surface+.383,centre,.254,.067,depth-.138,cornice);
  }
  rooftop(s,p,index,surface);
  if(index===6) {
    s.box(p,0,roof+1.136,-2.16,2.441,2.23,2.64,face);
    s.tube(p,0,roof+1.176,-.79,.856,.141,s.lamp('#ffedc1'),1,40).rotation.x=Math.PI/2;
    s.ring(p,0,roof+1.176,-.676,.824,.06,black);
    s.pole(p,[0,roof+1.176,-.65],[.205,roof+1.713,-.65],.044,black);
    s.pole(p,[0,roof+1.176,-.65],[-.387,roof+1.01,-.65],.048,black);
    s.cone(p,0,roof+2.996,-2.16,2.268,1.557,frames[index],4).rotation.y=Math.PI/4;
  } else if(index===8) {
    for(let n=0;n<3;n++) {
      const x=n*2-2;
      s.tube(p,x,roof+1.837,-3.15,.577,3.349,steel,.74,12);
      s.tube(p,x,roof+3.455,-3.15,.449,.178,s.lamp('#ff695f'));
    }
  } else {
    for(let i=0;i<2;i++) {
      const x=2.14+i*1.486;
      s.box(p,x,roof+.751,-2.737,1.283,.844,1.143,'#677e88');
      s.shadow(p,x,roof+.416,-2.717,2.748,2.587,.67);
      s.tube(p,x,roof+.767,-2.15,.324,.087,black).rotation.x=Math.PI/2;
      for(let j=-2;j<=2;j++) s.box(p,x,roof+.767+j*.113,-2.08,.653,.03,.044,steel);
    }
    const mast=-2.73;
    s.tube(p,mast,roof+1.479,-3.615,.046,2.621,s.metal(steel));
    s.box(p,mast,roof+2.019,-3.615,1.683,.045,.072,steel);
    s.box(p,mast,roof+2.351,-3.615,.774,.042,.068,steel);
    s.ball(p,mast,roof+2.795,-3.615,.066,s.lamp('#ff504d'));
    s.light(p,mast,roof+2.797,-3.5,.9,.9,'#ff4751',.498);
    if (index%3===2 || index===15) {
      const x=-1.24, y=roof+1.821;
      s.tube(p,x,y,-4.3,.942,1.735,'#855a49',1,12);
      s.cone(p,x,y+1.113,-4.3,1.13,.572,'#453a40',12);
      for (let i=-1;i<=1;i++)s.tube(p,x,y+i*.681,-4.3,.96,.092,steel,1,12);
      for(const d of [-1,1])s.pole(p,[x+d*.94,roof+.43,-3.72],[x+d*.72,y-.83,-3.72],.061,steel);
    }
  }
}

export function storefront(s:Workshop,index:number,season:Season,holidays:boolean) {
  const p=s.group(s.root);
  const rnd=randomSequence(113+index);
  store(s,p,index);
  upper(s,p,index,fronts[index],holidays);
  // Pavement, curb, fine seams, a drain, crossing and split lane paint.
  s.box(p,0,.088,-1.719,block,.276,11.86,'#626e7b');
  for(let i=-5;i<5;i++) {
    for(let j=0;j<2;j++) s.box(p,(i+.5)*1.18,.25,2.27+j*1.186,1.162,.059,1.17,finish(s,'flagstone',['#727b86','#808894','#7b828e'][Math.floor(rnd()*3)]));
    s.box(p,(i+.5)*1.18,.122,4.139,1.159,.251,.281,finish(s,'kerb','#a2acb8'));
  }
  for(let i=0;i<8;i++)s.box(p,-2.486+i*.087,.006,4.417,.035,.01,.238,black);
  if(index%2===0 || index===15) lantern(s,p,-4.987,3.683);
  if(index%2===1 || index===0) tree(s,p,5.867,2.517,season,index,holidays);
  for(const dir of [-1,1]){
    s.tube(p,dir*2.765,.589,3.841,.08,.644,black);
    s.shadow(p,dir*2.765,.294,3.841,.671,.548,.68);
    s.tube(p,dir*2.765,.818,3.841,.086,.073,s.lamp('#dfaf58',.75));
  }
  if(holidays||index%4===0) {
    const coord=(i:number)=>[-5.9+i*.59,6.236+.583*(i/10-1)**2,2.99];
    for(let i=0;i<20;i++) {
      const [x,y,z]=coord(i);
      s.pole(p,[x,y,z],coord(i+1),.012,black,4);
      s.tube(p,x,y-.055,z,.019,.118,black,1,4);
      s.ball(p,x,y-.144,z,.032,s.lamp(i%2?'#fff4d9':'#ffb873',2),true);
      if(i%2===1) s.light(p,x,y-.151,z+.049,.331,.331,'#ffa651',.38);
    }
  }
  s.pack(p);
  return p;
}
