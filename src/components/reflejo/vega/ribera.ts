import * as T from 'three';
import { riversReady, type Rivers } from './cauces';
import { clump, duck, heron, skiff, eucalyptus, aquaticPlants, distantGrove } from './ribera-modelos';
import { crown } from '../orchard';
import { valleyReady, field, sector } from './data';
import { channelStart,channelEnd,incision,streamZ } from './cabrillas-lecho';
import { occupiedLand } from './resguardos';

const { abs, sin, cos, atan2, floor, hypot, min, max } = Math;
const key = (i:number,j:number) => i*1024+j;
const span = 160;
const cell = (x:number) => floor(x/span);
type Segment = { x:number; z:number; u:number; v:number; length:number; wet:number; joinStart:boolean; joinEnd:boolean };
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
      if(t>=-.0001 && t<=e.length+.0001 && abs(a*e.v-c*e.u)<e.wet)return true;
      // Join adjacent segments at the bends. Never send a swimmer back to
      // land for one frame when the perpendicular projection crosses a knot.
      if(t<0?e.joinStart:t>e.length&&e.joinEnd){
        const overshoot=t<0?-t:t-e.length;
        if(overshoot<e.wet*.65 && (a*e.v-c*e.u)**2+overshoot**2<(e.wet*.96)**2)return true;
      }
    }
    return false;
  }
  let seed=18713;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function put(x:number,z:number,dx:number,dz:number,side:number,type:number){
    bin(cell(x),cell(z)).sites.push({x,z,dx,dz,side,type,phase:rnd()*64});
  }
  const rows=data.rows.filter(([name,kind])=>kind===1 && data.names[name]==='Río Guadiana');
  const joints=new Map<number,number>();
  const knot=(x:number,z:number)=>x*1000000+z;
  for(const [,,,line] of rows){
    for(const i of [0,line.length-2]){
      const id=knot(line[i],line[i+1]);
      joints.set(id,(joints.get(id)??0)+1);
    }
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
        const e={x,z,u,v,length,wet:width*.037,
          joinStart:i>0||(joints.get(knot(line[i],line[i+1]))??0)>1,
          joinEnd:j<line.length-2||(joints.get(knot(line[j],line[j+1]))??0)>1};
        for(let l=cell(x+min(0,a)-10);l<=cell(x+max(0,a)+10);l++)
          for(let k=cell(z+min(0,b)-10);k<=cell(z+max(0,b)+10);k++)
            bin(l,k).channels.push(e);
      }
      while(distance<length){
        const px=x+u*distance,pz=z+v*distance;
        const side=pond?bank:rnd()<.5?1:-1;
        const edge=pond?0:width*.037;
        put(px+v*side*edge,pz-u*side*edge,u,v,side,0);
        if(!pond)put(px-v*side*edge,pz+u*side*edge,u,v,-side,0);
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
  for(const [,,width,line] of rows)shore(line,width);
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

/** Simulation metres, before the terrain shader's camera-relative rise. */
export function aguaNavegable(x:number,z:number):number|undefined{
  if(x>350&&x<5500&&z>-1000&&z<2200)return;
  if(aguaDePesca(x,z))return .047;
}

export function nivelDeNado(x:number,z:number):number|undefined{
  if(x>channelStart+.4&&x<channelEnd&&z>382&&z<481&&abs(z-streamZ(x))<1.09){
    const cut=incision(x);
    if(cut>1.3)return .047-cut;
  }
  return aguaNavegable(x,z);
}

function launch(x:number,z:number){
  return (x-3805.8)**2+(z-4508.7)**2<7.7**2 || (x-4075.7)**2+(z-4432.5)**2<8.5**2 ||
    (x-11174.47)**2+(z+7315.89)**2<6**2;
}

// Evaluate the roadside setback just when a new bank comes into view.
function planting(x:number,z:number){
  if(occupiedLand(x,z,5)||launch(x,z)||aguaDePesca(x,z))return false;
  const data=valleyReady();
  if(!data)return true;
  const a=field(x),b=field(z);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
    const tile=data.tiles[sector(i,j)];
    if(!tile)continue;
    for(const [u,v,p,q,w] of tile[1]){
      const dx=p-u,dz=q-v;
      const k=max(0,min(1,((100*x-u)*dx+(100*z-v)*dz)/(dx*dx+dz*dz||1)));
      if((100*x-u-k*dx)**2+(100*z-v-k*dz)**2<(.5*w+232)**2)return false;
    }
  }
  return true;
}

