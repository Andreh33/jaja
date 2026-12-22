import * as T from 'three';
import { paintBar } from '../road-wear';
import { Yard } from './puebla';
import { edge,type Valley,type Shell } from './data';
import { bark, furnish,lens,tile,zinc,type Spray } from './avenidas-acabados';
import { bazarId,bazarOpening,parkingId,oranges } from './bazar-entrada';
import { warehouse,type as lettering } from './bazar-nave';

const {cos,sin,PI}=Math;
const ivory=0xf5eddb,white=0xf9f8ef,iron=0x303132,steel=0x848786,red=0xb7352b,slate=0x657579;
const blue=0x5384a0,stone=0xbda991;

function front(f:Yard,row:Shell,i:number){
  const p=edge(row,i,(i+1)%row[5][0]);
  f.place(p.x,p.z,-p.yaw);
  return p.w;
}

function balcony(f:Yard,x:number,narrow:boolean,mobile:boolean){
  const w=narrow?.839:1.524,h=narrow?1.273:2.144,y=narrow?5.718:5.282;
  f.box(x,y,.129,w+.249,h+.212,.141,0xded3ba);
  f.panel(x,y,.218,w+.116,h+.089,iron);
  f.panel(x,y,.227,w,h,slate,zinc);
  f.box(x,y,.25,.053,h,.029,white);
  const blind=narrow?.565:1.321;
  const top=y+.5*h;
  f.panel(x,top-.5*blind,.284,w,blind,white);
  for(let k=1;k<blind*11;k++)f.panel(x,top-k*.086,.299,w,.011,0xbfbeb2);
  f.box(x,y-h/2-.039,.218,w+.272,.09,.398,ivory);
  if(narrow)return;
  f.box(x,4.118,.392,w+.449,.173,.776,0xd3c2a8);
  f.box(x,4.227,.401,w+.482,.07,.791,ivory);
  for(const s of [-1,1]){
    f.box(x+s*.88,4.73,.468,.033,1.02,.051,iron);
    f.box(x+s*.88,5.193,.46,.046,.048,.574,iron);
    f.box(x,4.783+s*.412,.729,1.823,.046,.052,iron);
  }
  for(let j=-7;j<=7;j++){
    const u=x+j*.124;
    f.rod([u,4.247,.73],[u,5.193,.73],.014,iron,zinc,.014,4);
    if(!mobile)f.box(u,4.798,.731,.041,.092,.041,iron);
  }
}

function casing(f:Yard,w:number,l:number,r:number,h:number,top:number){
  for(const [a,b] of [[-w/2,l],[r,w/2]]){
    f.box((a+b)*.5,top*.5,.047,b-a,top,.116,red);
    f.box((a+b)*.5,.326,.121,b-a,.518,.104,stone);
    f.box((a+b)*.5,.597,.152,b-a,.053,.099,0xd1bda3);
  }
  f.box((l+r)*.5,(top+h)/2,.054,r-l,top-h,.115,red);
  for(const s of [-1,1])f.box((s<0?l:r)+s*.086,h*.5,.051,.172,h,.438,white);
  f.box((l+r)*.5,h+.092,.057,r-l+.344,.183,.464,white);
}

