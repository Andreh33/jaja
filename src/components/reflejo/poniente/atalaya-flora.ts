import {p,type Frame} from '../city/kit';
import {westHeight as height} from './terrain';
import {paseo} from './atalaya-paseo';

const {cos,sin,hypot,PI}=Math;
const tau=2*PI;
const gradient=(x:number,z:number)=>hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5));
const stone=['#aa9583','#bdaf99','#d0bfa1','#bbac8d','#b3987a'];

function clearance(x:number,z:number,r:number){
  if(x-r<-221||x+r>-136||z-r<-169||z+r>-86)return false;
  if(hypot(x+195,z+138)<13.62+r||hypot(x+155,z+97)<7.69+r)return false;
  if(z>-95-r&&Math.abs(x+155)<6.31+r)return false;
  // Keep the summit spur and the annular eclipse sightline open.
  if(x<-202.5+r&&x>-213.7-r&&z>-129.8-r&&z<-103.2+r)return false;
  if(x>-202&&Math.abs(z+147.288)<1.9+r&&x<-167)return false;
  for(let i=1;i<paseo.length;i++){
    const [xa,za]=paseo[i-1],[xb,zb]=paseo[i];
    const u=xb-xa,v=zb-za,t=Math.max(0,Math.min(1,((x-xa)*u+(z-za)*v)/(u*u+v*v)));
    if(hypot(x-xa-t*u,z-za-t*v)<2.842+r)return false;
  }
  return true;
}

export function foothills(f:Frame){
  let seed=38127;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const spin=()=>tau*rand();
  const claims:{x:number;z:number;r:number}[]=[];
  function claim(x:number,z:number,r:number,pad=r){
    if(!clearance(x,z,pad))return false;
    for(const c of claims)if((x-c.x)**2+(z-c.z)**2<(r+c.r)**2)return false;
    claims.push({x,z,r});
    return true;
  }
  // Formal cypress pairs mark turns. On the slopes, broader umbrella
  // pines break up the skyline in small, wind-pruned groups.
  function tree(x:number,z:number,h:number,cypress:boolean){
    const y=height(x,z),g=gradient(x,z);
    if(g>1.82||!claim(x,z,h*(cypress?.151:.292),h*(cypress?.228:.65)))return false;
    const w=h*(cypress?.041:.067);
    const sunk=w*(.78+g*.59);
    const bole=h*(cypress?.596:.77);
    const group='meridian-grove-'+claims.length;
    const a=spin();
    const trunk=f.box(x,y+(bole-sunk)/2,z,w,bole+sunk,w,p.timber,
      {shape:'westPine',group,map:'corteza',ry:a});
    if(cypress){
      const size=h*(.16+rand()*.064);
      f.orb(x,y+h*.54,z,size,h*.936,size*.972,p.pine,{group,foliage:'cypress',ry:spin()});
    }else{
      const t=f.trimOn(trunk,'medium');
      const d=h*(.618+.142*rand());
      f.orb(x,y+bole,z,d,h*.392,d*.798,p.pine,{group,foliage:'pinar',ry:a});
      for(let j=0;j<3;j++){
        const angle=a+j*tau/3+.59*rand(),run=h*(.197+.096*rand()),rise=h*(.225+.087*rand());
        const root=y+bole-rise-h*.038;
        t.box(x+cos(angle)*run*.51,root+rise*.486,z-sin(angle)*run*.51,1.14*run,1.217*rise,.644*run,p.walnut,
          {shape:'westBough',ry:angle,map:'corteza'});
        f.orb(x+cos(angle)*run,root+rise,z-sin(angle)*run,.478*h,h*.272,.394*h,p.leaf,
          {group,foliage:'pinar',ry:angle,detail:'medium'});
      }
    }
    return true;
  }
  for(const [x,z,h] of [
    [-163.4,-91.08,7.52],[-168.6,-91.17,8.52],[-173.89,-91.64,9.3],
    [-163.36,-102.72,7.62],[-168.84,-102.73,8.36],[-174.11,-103.08,8.68],
    [-146.611,-90.39,7.62],[-146.721,-95.31,7.39],[-146.641,-100.36,8.29],
    [-207.18,-149.56,6.85],[-188.63,-152.29,6.55],
    [-180.86,-129.682,5.84],[-181.08,-133.2,6.735],
  ])tree(x,z,h,true);

  function cliff(x:number,z:number){
    const g=gradient(x,z);
    const w=1.28+rand()*1.923+Math.min(g,2)*.825;
    const d=w*(.457+rand()*.24);
    if(!claim(x,z,w*.416,w*.65))return false;
    const a=Math.atan2(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))+.391*(rand()-.5);
    const y=height(x,z);
    let toe=y;
    for(const side of [-.42,0,.42])toe=Math.min(toe,height(x+cos(a)*w*side-sin(a)*d*.46,z-sin(a)*w*side-cos(a)*d*.46));
    const top=y+w*(.256+rand()*.39),bottom=toe-w*.24;
    const host=f.box(x,(top+bottom)*.5,z,w,top-bottom,d,['stone',stone[Math.floor(rand()*stone.length)]],
      {shape:'westKarst',ry:a,map:'granito'});
    const trim=f.trimOn(host,'medium');
    for(let i=0;i<6;i++){
      const u=(rand()-.5)*1.517*w,v=(rand()-.552)*1.341*d;
      const xx=x+cos(a)*u+sin(a)*v,zz=z-sin(a)*u+cos(a)*v;
      const size=w*(.089+rand()*.237);
      if(!clearance(xx,zz,size*.811))continue;
      trim.box(xx,height(xx,zz),zz,size,.731*size,.84*size,i%3?p.stone:p.cream,{ry:spin(),shape:'westScree',map:'granito'});
    }
    return true;
  }
  function herbs(x:number,z:number){
    if(gradient(x,z)>1.65||!claim(x,z,.843,.961))return false;
    const agave=rand()<.263,lavender=rand()<.491;
    const w=.784+rand()*.476;
    const stem=f.box(x,height(x,z)+w*.269,z,w,.779*w,w,agave?['plant','#799c85']:p.leaf,
      agave?{shape:'westAgave',solid:false,ry:spin()}:{foliage:'jara',ry:spin()});
    const t=f.trimOn(stem,'medium');
    const angle=spin();
    for(let j=0;j<7;j++){
      const a=angle+j*2.39,r=w*(.378+rand()*1.381);
      const u=x+r*cos(a),v=z+r*sin(a),s=w*(.237+rand()*.619);
      if(!clearance(u,v,s*.776)||gradient(u,v)>1.65)continue;
      const flowers=lavender&&j%3!==0;
      t.box(u,height(u,v)+s*.246,v,s,s*.83,s,['plant',flowers?'#d4d7e1':'#b59d61'],
        {shape:flowers?'westLavender':'westGarrigue',ry:spin(),detail:j<4?'medium':'near'});
    }
    return true;
  }
  const scatter=(n:number,place:(x:number,z:number)=>boolean)=>{
    for(let i=0;i<1000&&n;i++){
      const x=-219+rand()*81,z=-166+rand()*78;
      if(place(x,z))n--;
    }
  };
  scatter(43,(x,z)=>tree(x,z,4.32+rand()*4.529,false));
  scatter(91,cliff);
  scatter(135,herbs);
}
