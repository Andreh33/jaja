import { road } from '../poniente/routes';
import type { Position } from './atlas';
import type { Valley } from './data';

type Junction = Position & { links: Edge[]; to?: Junction; cost: number; connected: boolean };
type Edge = { a: Junction; b: Junction; length: number; weight: number };
type Snap = Position & { edge: Edge; distance: number };
export type Directions = {
  line: Position[];
  distance: number;
  direct: boolean;
  turn: 'left' | 'right' | 'ahead' | 'finish';
  metres: number;
};
const gap = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z);
const cell = (x: number) => Math.floor(x / 80);

// District centre lines share a drawing with district-chart.ts. Split at
// actual junctions, excluding the water basin and the raised drawbridge.
function district(link: (a: Position, b: Position) => void, raised: boolean) {
  const across = [[-160,-130,130],[-76,-174,216],[-31,-130,130],[12,-130,130],[34,143,216],
    [35,-130,130],[62,-130,130],[87,-130,216],[109,-118,118],[144,-130,130]];
  const along = [[-130,-160,144],[130,-160,144],[143,-76,34],[216,-76,144],[-92,-55,26],[95,-55,40],
    [-65,-76,118],[65,-76,118],[-25,-76,35],[-25,62,118],[25,-76,35],[25,62,118],
    [0,-3,raised?35:86],[0,62,87],[212,87,87]];
  function split(lines: number[][], cross: number[][], horizontal: boolean) {
    for (const [k,start,end] of lines) {
      const points = [start,end];
      for (const [v,lo,hi] of cross) if (v>start && v<end && k>=lo && k<=hi) points.push(v);
      points.sort((a,b) => a-b);
      const at = (u: number) => horizontal ? {x:u,z:k} : {x:k,z:u};
      for (let i=1;i<points.length;i++) link(at(points[i-1]),at(points[i]));
    }
  }
  split(across,along,true);
  split(along,across,false);
  let prev = { x: -130, z: 87 };
  for (let d=0;d<road.length;d+=6) {
    const p = road.at(d);
    link(prev,p); prev=p;
  }
  link(prev,road.at(road.length));
}

