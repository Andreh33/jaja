import type {Ground,Body,Piece} from './ground';
import type {instrument} from './sound';
import type {structures} from './materials';
import {tunnelLevel as service} from './geography';
import {lines,subwayCar,timetable,visitMs,dwell,run,turnback} from './metro-tags';
import {boreFixtures,railLights} from './railway';
import {railJourney} from './rail-journey';
import {centralDoors} from './vega/boarding';
import {salon} from './fenfe-salon';
import type {Scene} from 'three';

const smooth=(t:number)=>t*t*(3-2*t);
const clamp=(t:number)=>Math.max(0,Math.min(1,t));

// Absolute time, so joining a room or missing a frame never restarts a train.
export function departure(epochMs:number,index:number){
 const line=lines[index];
 const leg=visitMs*.001,t=timetable(epochMs,index).age*.001;
 const returning=t>leg-run;
 const direction=line.direction*(t<leg*.5?1:-1);
 const u=clamp((returning?leg-t:t-dwell)/run);
 const x=direction*turnback*smooth(u);
 const open=centralDoors.amount(t,dwell-t);
 const stage=t<.38?0:t<dwell-1.55?1:t<dwell?2:t<dwell+run?3:returning?5:4;
 return {x,open,stage,heading:line.direction};
}

type Moving={piece:Piece;leaf:number};
export function metro(ground:Ground,blocks:Pick<ReturnType<typeof structures>,'update'>,sound:Pick<ReturnType<typeof instrument>,'emit'>,scene?:Scene){
 const remove=boreFixtures(ground),lamps=scene&&railLights(scene,ground);
 const tracks=lines.map((line,index)=>{
  const pieces:Moving[]=[];
  for(const piece of ground.pieces){
   const tag=subwayCar.get(piece.part);
   if(tag?.line===index)pieces.push({piece,leaf:tag.leaf});
  }
  return {line,index,pieces,x:line.origin as number,open:1,stage:-1};
 });
 const source={x:0,y:service+1.85,z:0};
 const passenger=railJourney(departure,ground);
 let cabin:ReturnType<typeof salon>|undefined;
 let below=false;
 return {
  passenger,
  dispose(){remove();cabin?.dispose();lamps?.dispose()},
  update(epochMs:number,body:Body,allow=true,seat=0){
   if(!Number.isFinite(epochMs))return;
   passenger.update(epochMs,body,allow,seat,tracks);
   const continuing=below;
   below=body.y<=-.11;
   if(lamps){
    lamps.root.visible=below;
    if(cabin)cabin.root.visible=false;
    if(below)lamps.boards(epochMs);
   }
   for(const train of tracks){
    const {line,index,pieces}=train;
    if(!pieces.length)continue;
    const {x,open,stage,heading}=departure(epochMs,index);
    if(below)lamps?.update(index,x,heading,stage,body);
    const distance=Math.abs(body.z-line.z);
    if(below&&lamps&&stage!==4&&body.y<service+4.8&&distance<8&&Math.abs(body.x-x)<32){
     if(!cabin){cabin=salon();lamps.root.add(cabin.root)}
     cabin.update(body.x-x,body.z-line.z);
     cabin.root.position.x+=x;
     cabin.root.position.y=service;
     cabin.root.position.z=line.z;
     cabin.root.visible=true;
    }
    const shift=x-train.x;
    const closing=open<train.open;
    // The underground shell completely occludes the platform above ground.
    // Rejoin the current schedule on the first frame descending the stairs.
    if(!below&&train.stage>=0&&!passenger.active)continue;
    const hidden=stage===4,wasHidden=train.stage===4;
    if(hidden&&wasHidden&&!shift)continue;
    if(continuing&&distance<21&&body.y< -4.7&&stage===5&&Math.abs(x)<=99&&Math.abs(train.x)>99){
     source.x=Math.sign(x)*73;source.z=line.z;sound.emit('train',source,.72,.81);
    }
    if(continuing&&stage!==train.stage&&train.stage>=0&&distance<21&&body.y< -4.7&&Math.abs(body.x-x)<46){
     source.x=x+Math.min(24,Math.max(-24,body.x-x));source.z=line.z;
     if(stage===1||stage===2)sound.emit('door',source,.64,index?.8:.88);
     else sound.emit('train',source,stage===3?.48:.29,stage===3?1.07:.77);
    }
    const aboard=!passenger.active&&!wasHidden&&continuing&&body.y>service+.4&&body.y<service+4.82&&distance<1.46&&Math.abs(body.x-train.x)<26.69;
    if(!shift&&open===train.open&&hidden===wasHidden){train.stage=stage;continue}
    const delta=x-line.origin;
    for(const {piece,leaf} of pieces){
     if(!shift&&!leaf&&hidden===wasHidden)continue;
     const m=piece.matrix;
     m.elements[12]=piece.part.x+delta+leaf*(1-open);
     // The train is now represented by the outdoor consist. Park both the
     // instance and the collision hull below the world, retaining damage IDs.
     m.elements[13]=piece.part.y-(hidden?100:0);
     ground.moveVehicle(piece,m);
     if(!piece.dead)blocks.update(piece,m);
    }
    train.x=x;train.open=open;train.stage=stage;

    if(passenger.active||hidden)continue;
    // Ride the moving floor, including jumps and walks between coaches.
    // Resolve a closing threshold toward the side the passenger chose.
    if(distance>2.05||body.y<service-.3||body.y>service+4.82)continue;
    if(aboard)body.x+=shift;
    if(Math.abs(body.x-x)>28.25)continue;
    if(ground.safe(body))continue;
    const side=body.z<line.z?-1:1;
    if(aboard&&closing&&distance>1){
     body.z=line.z+side*1.103;
     if(ground.safe(body))continue;
    }
    if(aboard&&distance<1.21)ground.reconcile(body);
    else{
     // A person standing on the rails is swept onto the closest platform,
     // never pushed into a buffer or pinned under the leading wheelset.
     body.z=line.z+side*1.987;
     body.y=Math.max(body.y,service+.256);
     body.vz=0;
     if(!ground.safe(body))ground.reconcile(body);
    }
   }
  }
 };
}
