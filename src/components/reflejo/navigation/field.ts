import { stride, delta, type Surface, type Position } from './surface';

const half=75;
const side=half*2+1;
const layer=side*side;
const center=half*(side+1);
const cap=2*layer;
const offsets=[side,-1,-side,1,side-1,side+1,-side-1,-side+1];
const dirs=[[0,1],[-1,0],[0,-1],[1,0],[-1,1],[1,1],[-1,-1],[1,-1]];

/** A reverse, bounded field. All pursuers read the same downhill links.
 * The second floor buffer allows galleries, tunnels and street level to
 * coexist at one X/Z. Only visited cells are entered in the open queue. */
export class Field {
  readonly previous=new Int32Array(cap);
  readonly levels=new Float32Array(cap);
  readonly length=new Float32Array(cap);
  readonly ascent=new Float32Array(cap);
  readonly queue=new Int32Array(cap);
  readonly cover=new Uint8Array(cap);
  private checked=new Uint8Array(layer);
  head=0;
  size=0;
  x0=0;
  z0=0;

  get done(){return this.head>=this.size;}

  start(start:Position) {
    this.previous.fill(-1);
    this.checked.fill(0);
    this.cover.fill(0);
    this.x0=start.x;
    this.z0=start.z;
    this.head=0;
    this.size=1;
    this.queue[0]=center;
    this.previous[center]=center;
    this.length[center]=this.ascent[center]=0;
    this.levels[center]=start.y;
  }

  x(index:number){return this.x0+((index%side)-half)*stride;}
  z(index:number){return this.z0+(Math.floor((index%layer)/side)-half)*stride;}

  nearest(p:Position,reach=2){
    const j0=half+Math.round((p.x-this.x0)/stride);
    const k0=half+Math.round((p.z-this.z0)/stride);
    let winner=-1,score=Infinity;
    for(let k=k0-reach;k<=k0+reach;k++)for(let j=j0-reach;j<=j0+reach;j++){
      if(j<0||j>=side||k<0||k>=side)continue;
      for(let i=k*side+j;i<cap;i+=layer){
        if(this.previous[i]<0)continue;
        const dy=Math.abs(this.levels[i]-p.y);
        if(dy>1.49)continue;
        const dx=p.x-this.x(i),dz=p.z-this.z(i);
        const d=dx*dx+dz*dz+dy*dy*.47;
        if(d<score){score=d;winner=i;}
      }
    }
    return winner;
  }

  expand(surface:Surface,until:number) {
    const {queue,previous,levels,length,cover,checked}=this;
    while(!this.done){
      const id=queue[this.head++],cell=id%layer;
      const col=cell%side,row=Math.floor(cell/side);
      if(!col||!row||col===side-1||row===side-1)continue;
      const y=levels[id],x=this.x(id),z=this.z(id);
      // A diagonal can only cross a free corner at approximately the same height.
      let open=0;
      for(let i=0;i<8;i++){
        const [u,v]=dirs[i];
        if(i>3&&(!(open&(u>0?8:2))||!(open&(v>0?1:4))))continue;
        const cell2=cell+offsets[i];
        let index=cell2;
        if(previous[index]>=0){
          if(Math.abs(levels[index]-y)<1.53){open|=1<<i;continue;}
          index+=layer;
          if(previous[index]>=0)continue;
        }
        // Three height bands cache solid walls without discarding tunnels.
        const band=y< -2?1:y<1.6?2:4;
        if(checked[cell2]&band){cover[id]++;continue;}
        const tx=x+u*stride,tz=z+v*stride;
        const ty=surface.find(tx,tz,y);
        if(!Number.isFinite(ty)){
          checked[cell2]|=band;
          cover[id]++;
          continue;
        }
        if(i>3||Math.abs(ty-y)>delta){
          const mid=surface.find((x+tx)*.5,(z+tz)*.5,(y+ty)*.5,false,.333);
          if(!Number.isFinite(mid)||mid>Math.max(y,ty)+.17||mid<Math.min(y,ty)-.27)continue;
        }
        if(index!==cell2&&Math.abs(levels[cell2]-ty)<1.53)continue;
        previous[index]=id;
        levels[index]=ty;
        length[index]=length[id]+(i<4?stride:stride*Math.SQRT2);
        this.ascent[index]=this.ascent[id]+Math.abs(y-ty);
        queue[this.size++]=index;
        open|=1<<i;
      }
      if(!(this.head&15)&&performance.now()>=until)return;
    }
  }
}
