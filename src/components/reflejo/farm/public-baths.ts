import * as T from 'three';
import type { Body,Ground } from '../ground';
import { batch,label } from './yard';
import { water } from './leisure';
import { distance,type Point } from './land';
import { municipal,caravan,recreationArea } from './municipal';

const cream='#f7edcf',rim='#fcf1d6',teal='#176365',blue='#11638a',brick='#ab542e';
const fir='#754730',wood='#b3794d',steel='#3b4341',sand='#d6c6a3',white='#eff5ed';
const cx=6.5,wetY=.97,halfX=8,halfZ=4;
type Builder=ReturnType<typeof batch>;

function basin({block,put}:Builder){
  // The longitudinal walls, coping and stair risers have real colliders.
  // The lane marks are ceramic inlays on the bottom, never obstacles.
  put(cx,.017,0,20,.034,12.7,sand);
  put(cx,.048,0,16.01,.026,8.01,'#8bd4ce');
  for(let i=-19;i<=19;i++)put(cx+i*.4,.064,0,.009,.005,8,'#45aaa9');
  for(let i=-9;i<=9;i++)put(cx,.064,i*.4,16,.005,.009,'#45aaa9');
  for(const z of [-2.57,0,2.57]){
    put(cx,.071,z,12,.006,.136,blue);
    for(const s of [-1,1])put(cx+s*6,.071,z,.128,.006,1.176,blue);
  }
  for(const s of [-1,1]){
    block(cx,.56,s*4.15,16.6,1.12,.3,cream);
    block(cx+s*8.15,.56,0,.3,1.12,8,cream);
    put(cx,.826,s*3.99,16,.21,.023,teal);
    put(cx+s*7.99,.826,0,.023,.21,8,teal);
    put(cx,.292,s*4.303,16.599,.235,.026,teal);
    put(cx+s*8.303,.292,0,.026,.235,8.56,teal);
    for(let i=-16;i<=16;i++)put(cx+i*.504,1.115,s*4.15,.492,.048,.414,rim);
    for(let i=-8;i<=8;i++)put(cx+s*8.15,1.115,i*.466,.417,.048,.452,rim);
    // Both sides of the entry steps are below the 34.5 cm stride limit.
    for(let i=0;i<3;i++){
      const top=.84-.28*i,x=cx-8.15+s*(.488+i*.676);
      block(x,top/2,0,.676,top,2.22,s>0?'#99d6d1':cream);
      put(x,top+.008,0,.632,.016,2.186,white);
      put(x+s*.241,top+.02,0,.048,.012,2.18,blue);
    }
    // Contrasting centre lane with two buoy strings.
    for(let i=-31;i<=31;i++)
      put(cx+i*.25,wetY+.012,s*1.29,.223,.118,.123,Math.abs(i)>22?brick:Math.abs(i)%6<3?white:blue,'leaf');
    for(const offset of [-6,6])
      put(cx+offset,1.16,s*4.15,.41,.054,.416,blue);
  }
}

