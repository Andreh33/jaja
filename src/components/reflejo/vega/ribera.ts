import * as T from 'three';
import { riversReady, type Rivers } from './cauces';
import { clump, duck, heron, skiff, willow } from './ribera-modelos';

const { abs, sin, cos, atan2, floor, hypot, min, max } = Math;
const key = (i:number,j:number) => i*1024+j;
const span = 160;
const cell = (x:number) => floor(x/span);
type Segment = { x:number; z:number; u:number; v:number; length:number; wet:number };
type Site = { x:number; z:number; dx:number; dz:number; side:number; phase:number; type:number };
type Cell = { channels:Segment[]; sites:Site[] };

function inside(loop:number[],x:number,z:number){
  let odd=false;
  for(let i=0,k=loop.length-2;i<loop.length;k=i,i+=2){
    const a=loop[i+1], b=loop[k+1];
    if((a>z)!==(b>z) && x<loop[i]+(loop[k]-loop[i])*(z-a)/(b-a)) odd=!odd;
  }
  return odd;
}

// Keep land, reeds and floats in the same coordinate system as the IGN
// river mesh. Named perennial water only, excluding islands and dry meanders.
function habitat(data:Rivers){
  const grid = new Map<number, Cell>();
  function bin(i:number,j:number){
    const id=key(i,j);
    let b=grid.get(id);
    if(!b){b={channels:[],sites:[]};grid.set(id,b);}
    return b;
  }
  const lake=data.rows.find(row=>data.names[row[0]]==='Embalse de los Canchales');
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
  if(lake)for(let i=0;i<lake[3].length;i+=2){
    const x=lake[3][i]*.1,z=lake[3][i+1]*.1;
    west=min(west,x);north=min(north,z);east=max(east,x);south=max(south,z);
  }
  function reservoir(x:number,z:number){
    if(!lake || x<west || x>east || z<north || z>south || !inside(lake[3],x*10,z*10))return false;
    for(const hole of lake[4]??[])if(inside(hole,x*10,z*10))return false;
    return true;
  }
  function water(x:number,z:number){
    if(reservoir(x,z))return true;
    const b=grid.get(key(cell(x),cell(z)));
    if(b)for(const e of b.channels){
      const a=x-e.x,c=z-e.z,t=a*e.u+c*e.v;
      if(t>=0 && t<=e.length && abs(a*e.v-c*e.u)<e.wet)return true;
    }
    return false;
  }
  let seed=18713;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function put(x:number,z:number,dx:number,dz:number,side:number,type:number){
    bin(cell(x),cell(z)).sites.push({x,z,dx,dz,side,type,phase:rnd()*64});
  }
  function shore(line:number[],width:number,island=false){
    const pond=width===0;
    let area=0;
    if(pond)for(let i=0,j=line.length-2;i<line.length;j=i,i+=2)
      area+=line[j]*line[i+1]-line[i]*line[j+1];
    const bank=(area>0?1:-1)*(island?-1:1);
    let distance=2+rnd()*6,boat=52+rnd()*170,birds=11+rnd()*50;
    for(let i=0;i<line.length-(pond?0:2);i+=2){
      const j=(i+2)%line.length,x=line[i]*.1,z=line[i+1]*.1;
      const a=line[j]*.1-x,b=line[j+1]*.1-z,length=hypot(a,b);
      if(length<.01)continue;
      const u=a/length,v=b/length;
      if(!pond){
        const e={x,z,u,v,length,wet:width*.037};
        for(let l=cell(x+min(0,a)-10);l<=cell(x+max(0,a)+10);l++)
          for(let k=cell(z+min(0,b)-10);k<=cell(z+max(0,b)+10);k++)
            bin(l,k).channels.push(e);
      }
      while(distance<length){
        const px=x+u*distance,pz=z+v*distance;
        const side=pond?bank:rnd()<.5?1:-1;
        const edge=pond?0:width*.037;
        put(px+v*side*edge,pz-u*side*edge,u,v,side,0);
        if(!pond && rnd()<.5)put(px-v*side*edge,pz+u*side*edge,u,v,-side,0);
        const inset=pond?11+rnd()*12:0;
        const wx=px-v*side*inset,wz=pz+u*side*inset;
        // Don't moor on short chords crossing the shore at a tight turn.
        if(distance>5 && distance<length-6 && (distance>=boat || distance>=birds) &&
          (!pond || (reservoir(wx,wz) && reservoir(wx+6*u,wz+6*v) && reservoir(wx-6*u,wz-6*v)))){
          if(distance>=boat){
            put(wx,wz,u,v,side,1);
            boat=distance+210+rnd()*180;
          }else{
            put(wx,wz,u,v,side,2);
            birds=distance+53+rnd()*59;
          }
        }
        distance+=4+rnd()*10;
      }
      distance-=length;boat-=length;birds-=length;
    }
  }
  for(const [name,kind,width,line] of data.rows)
    if(kind===1 && data.names[name]==='Río Guadiana')shore(line,width);
  if(lake){
    shore(lake[3],0);
    for(const island of lake[4]??[])shore(island,0,true);
    // Open-water sites remain visible from a boat far from any shore.
    for(let i=west+38;i<east;i+=174)for(let j=north+38;j<south;j+=174){
      const x=i+96*rnd(),z=j+96*rnd(),a=rnd()*6.28;
      if(reservoir(x,z) && reservoir(x+9,z) && reservoir(x-9,z) && reservoir(x,z+9) && reservoir(x,z-9))
        put(x,z,cos(a),sin(a),1,rnd()<.29?1:2);
    }
  }
  return {grid,water};
}
let cached:ReturnType<typeof habitat>|undefined;
function available(){
  const data=riversReady();
  return data && (cached??=habitat(data));
}
export function aguaDePesca(x:number,z:number):boolean{
  return available()?.water(x,z)??false;
}