function store(f:Yard,row:Shell,mobile:boolean){
  for(const i of [1,2,3]){
    const w=front(f,row,i);
    f.box(0,5.667,.046,w+.036,3.456,.121,ivory);
    f.box(0,3.971,.137,w+.098,.131,.299,white);
    f.box(0,7.383,.112,w+.126,.201,.341,0xd6c6b5);
    f.box(0,7.512,.148,w+.141,.079,.412,white);
    if(i===1){
      // Two blue window bays flank the original walk-through entrance.
      casing(f,w,-.85,.85,2.29,3.959);
      for(const s of [-1,1]){
        const x=s*2.568;
        f.box(x,1.658,.154,2.655,2.132,.115,0x284659);
        f.panel(x,1.659,.228,2.531,2.007,blue);
        for(let j=-1;j<=1;j++)f.panel(x+j*.626,1.661,.246,.033,1.999,0x38596b);
        f.box(x,1.136,.247,2.527,.044,.023,0x456473);
        balcony(f,x,false,mobile);
      }
      f.box(0,3.344,.136,7.66,.814,.114,ivory);
      lettering(f,'CHINA HAO',0,3.345,.224,6.391,.584,0xcd231f,.077);
    }else if(i===2){
      const [l,r,h]=bazarOpening(row[4],2)!;
      casing(f,w,l,r,h,3.957);
      f.box(0,3.392,.139,w-.144,1.013,.129,white);
      lettering(f,'BAZAR',0,3.393,.229,7.316,.842,0xe4291e,.14);
      balcony(f,-2.523,false,mobile);balcony(f,0,true,mobile);balcony(f,2.523,false,mobile);
      f.box(.945,4.893,.393,.878,.537,.471,0xd9d8c8);
      f.panel(.792,4.898,.639,.432,.433,slate);
      for(let j=-4;j<=4;j++)f.panel(.792,4.899+.041*j,.647,.433,.012,ivory);
      for(const s of [-1,1]){
        const x=s*(r+.2015);
        for(let j=0;j<5;j++)f.box(x,.314+.408*j,-6.335,.403,.043,10.344,steel,zinc);
        f.box(s*(r+.389),1.032,-6.335,.026,1.922,10.344,0x7e7770);
        const tones=[0xb85939,0xd1bd90,0xa0b2b1,0x6a8964,0xc0ad76];
        const n=mobile?13:21;
        for(let j=0;j<n;j++)for(let k=0;k<4;k++){
          const h=.162+.202*f.random(),d=-1.173-10.293*(j+.5)/n;
          f.box(x,.339+.408*k+h*.5,d,.31,h,9.81/n,tones[(j+2*k+(s+1))%5]);
          if(!mobile)f.box(x-s*.163,.383+.408*k+h*.5,d,.012,.066,7.528/n,ivory);
        }
      }
      for(let j=0;j<6;j++){
        const d=-.59-2.041*j;
        f.box(0,2.962,d,2.574,.086,.173,steel,zinc);
        for(const s of [-1,1]){
          f.box(0,2.904,d+.061*s,2.481,.044,.033,white,lens);
          f.box(s*.947,3.274,d,.036,.568,.036,steel,zinc);
        }
      }
    }else{
      f.box(0,1.986,.046,w,3.94,.122,red);
      f.box(0,.348,.112,w,.564,.128,stone);
      f.box(.681,1.485,.17,1.465,2.772,.148,ivory);
      f.panel(.681,1.475,.257,1.227,2.663,0x3f5158);
      for(let j=-5;j<=5;j++)f.box(.681+.108*j,1.461,.284,.026,2.613,.046,iron);
      for(const y of [.269,1.125,2.591])f.box(.681,y,.297,1.208,.049,.048,iron);
      f.box(-.219,1.56,.209,.187,.384,.132,steel,zinc);
      balcony(f,-1.521,false,mobile);balcony(f,1.549,true,mobile);
    }
  }
}

function parking(f:Yard,row:Shell){
  const w=front(f,row,10),[l,r,h]=bazarOpening(row[4],10)!,mid=(l+r)/2;
  casing(f,w,l,r,h,4.149);
  f.box(0,4.113,.147,w+.066,.119,.342,ivory);
  for(const s of [-1,1]){
    const x=(s<0?l:r)+s*.064;
    f.box(x,1.655,-5.9,.128,3.16,11.8,ivory);
    f.box(x-s*.071,1.123,-5.913,.016,.236,11.77,red);
    f.box(x-s*.073,.226,-5.913,.019,.302,11.77,0x676863);
    paintBar(f,x-s*.283,.104,-5.91,.094,11.644,white);
  }
  f.box(mid,3.213,-5.9,r-l+.083,.153,11.8,0xb4afa8);
  for(let i=0;i<4;i++)f.box(mid,3.099,-1.693-2.728*i,2.352,.08,.113,white,lens);
  f.box(.769,2.689,.197,1.084,1.115,.123,white);
  f.panel(.769,2.689,.274,.997,1.038,0x145eab);
  lettering(f,'P',.769,2.681,.302,.787,.798,white,.036);
  f.box(-3.886,1.547,.167,6.023,2.996,.183,0x904237);
  for(let j=0;j<22;j++)f.box(-3.886,.151+.126*j,.274,5.854,.118,.049,0xb84234);
  f.box(-3.886,2.953,.23,6.026,.196,.411,0x7e372e);
  // A falling grade at the dropped kerb runs the full drive width.
  f.quad([l-.12,.109,.133],[l-.12,.109,4.683],[r+.12,.109,4.683],[r+.12,.109,.133],0xb8afa0);
  f.quad([l-.12,.109,4.683],[l-.12,.032,5.091],[r+.12,.032,5.091],[r+.12,.109,4.683],0xb2a894);
}