function camper({block,put}:Builder){
  const x=-10,z=-7;
  const hull='#f1eddd',frame='#485759',accent='#318682',linen='#dbb977';
  // A 1.4 m open doorway. Stairs finish flush with the raised chassis.
  block(x,.432,z,7.44,.216,3.54,wood);
  for(let i=0;i<2;i++){
    const h=(i+1)*.18;
    block(x,h/2,z+2.685-i*.61,1.64,h,.61,hull);
    put(x,h+.005,z+2.921-i*.61,1.61,.01,.054,teal);
  }
  block(x,2.937,z,7.47,.139,3.49,hull);
  block(x,2.715,z+1.689,7.37,.337,.139,hull);
  block(x,1.72,z-1.696,7.37,2.36,.146,hull);
  // Rounded upper shell, rain lip and roof vent.
  for(const side of [-1,1]){
    const sx=x+side*2.186;
    block(x+side*3.633,1.71,z,.147,2.34,3.396,hull);
    block(sx,1.023,z+1.685,2.968,.966,.14,hull);
    block(sx,2.469,z+1.685,2.968,.174,.14,hull);
    put(sx,.992,z+1.768,2.965,.317,.039,accent);
    put(x+side*3.719,.994,z,.046,.314,3.45,accent);
    put(x+side*3.654,2.923,z,.246,3.51,.246,hull,'pole',0,Math.PI/2);
    put(x,2.933,z+side*1.684,.192,7.372,.192,hull,'pole',0,0,Math.PI/2);
    put(x+side*3.738,.347,z+1.184,.049,.297,.072,steel);
    put(x+side*3.738,.084,z+1.184,.332,.168,.337,fir);
    for(const a of [-1,1]){
      block(sx+a*1.184,1.939,z+1.685,.591,.878,.14,hull);
      put(sx+a*.847,1.938,z+1.743,.083,.948,.075,frame);
      put(sx,1.94+a*.441,z+1.743,1.768,.072,.077,frame);
      put(sx+a*.671,1.94,z+1.667,.25,.815,.047,linen);
      for(let j=0;j<4;j++)put(sx+a*(.571+j*.063),1.94,z+1.718,.031,.8,.036,'#e5c992');
      put(sx+a*.79,.39,z+1.747,.78,.309,.785,'#202927','pole',0,Math.PI/2);
      put(sx+a*.79,.39,z+1.916,.438,.088,.438,frame,'pole',0,Math.PI/2);
      put(sx+a*.79,.39,z+1.969,.285,.043,.285,hull,'pole',0,Math.PI/2);
      put(sx+a*.79,.39,z+1.997,.087,.043,.087,steel,'pole',0,Math.PI/2);
    }
    put(x+side*.702,1.537,z+1.735,.072,2.019,.113,frame);
    block(x+side*3.112,1.256,z+4.41,.054,2.512,.054,steel,'pole');
    put(x+side*3.112,2.562,z+3.073,.052,.054,2.76,frame,'box',0,.096);
    put(x+side*3.692,1.421,z+1.76,.133,.178,.099,'#a3392c');
  }
  put(x,.323,z+1.582,7.248,.142,.283,steel);
  put(x,.297,z+1.914,1.641,.232,.428,frame);
  put(x,.47,z+1.909,1.581,.132,.332,wood);
  put(x,3.028,z-.75,1.28,.116,.71,frame);
  for(let i=-4;i<=4;i++)put(x+i*.124,3.102,z-.75,.074,.04,.65,white);
  for(let i=-12;i<=12;i++){
    const dye=i%2?white:accent;
    put(x+i*.267,2.653,z+3.055,.267,.047,2.864,dye,'box',0,.097);
    put(x+i*.267,2.409,z+4.474,.268,.239,.052,dye);
  }
  // Bench, bed and galley, leaving an uninterrupted aisle.
  block(x-2.51,.748,z-.67,2.02,.413,1.466,fir);
  put(x-2.51,1.008,z-.67,2.05,.159,1.481,cream);
  put(x-2.17,1.104,z-.67,1.252,.082,1.494,accent);
  put(x-3.148,1.137,z-.678,.469,.223,1.155,white,'leaf');
  block(x+2.955,1.001,z-.047,1.125,.927,2.584,accent);
  put(x+2.946,1.479,z-.047,1.179,.073,2.621,wood);
  for(let i=-1;i<=1;i++){
    put(x+2.377,.983,z+i*.807,.046,.784,.754,cream);
    put(x+2.335,1.237,z+i*.807,.054,.044,.393,frame);
  }
  put(x+2.917,1.532,z-.625,.781,.04,.616,steel);
  put(x+2.921,1.559,z-.625,.617,.022,.472,'#90acb3');
  for(const d of [.213,.85])put(x+2.97,1.534,z+d,.464,.067,.464,'#242b27','pole');
  block(x-.207,.746,z-1.224,2.19,.412,.688,accent);
  put(x-.207,1.015,z-1.224,2.209,.151,.702,linen);
  put(x-.207,1.186,z-1.511,2.19,.499,.114,linen);
  for(const s of [-1,1]){
    put(x-.207+s*.684,1.234,z-1.333,.556,.374,.221,s>0?brick:accent,'leaf',0,.23,-s*.13);
    put(x+s*1.298,1.996,z-1.589,.116,1.116,.122,wood);
    put(x,1.997+s*.498,z-1.589,2.698,.12,.126,wood);
  }
  // A small landscape above the banquette and cupboards either side.
  put(x,1.992,z-1.602,2.563,1.043,.051,'#6fa5ae');
  put(x,1.706,z-1.555,2.48,.382,.024,'#96ac67');
  put(x+.623,2.13,z-1.553,.349,.045,.346,'#ffe5ab','pole',0,Math.PI/2);
  for(let i=0;i<5;i++)put(x-.99+.46*i,1.881,z-1.527,.48,.156+.12*Math.sin(i),.047,i%2?'#527149':'#627f6c','leaf');
  for(const s of [-1,1])for(let i=0;i<2;i++){
    const u=x+s*(1.943+1.047*i);
    put(u,2.475,z-1.348,1.033,.603,.493,wood);
    put(u,2.475,z-1.091,.967,.527,.044,hull);
    put(u,2.309,z-1.046,.287,.025,.062,frame);
  }
  put(x,2.836,z,.538,.066,.296,'#ffd688','light');
  put(x,.553,z+.637,1.245,.02,1.498,brick);
  for(let j=-4;j<=4;j++)put(x,.565,z+.637+j*.146,1.179,.009,.047,cream);
}