function life(mobile:boolean,canopy:T.Texture){
  const time={value:0};
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89});
  mat.customProgramCacheKey=()=>'vegas-ribera-v2';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.bankTime=time;
    shader.vertexShader='attribute float coat; uniform float bankTime;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      if(coat>.5 && coat<1.5){
        float launch=1.-smoothstep(.5,4.,instanceMatrix[3].y);
        float a=sin(bankTime*7.82)*.69*max(launch,smoothstep(-.46,.21,sin(.84*bankTime)));
        float lift=smoothstep(.57,.98,instanceMatrix[3].y);
        transformed.y+=abs(position.x)*mix(-.103,sin(a),lift);
        transformed.z-=.19*abs(position.x)*(1.-lift);
        transformed.x*=mix(.139,cos(a),lift);
      }else if(coat>3.5){
        float angle=(1.-smoothstep(.59,1.77,instanceMatrix[3].y))*1.36;
        transformed.y+=sin(angle)*(position.z+.23);
        transformed.z=(position.z+.23)*cos(angle)-.23;
      }else if(coat>2.5){
        transformed.y+=.007*sin(bankTime*2.7+position.z+instanceMatrix[3].x);
      }else if(coat>1.5){
        float phase=bankTime*1.73+dot(instanceMatrix[3].xz,vec2(.219,.314));
        transformed.x+=.048*sin(phase+position.y*.59)*min(1.,max(0.,position.y));
      }`);
  };
  const group=new T.Group();
  group.name='Vegas Bajas · Vida de ribera';
  function batch(name:string,g:T.BufferGeometry,limit:number,dynamic=false,material=mat){
    const mesh=new T.InstancedMesh(g,material,limit);
    mesh.name=name;mesh.count=0;mesh.visible=false;
    // Live instances already limited to the player's immediate neighbourhood.
    mesh.frustumCulled=false;
    if(dynamic)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  }
  const grove=eucalyptus(mobile);
  const leafMat=new T.MeshStandardMaterial({map:canopy,vertexColors:true,side:T.DoubleSide,roughness:.89,alphaTest:.32});
  leafMat.customProgramCacheKey=()=>'vegas-eucalipto-v1';
  leafMat.onBeforeCompile=shader=>{
    shader.uniforms.bankTime=time;
    shader.vertexShader='uniform float bankTime;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      float phase=bankTime*1.07+dot(instanceMatrix[3].xz,vec2(.073,.131));
      transformed.x+=(.066*sin(phase+.213*position.y)+.026*sin(2.94*phase+position.z))*smoothstep(3.,11.,position.y);
      `);
  };
  const bark=batch('Eucaliptos · troncos',grove.bark,mobile?98:188);
  const skyline=batch('Arboledas de fondo',distantGrove(),mobile?124:180,false,leafMat);
  const leaves=batch('Eucaliptos · copas',grove.leaves,bark.instanceMatrix.count,false,leafMat);
  bark.castShadow=true;
  leaves.receiveShadow=true;
  const floating=batch('Nenúfares',aquaticPlants(mobile),mobile?34:73);
  const reed=batch('Espadañas',clump(mobile),mobile?158:305);
  const tree=batch('Matorral de ribera',crown({x:1,y:0,z:0,w:1,d:1,h:1,foliage:'orange',
    surface:'plant',color:'#687a42'},true),mobile?67:114,false,leafMat);
  const boat=batch('Pescadores',skiff(mobile),mobile?2:4,true);
  const pair=batch('Ánades',duck(),mobile?8:16,true);
  const bird=batch('Garzas',heron(),mobile?2:4,true);
  const animated=[boat,pair,bird],all=[...animated,reed,tree,bark,leaves,floating,skyline];
  let flight:{from:Site;to:Site;start:number;duration:number}|undefined;
  let nextFlight=0;
  const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3();
  function add(mesh:T.InstancedMesh,x:number,y:number,z:number,yaw:number,scale:number,pitch=0,roll=0,width=scale){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    q.setFromEuler(e.set(pitch,yaw,roll,'YXZ'));
    m.compose(p.set(x,y,z),q,s.set(width,scale,width));
    mesh.setMatrixAt(mesh.count++,m);
  }
  function shore({x,z,dx,dz,side,phase:t}:Site,far:boolean){
    if(occupiedLand(x,z,3)||launch(x,z))return;
    if(far||bark.count===bark.instanceMatrix.count){
      if(skyline.count===skyline.instanceMatrix.count)return;
      const d=(6.3+2.31*sin(t))*side,u=x+dz*d,v=z-dx*d;
      if(planting(u,v))add(skyline,u,0,v,t,.99+.26*sin(3*t),0,0,1.31+.21*cos(t));
      if(far)return;
    }else if(skyline.count<(mobile?24:32)){
      // Fill the clearings behind the first line of trunks, leaving the
      // bank free for launching. Keep the wide crowns well off the path.
      const d=(14.5+3.1*cos(t))*side,u=x+dz*d,v=z-dx*d;
      if(planting(u,v)&&planting(u+dx*4,v+dz*4)&&planting(u-dx*4,v-dz*4)){
        add(skyline,u,0,v,t,.52+.19*sin(4*t),0,0,1.08+.22*cos(t));
      }
    }
    const n=2+floor(3*abs(sin(t)));
    for(let i=0;i<n;i++){
      const a=(i-.5*n)*(.58+.27*abs(sin(t))),b=.51*sin(t+4*i);
      add(reed,x+dx*a+dz*b,.054,z+dz*a-dx*b,t+3.1*i,1.22+.48*cos(t+i));
    }
    for(let i=0;i<2;i++){
      const d=(2.88+1.11*sin(t*4+i)+i*2.51)*side;
      const u=x+dz*d+dx*2.11*i,v=z-dx*d+dz*2.11*i;
      const h=2.68+1.71*sin(t+i);
      if(planting(u,v))add(tree,u,h*.34,v,t,h,.03,0,3.98+1.21*sin(t*4+i));
    }
    if(cos(3*t)>.03){
      const d=(1.34+.63*sin(7*t))*side;
      if(aguaDePesca(x-dz*d,z+dx*d))add(floating,x-dz*d,.076,z+dx*d,t,.93+.42*cos(t));
    }
    for(let i=0;i<3 && bark.count<bark.instanceMatrix.count;i++){
      const phase=t+i*2.413;
      const d=(3.12+i*5.13+1.47*cos(phase))*side,j=3.64*sin(phase*1.8);
      const a=x+dz*d+dx*j,b=z-dx*d+dz*j;
      if(!planting(a,b))continue;
      const h=1.15+.29*sin(phase*1.4)+i*.081;
      const w=1.07+.19*sin(phase);
      const tilt=.03+.077*abs(cos(phase));
      const yaw=atan2(-dz*side,dx*side)+1.85*sin(phase);
      add(bark,a,.01,b,yaw,h,tilt,0,w);
      add(leaves,a,.01,b,yaw,h,tilt,0,w);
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
    if(night<.76 && !flight && sin(t)>.04){
      const u=.235*elapsed+t;
      add(bird,x+25*dx*sin(u)-13*dz*cos(u),6.2+1.51*sin(2*u),z+25*dz*sin(u)+13*dx*cos(u),
        a+atan2(13*sin(u),25*cos(u)),1,.087*cos(2*u),-.13-.13*sin(u)**2);
    }
  }
  // The flock chooses an actual second stretch of bank away from the
  // approaching walker or canoe and folds its wings there. A resting bird
  // takes off again only if approached, never on a repeating orbit.
  function flush(x:number,z:number,sites:Site[],elapsed:number,night:number){
    if(night>.76)return;
    if(flight && hypot(flight.to.x-x,flight.to.z-z)>154)flight=undefined;
    if(elapsed>=nextFlight && (!flight || elapsed>flight.start+flight.duration+4.4)){
      nextFlight=elapsed+.8;
      const wake=aguaDePesca(x,z);
      const range=wake?32:21;
      const bank=flight?.to??sites.find(s=>!s.type && hypot(s.x-x,s.z-z)<range);
      if(bank && hypot(bank.x-x,bank.z-z)<range){
        let target:Site|undefined, score=-Infinity;
        for(const site of sites) {
          if(site.type || launch(site.x,site.z))continue;
          const d=hypot(site.x-bank.x,site.z-bank.z);
          if(d<32 || d>81)continue;
          const away=hypot(site.x-x,site.z-z)-.54*abs(d-62)+3*sin(site.phase);
          if(away>score) { target=site; score=away; }
        }
        if(target)flight={from:bank,to:target,start:elapsed+(wake?.19:.74),
          duration:hypot(target.x-bank.x,target.z-bank.z)/(wake?8.1:6.8)};
      }
    }
    if(!flight)return;
    const {from,to,start,duration}=flight;
    for(let i=0;i<(mobile?2:3);i++){
      const age=elapsed-start-i*.267;
      const t=T.MathUtils.smoothstep(age,0,duration);
      const arch=sin(t*Math.PI);
      // Takeoff clears the reeds in the first two seconds even when
      // the destination is on the other side of a wide stretch of water.
      const lift=T.MathUtils.smoothstep(Math.min(age,duration-age),0,Math.min(2.26,duration*.49));
      const side=i*1.31-.7, across=.77+i*.38;
      const ax=from.x+from.dx*side-from.dz*from.side*across;
      const az=from.z+from.dz*side+from.dx*from.side*across;
      const bx=to.x+to.dx*side-to.dz*to.side*across;
      const bz=to.z+to.dz*side+to.dx*to.side*across;
      const bow=(6.1+i)*from.side;
      const yaw=atan2(bx-ax-from.dz*bow*Math.PI*cos(Math.PI*t),bz-az+from.dx*bow*Math.PI*cos(Math.PI*t));
      add(bird,ax+(bx-ax)*t-from.dz*bow*arch,.567+lift*(4.42+arch*.79+i*.7+.34*sin(19*t)),
        az+(bz-az)*t+from.dx*bow*arch,yaw,1.02-.033*i,-.16*sin(t*Math.PI*2),.11*arch);
    }
  }
  return {group,shore,swim,flush,start(t:number,refresh:boolean){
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
    leafMat.dispose();
    mat.dispose();
  }};
}