function life(mobile:boolean){
  const time={value:0};
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89});
  mat.customProgramCacheKey=()=>'vegas-ribera-v1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.bankTime=time;
    shader.vertexShader='attribute float coat; uniform float bankTime;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      if(coat>.5 && coat<1.5){
        float a=sin(bankTime*6.32)*.65*smoothstep(-.46,.21,sin(.84*bankTime));
        transformed.y+=abs(position.x)*sin(a);
        transformed.x*=cos(a);
      }else if(coat>1.5){
        float phase=bankTime*1.73+dot(instanceMatrix[3].xz,vec2(.219,.314));
        transformed.x+=.048*sin(phase+position.y*.59)*min(1.,max(0.,position.y));
      }`);
  };
  const group=new T.Group();
  group.name='Vegas Bajas · Vida de ribera';
  function batch(name:string,g:T.BufferGeometry,limit:number,dynamic=false){
    const mesh=new T.InstancedMesh(g,mat,limit);
    mesh.name=name;mesh.count=0;mesh.visible=false;
    // Live instances already limited to the player's immediate neighbourhood.
    mesh.frustumCulled=false;
    if(dynamic)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  }
  const reed=batch('Espadañas',clump(mobile),mobile?94:192);
  const tree=batch('Sauces',willow(mobile),mobile?14:28);
  const boat=batch('Pescadores',skiff(mobile),mobile?2:4,true);
  const pair=batch('Ánades',duck(),mobile?8:16,true);
  const bird=batch('Garzas',heron(),mobile?2:4,true);
  const animated=[boat,pair,bird],all=[...animated,reed,tree];
  const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3();
  function add(mesh:T.InstancedMesh,x:number,y:number,z:number,yaw:number,scale:number,pitch=0,roll=0){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    q.setFromEuler(e.set(pitch,yaw,roll,'YXZ'));
    m.compose(p.set(x,y,z),q,s.setScalar(scale));
    mesh.setMatrixAt(mesh.count++,m);
  }
  function shore({x,z,dx,dz,side,phase:t}:Site){
    const n=2+floor(3*abs(sin(t)));
    for(let i=0;i<n;i++){
      const a=i-.5*n,b=.51*sin(t+4*i);
      add(reed,x+dx*a+dz*b,.056,z+dz*a-dx*b,t+3.1*i,.99+.32*cos(t+i));
    }
    if(sin(t)>.42){
      const d=(3.91+1.23*sin(4*t))*side;
      add(tree,x+dz*d,.003,z-dx*d,t,1.14+.34*cos(t*4));
    }
  }
  function swim({x,z,dx,dz,phase:t,type}:Site,elapsed:number,night:number){
    const a=atan2(dx,dz),b=t+elapsed*.21;
    if(type===1){
      add(boat,x+.19*cos(b),.051+.012*sin(6*b),z+.23*sin(b),a+.096*sin(b),1,.008*cos(6*b),.021*sin(b*5));
      return;
    }
    for(let i=0;i<2;i++){
      const u=b+.31*i,w=3.64*sin(u),v=(1.03+.63*i)*cos(u);
      add(pair,x+dx*w-dz*v,.058+.007*cos(13*u),z+dz*w+dx*v,a+atan2((1.03+.63*i)*sin(u),3.64*cos(u)),
        i?.85:1,.056*sin(u*7));
    }
    if(night<.76 && sin(t)>.04){
      const u=.235*elapsed+t;
      add(bird,x+25*dx*sin(u)-13*dz*cos(u),6.2+1.51*sin(2*u),z+25*dz*sin(u)+13*dx*cos(u),
        a+atan2(13*sin(u),25*cos(u)),1,.087*cos(2*u),-.13-.13*sin(u)**2);
    }
  }
  return {group,shore,swim,start(t:number,refresh:boolean){
    time.value=t;
    for(const mesh of refresh?all:animated)mesh.count=0;
  },end(refresh:boolean){
    for(const mesh of refresh?all:animated){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
    }
  },dispose(){
    group.removeFromParent();
    for(const mesh of all){mesh.dispose();mesh.geometry.dispose();}
    mat.dispose();
  }};
}

export function ribera(scene:T.Scene,mobile:boolean){
  const sites:Site[]=[],moving:Site[]=[];
  let oldX=Infinity,oldZ=Infinity;
  let local:ReturnType<typeof life>|undefined;
  const radius=mobile?119:181;
  function update(x:number,z:number,elapsed:number,night:number){
    const area=available();
    if(!area)return;
    const refresh=(oldX-x)**2+(oldZ-z)**2>17*17;
    if(refresh){
      oldX=x;oldZ=z;sites.length=moving.length=0;
      const square=(a:Site)=>(a.x-x)**2+(a.z-z)**2;
      for(let i=cell(x-radius);i<=cell(x+radius);i++)for(let j=cell(z-radius);j<=cell(z+radius);j++){
        const bucket=area.grid.get(key(i,j));
        if(bucket)for(const a of bucket.sites)if(square(a)<radius*radius)sites.push(a);
      }
      if(!sites.length){if(local)local.group.visible=false;return;}
      sites.sort((a,b)=>square(a)-square(b));
      if(!local){local=life(mobile);scene.add(local.group);}
      local.group.visible=true;
    }
    if(!local?.group.visible)return;
    local.start(elapsed,refresh);
    if(refresh)for(const a of sites){
      if(a.type===0)local.shore(a);
      else moving.push(a);
    }
    for(const a of moving)local.swim(a,elapsed,night);
    local.end(refresh);
  }
  return {update,dispose(){local?.dispose();local=undefined;sites.length=moving.length=0;}};
}