function garden({block,put}:Builder){
  // A path continues south to just before the existing rural road.
  put(-2.01,.014,22.58,2.96,.031,21.98,'#d7c6a2');
  put(-2.02,.016,9.43,27.38,.034,4.52,'#d7c6a2');
  put(-5.279,.023,.226,2.606,.037,14.151,'#d7c6a2');
  put(-10,.012,.59,7.89,.025,5.117,'#b89768');
  for(const x of [-4.25,.25])block(x,1.832,12,.148,3.66,.148,teal,'pole');
  block(-2,3.178,12,5.275,1.096,.139,teal);
  for(const s of [-1,1]){
    block(-2.12,1.41,s*1.059,.063,1.294,.063,steel,'pole');
    put(-1.585,1.998,s*1.059,.071,1.088,.071,steel,'pole',0,0,Math.PI/2);
    block(-1.05,1.398,s*1.059,.063,1.254,.063,steel,'pole');
    for(let i=0;i<6;i++){
      const x=-14+i*6.084,z=s*(12.42+Math.sin(i*2.38)*.263);
      if(s>0&&i===2)continue;
      const h=3.09+.66*Math.sin(i*3.825+s*2.441);
      block(x,h/2,z,.305,h,.308,fir,'pole');
      put(x,.02,z,4.91,.032,4.57,'#183522','shadow');
      for(let j=0;j<17;j++){
        const a=j*2.4+i;
        const r=.71+.816*Math.abs(Math.cos(i+j*3.12));
        put(x+Math.cos(a)*r,h+.581+(j%5)*.443,z+Math.sin(a)*r,2.12+Math.sin(i+j)*.5,2.222,2.115,
          ['#3b5f32','#456d38','#73864a','#618045','#748b42'][j%5],'leaf',a,.21,.69);
      }
    }
  }
  for(let i=0;i<3;i++){
    const x=.53+i*6.17,z=-7.987;
    block(x,1.139,z,.064,2.278,.064,steel,'pole');
    for(const s of [-1,1]){
      const u=x+s*1.133;
      block(u,.326,z,.848,.106,2.134,wood);
      for(let j=-3;j<=3;j++)put(u+j*.108,.403,z,.099,.063,2.03,j%2?white:i%2?brick:teal);
      put(u,.586,z-.72,.842,.091,.777,teal,'box',0,.49);
      for(const d of [-1,1])put(u,.17,z+d*.812,.671,.291,.097,fir);
    }
  }
}

export function publicBaths(scene:T.Scene,ground:Ground,dusk={value:0}){
  const b=batch(recreationArea);
  basin(b);camper(b);garden(b);
  const model=b.finish(),root=model.root;
  root.name='Vegas Bajas · Piscina municipal';
  const surface=water(cx,0,dusk,halfX*2,halfZ*2);
  root.add(surface.mesh);
  const parasol=new T.ConeGeometry(1.913,.632,16,1,true);
  const shade=new T.MeshStandardMaterial({color:'#e9954d',side:T.DoubleSide});
  const parasols=new T.InstancedMesh(parasol,shade,3);
  for(let i=0;i<3;i++)parasols.setMatrixAt(i,new T.Matrix4().makeTranslation(.53+i*6.17,2.312,-7.987));
  parasols.castShadow=parasols.receiveShadow=true;root.add(parasols);
  const signs=[
    label(root,'Piscina municipal',-2,3.176,12.076,5.18,teal),
    label(root,'La Vega',-10,2.437,-2.486,1.53,brick),
  ];
  scene.add(root);
  const unregister=ground.fixtures(model.parts);
  const drain=ground.pool(recreationArea.x+cx,recreationArea.z,halfX,halfZ,wetY);
  return {
    tick(epoch:number,rain:boolean,swimmer?:Point){surface.tick(epoch/1000,rain,swimmer);},
    dispose(){
      unregister();drain();surface.dispose();signs.forEach(drop=>drop?.());
      parasols.dispose();parasol.dispose();shade.dispose();model.dispose();
    },
  };
}

export function publicSpot(p:Point){
  if(distance(p,caravan)<7.79&&p.x<municipal.x)return caravan;
  const x=p.x-recreationArea.x,z=p.z-recreationArea.z;
  if(x>=-6.46&&x<=16.84&&z>=-10.16&&z<=12.86)return municipal;
}

export function municipalVisit(scene:T.Scene,ground:Ground,body:Body,dusk:{value:number}|undefined,notify:(message:string)=>void){
  let live:ReturnType<typeof publicBaths>|undefined;
  let armed=false,started=false,turn=false,lap=0;
  function reset(){armed=started=turn=false;lap=0;}
  function dispose(){live?.dispose();live=undefined;reset();}
  return {dispose,update(epoch:number,rain:boolean,playing:boolean,dt:number){
    if(distance(body,recreationArea)>(live?187:143)){if(live)dispose();return;}
    live??=publicBaths(scene,ground,dusk);
    live.tick(epoch,rain,body.swimming?body:undefined);
    const dx=body.x-recreationArea.x-cx,dz=body.z-recreationArea.z;
    if(!body.swimming||Math.abs(dx)>=halfX||Math.abs(dz)>=halfZ){reset();return;}
    if(!playing)return;
    if(dx<=-6)armed=true;
    if(!started&&armed&&dx> -6){started=true;notify('Nada hasta la marca azul del fondo y vuelve · 24 m');}
    if(started){
      lap+=dt;
      if(!turn&&dx>=6){turn=true;notify('¡Media vuelta! Regresa a la marca de los escalones');}
      if(turn&&dx<=-6){
        notify('24 m a nado · '+lap.toFixed(1).replace('.',',')+' s');
        reset();
      }
    }
  }};
}