function street(f:Yard,heads:Spray[],mobile:boolean){
  const walk=[[3282.56,-373.97],[3285.48,-382.862],[3288.329,-391.661],
    [3295.126,-402.808],[3303.631,-409.431],[3316.366,-415.568],[3325.51,-419.82]];
  for(let i=1;i<walk.length;i++){
    const [a,b]=walk[i-1],[u,v]=walk[i];
    const w=f.face(u,v,a,b);
    // +Z points into the pavement. The stepped curb ends at the dropped access.
    const n=Math.ceil(w/1.125);
    for(let j=0;j<n;j++){
      const left=w*(j/n-.5),right=left+w/n;
      const z=f.point((left+right)*.5,0,0)[2];
      if(z> -389.85&&z< -383.86)continue;
      f.box((left+right)*.5,.066,0,w/n-.013,.112,.166,0xb4a893);
      paintBar(f,(left+right)*.5,.128,0,w/n-.024,.169,0xffbd30);
      f.quad([left,.092,.086],[left,.092,3.86],[right,.092,3.86],[right,.092,.086],0xcac1b2,tile);
    }
  }
  for(const [x,z] of oranges){
    f.place(x,z);
    f.rod([0,.076,0],[0,.145,0],.588,0xb8ae96,0,.542,9);
    f.rod([0,.143,0],[0,.161,0],.479,0x64533a,0,.49,9);
    f.rod([0,.146,0],[.088,1.788,0],.14,0x7c5c3a,bark,.108,8);
    for(let i=0;i<4;i++){
      const a=i*PI/2+x;
      f.rod([.076,1.493,0],[.715*cos(a),2.262,.761*sin(a)],.073,0x72583e,bark,.041,5);
    }
    heads.push([x,3.244,z,3.306,2.73,3.103,z,0x9ac062]);
    for(let k=0;k<(mobile?11:19);k++){
      const a=k*2.4+x,b=sin(z+k*1.72),r=1.293-.296*b*b;
      const u=r*cos(a),v=r*sin(a),h=3.083+.847*b;
      f.rod([u,h-.051,v],[u+.015,h+.048,v],.064,k%3?0xee8d24:0xfdac25,0,.048,5);
    }
  }
}

export function bazar(data:Valley,mobile:boolean,canopy:T.Texture):T.Group[]{
  const groups:T.Group[]=[];
  function make(name:string,f:Yard,heads:Spray[],id?:number,glass?:Yard){
    const g=new T.Group();
    g.position.set(3292,0,-399);g.name=name;
    if(id)g.userData.shellId=id;
    for(const batch of glass?[f,glass]:[f])for(let i=0;i<batch.pos.length;i+=3){
      batch.pos[i]-=g.position.x;batch.pos[i+2]-=g.position.z;
    }
    for(const h of heads){h[0]-=g.position.x;h[2]-=g.position.z;}
    furnish(g,f,heads,canopy,mobile);
    if(glass){
      const mat=new T.MeshStandardMaterial({color:0x9dc6d0,roughness:.144,metalness:.27,opacity:.216,
        transparent:true,depthWrite:false,side:T.DoubleSide});
      mat.forceSinglePass=true;
      const pane=new T.Mesh(glass.finish(),mat);
      pane.name='Lunas del escaparate';
      g.add(pane);
    }
    groups.push(g);
  }
  for(const [rows] of Object.values(data.tiles))for(const row of rows){
    if(row[4]===bazarId){
      const f=new Yard();
      store(f,row,mobile);
      make('Bazar · China Hao y vivienda',f,[],bazarId);
    }else if(row[4]===parkingId){
      const f=new Yard();
      parking(f,row);
      make('Bazar · aparcamiento',f,[],parkingId);
    }else if(row[4]===7146){
      const f=new Yard(),glass=new Yard();
      warehouse(f,glass,row,mobile);
      make('Bazar · frente Donoso Cortés',f,[],7146,glass);
    }
  }
  const f=new Yard(),heads:Spray[]=[];
  street(f,heads,mobile);
  make('Concepción Arenal · naranjos',f,heads);
  return groups;
}
