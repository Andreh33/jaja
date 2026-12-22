import { assembly } from './assembly';
import type { Ground, Piece } from '../ground';
import type { structures } from '../materials';
import type { VehiclePose } from '../network/types';
import type { Matrix4 } from 'three';

type Blocks = Pick<ReturnType<typeof structures>, 'update' | 'signals'>;
type State = VehiclePose & {pitch:number; roll:number; spin:number; rearSpin?:number;flat?:boolean; driven:boolean; door:number};

/** One source of truth for the mechanical pose. A parked car, a remote driver
 * and the local cockpit all use this exact route to the renderer and world.
 * Authored descriptors are never mutated: they still identify a room layout.
 */
export function motorpool(ground: Ground, blocks: Blocks) {
  const rig = assembly(ground);
  const ids:number[] = [];
  const previous = new Map<number,State>();
  const homes = new Map<number,Matrix4>();
  for (const piece of ground.pieces) {
    if (piece.part.traffic!==undefined) continue;
    if (piece.part.automobile) ids.push(piece.id);
    if (piece.part.automobile || piece.part.carrier!==undefined) homes.set(piece.id,piece.matrix.clone());
  }
  for(const id of ids) {
    previous.set(id, {...rig.spec(id).rest,pitch:0,roll:0,spin:0,driven:false,door:0});
  }

  function place(piece:Piece, matrix:Matrix4) {
    // The target socket must follow the car even if the player knocked the
    // wheel off. Passing a world matrix for dead parts would resurrect them.
    ground.moveVehicle(piece,matrix);
    blocks.update(piece,piece.dead ? undefined : piece.matrix);
  }

  function apply(pose:VehiclePose,pitch:number,roll:number,spin:number,driven:boolean,door:number,rearSpin=spin,suspension?:readonly number[],flat=false){
    const {id,x,y,z,yaw,steer,lights,speed}=pose;
    const damage=Math.max(ground.pieces[id]?.handDamage??0,pose.damage??0);
    const last=previous.get(id);
    if(!last || !Number.isFinite(x+y+z+yaw+pitch+roll+spin+speed+steer+door+lights)) return;
    door=Math.min(1,Math.max(0,door));
    // Network snapshots include previously driven, parked vehicles. Leave
    // their instance buffers and spatial cells untouched at rest.
    if(last.x!==x||last.y!==y||last.z!==z||last.yaw!==yaw||last.steer!==steer||
       last.pitch!==pitch||last.roll!==roll||last.spin!==spin||(last.rearSpin??0)!==rearSpin||!!last.flat!==flat) {
      rig.pose(pose,pitch,roll,spin,place,rearSpin,suspension,flat);
      last.flat=flat;
      last.rearSpin=rearSpin;
      last.x=x;last.y=y;last.z=z;last.yaw=yaw;last.steer=steer;
      last.pitch=pitch;last.roll=roll;last.spin=spin;
    }
    if(last.lights!==lights||last.speed!==speed||last.driven!==driven||last.door!==door||last.damage!==damage) {
      blocks.signals(id,lights,speed,driven,door,damage);
      last.damage=damage;
      last.lights=lights;last.speed=speed;last.driven=driven;last.door=door;
    }
  }

  function reset(){
    // Restore the exact authoring matrices, including objects sitting on bin
    // boundaries. The workshop owns the damage state across a room reset.
    for(const [index,world] of homes) place(ground.pieces[index],world);
    for(const id of ids) {
      blocks.signals(id,0,0,false,0);
      previous.set(id,{...rig.spec(id).rest,pitch:0,roll:0,spin:0,driven:false,door:0});
    }
  }
  return {rig,ids,apply,reset};
}