export function ribera(scene:T.Scene,mobile:boolean,canopy:T.Texture){
  const sites:Site[]=[],moving:Site[]=[];
  let oldX=Infinity,oldZ=Infinity,oldScale=1;
  let local:ReturnType<typeof life>|undefined;
  const near=mobile?119:181,radius=mobile?293:403;
  function update(x:number,z:number,elapsed:number,night:number,treeScale=1){
    const area=available();
    if(!area)return;
    // Switch to the existing silhouette earlier without cutting off the
    // horizon or changing water, birds and boats at lower quality.
    const moved=(oldX-x)**2+(oldZ-z)**2>17*17;
    if(moved){
      oldX=x;oldZ=z;sites.length=moving.length=0;
      const square=(a:Site)=>(a.x-x)**2+(a.z-z)**2;
      for(let i=cell(x-radius);i<=cell(x+radius);i++)for(let j=cell(z-radius);j<=cell(z+radius);j++){
        const bucket=area.grid.get(key(i,j));
        if(bucket)for(const a of bucket.sites)if(square(a)<(a.type?near*near:radius*radius))sites.push(a);
      }
      if(!sites.length){if(local)local.group.visible=false;return;}
      sites.sort((a,b)=>square(a)-square(b));
      if(!local){local=life(mobile,canopy);scene.add(local.group);}
      local.group.visible=true;
    }
    if(!local?.group.visible)return;
    const refresh=moved||oldScale!==treeScale;
    local.start(elapsed,refresh);
    if(refresh){
      oldScale=treeScale;
      // Both patches sit outside a four-metre casting lane at Los Canchales.
      if(abs(x-11174)<140 && abs(z+7316)<140) for(const side of [-1,1]) {
        const d=side>0?6.75:-6.85;
        local.shore({x:11175.95+.765*d,z:-7317.65+.644*d,dx:.765,dz:.644,side:-1,type:0,phase:2.1+d},false);
      }
      const limit=(near*treeScale)**2;
      for(const a of sites){
        if(a.type===0)local.shore(a,(a.x-oldX)**2+(a.z-oldZ)**2>limit);
        else if(moved)moving.push(a);
      }
    }
    local.flush(x,z,sites,elapsed,night);
    for(const a of moving)local.swim(a,elapsed,night);
    local.end(refresh);
  }
  return {update,dispose(){local?.dispose();local=undefined;sites.length=moving.length=0;}};
}