// Compute a shortest-path tree *towards* the destination when it is marked.
// The minimap can then update and reroute by looking up the current block
// and following its links. No graph search or network requests per frame.
export function guideTo(goal: Position, network: Valley['network'] = [], raised=false) {
  const nodes = new Map<number,Junction>();
  const cells = new Map<number,Edge[]>();
  function node(x: number,z: number) {
    const key=Math.round(x*10)*1_000_000+Math.round(z*10);
    let p=nodes.get(key);
    if(!p)nodes.set(key,p={x,z,links:[],cost:Infinity,connected:false});
    return p;
  }
  function connect(a: Junction,b: Junction,weight=1) {
    if(a===b)return;
    const edge={a,b,length:gap(a,b),weight};
    a.links.push(edge);b.links.push(edge);
    for(let i=cell(Math.min(a.x,b.x));i<=cell(Math.max(a.x,b.x));i++)
      for(let j=cell(Math.min(a.z,b.z));j<=cell(Math.max(a.z,b.z));j++){
        const key=i*8192+j;
        let list=cells.get(key);
        if(!list)cells.set(key,list=[]);
        list.push(edge);
      }
  }
  district((a,b)=>connect(node(a.x,a.z),node(b.x,b.z)),raised);
  for(const [,,kind,xy] of network){
    if(xy.length<4)continue;
    // The background survey also includes tens of thousands of rural
    // tracks far beyond the towns. Keep only the local ones in memory.
    if(kind===3&&!xy.some((x,i)=>!(i%2)&&x>=7000&&x<=76000&&xy[i+1]>=-24000&&xy[i+1]<=56000))continue;
    let prev=node(xy[0]/10,xy[1]/10);
    for(let i=2;i<xy.length;i+=2){
      const next=node(xy[i]/10,xy[i+1]/10);
      connect(prev,next,kind===3?1.55:kind===2?2:1);
      prev=next;
    }
  }
  // Isolated paths and short drawing fragments must not capture a pin
  // beside a usable street. The east bridge joins the four settlements.
  const connected=[node(212,87)];
  connected[0].connected=true;
  for(const p of connected)for(const edge of p.links){
    const q=edge.a===p?edge.b:edge.a;
    if(!q.connected){q.connected=true;connected.push(q)}
  }
  function snap(point: Position) {
    const {x,z}=point;
    let best: Snap|undefined;
    for(let i=cell(x)-1;i<=cell(x)+1;i++)for(let j=cell(z)-1;j<=cell(z)+1;j++){
      const list=cells.get(i*8192+j);
      if(!list)continue;
      for(const edge of list){
        const {a,b,length}=edge;
        if(!a.connected)continue;
        const dx=b.x-a.x,dz=b.z-a.z;
        const f=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(length*length)));
        const u=a.x+f*dx,v=a.z+f*dz;
        const distance=(x-u)**2+(z-v)**2;
        if(distance<(best?.distance??6400))best={edge,x:u,z:v,distance};
      }
    }
    return best;
  }
  const end=snap(goal);
  if(end){
    const queue:Junction[]=[];
    const waiting=new Set<Junction>();
    function offer(p:Junction,cost:number,to?:Junction){
      if(cost>=p.cost)return;
      p.cost=cost;p.to=to;
      if(!waiting.has(p)){queue.push(p);waiting.add(p)}
    }
    for(const p of [end.edge.a,end.edge.b])offer(p,gap(p,end)*end.edge.weight);
    for(const p of queue){
      waiting.delete(p);
      for(const edge of p.links)offer(p===edge.a?edge.b:edge.a,p.cost+edge.length*edge.weight,p);
    }
  }
  return function route(start: Position):Directions {
    const direct=gap(start,goal),from=snap(start);
    if(!from||!end||direct<8)return {line:[start,goal],distance:direct,direct:true,turn:'finish',metres:direct};
    const line:Position[]=[start,{x:from.x,z:from.z}];
    if(from.edge!==end.edge){
      const {a,b,weight}=from.edge;
      let p:Junction|undefined=a.cost+weight*gap(from,a)<b.cost+weight*gap(from,b)?a:b;
      while(p){line.push({x:p.x,z:p.z});p=p.to}
    }
    line.push({x:end.x,z:end.z},goal);
    let distance=0,metres=0,turn:Directions['turn']='ahead';
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      distance+=gap(a,b);
      if(turn!=='ahead'||distance<5||i<2||i>=line.length-2)continue;
      const c=line[i+1];
      const dx=b.x-a.x,dz=b.z-a.z,ux=c.x-b.x,uz=c.z-b.z;
      if(dx*ux+dz*uz<.77*gap(a,b)*gap(b,c)){
        turn=dx*uz-dz*ux>0?'right':'left';metres=distance;
      }
    }
    if(turn==='ahead'&&distance<50)turn='finish';
    return {line,distance,direct:false,turn,metres:metres||distance};
  };
}

export function measure(metres:number){
  return metres<1000?Math.round(metres)+' m':(metres/1000).toFixed(1).replace('.',',')+' km';
}

export function drawRoute(ctx: CanvasRenderingContext2D, route: Directions, scale: number) {
  const {line,direct}=route;
  const end=line.length-1;
  ctx.save();
  ctx.lineJoin=ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(line[0].x,line[0].z);
  ctx.lineTo(line[1].x,line[1].z);
  if(!direct){
    ctx.moveTo(line[end-1].x,line[end-1].z);
    ctx.lineTo(line[end].x,line[end].z);
  }
  ctx.strokeStyle='#e7d8ff';
  ctx.lineWidth=2.7/scale;
  ctx.setLineDash([3/scale,5/scale]);ctx.stroke();
  if(!direct){
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(line[1].x,line[1].z);
    for(let i=2;i<end;i++)ctx.lineTo(line[i].x,line[i].z);
    ctx.lineWidth=7/scale;ctx.strokeStyle='#171835';ctx.stroke();
    ctx.lineWidth=4.5/scale;ctx.strokeStyle='#bf9cff';ctx.stroke();
  }
  ctx.beginPath();ctx.arc(line[end].x,line[end].z,6/scale,0,Math.PI*2);
  ctx.fillStyle='#bd91ff';ctx.fill();
  ctx.lineWidth=2/scale;ctx.strokeStyle='#fff5ff';ctx.stroke();
  ctx.restore();
}
