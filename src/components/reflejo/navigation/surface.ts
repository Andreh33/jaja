import { planarContact } from '../contact';
import { bedrock, waterAt } from '../geography';
import { height, bodyAt, type Ground } from '../ground';
import { supportTop } from '../city/pavement';
import { underside } from '../city/ray';

export type Position={x:number;y:number;z:number};
export const stride=.8;
export const delta=.341;

/** A single probe is shared by the search. Heights come from the same
 * inclined surfaces and arch soffits as player collisions. */
export class Surface {
  private at=bodyAt();
  constructor(readonly ground:Ground){}

  find(x:number,z:number,level:number,landing=false,r=.416) {
    const bounds=this.ground.limits(x,z);
    if(x<=bounds.west+r||x>=bounds.east-r||z<=bounds.north+r||z>=bounds.south-r)return NaN;
    const at=this.at;
    at.x=x;at.y=level;at.z=z;
    const max=level+(landing?.346:1.425);
    const min=level-(landing?.631:.933);
    let floor=this.ground.floor(x,z,level);
    const near=this.ground.local(x,z,r);
    for(let i=0;i<near.length;i++){
      const piece=near[i];
      if(piece.dead||piece.part.solid===false||piece.box.max.y<=floor||piece.box.min.y>max)continue;
      if(!planarContact(at,piece,.319))continue;
      const top=supportTop(piece,x,z);
      if(top<=max&&top>floor)floor=top;
    }
    if(floor>max||floor<min||floor<=bedrock+.05||(waterAt(x,z)&&floor<-.83))return NaN;
    at.y=floor;
    if(x>350&&this.ground.extension?.blocked(x,z,floor))return NaN;
    for(let i=0;i<near.length;i++){
      const piece=near[i];
      if(piece.dead||piece.part.solid===false||piece.box.max.y<=floor+.005||piece.box.min.y>=floor+height-.005)continue;
      if(!planarContact(at,piece,r)||supportTop(piece,x,z)<=floor+.005)continue;
      if(underside(piece,at,r)<floor+height-.005)return NaN;
    }
    return floor;
  }

  anchor(goal:Position) {
    const x=Math.round(goal.x/stride)*stride,z=Math.round(goal.z/stride)*stride;
    let best:Position|undefined;
    let score=Infinity;
    for(const level of [goal.y,0]){
      for(let ring=0;ring<=7;ring++){
        for(let i=-ring;i<=ring;i++)for(let j=-ring;j<=ring;j++){
          if(Math.abs(i)!==ring&&Math.abs(j)!==ring)continue;
          const px=x+i*stride,pz=z+j*stride;
          const y=this.find(px,pz,level,false,.352);
          if(!Number.isFinite(y))continue;
          const d=Math.hypot(goal.x-px,goal.z-pz)+.67*Math.abs(goal.y-y);
          if(d<score){score=d;best={x:px,y,z:pz};}
        }
        if(best&&score<(ring+.72)*stride)return best;
      }
    }
    return best;
  }
}
