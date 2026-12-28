import type * as T from 'three';
import type {Body} from '../ground';

// Right-handed metres. Facing -Z, left is -X. Every vertex is in its
// proximal joint's LOCAL frame. Limb axes -Y, spine and head +Y.
// Matrices are joint-local to world, including the person's scale.
// Rest pose centres for a 1.72m adult:
export const rest=[
 [0,.903,0],[0,1.068,0],[0,1.48,0],
 [-.192,1.392,0],[-.192,1.096,0],[-.192,.845,0],
 [.192,1.392,0],[.192,1.096,0],[.192,.845,0],
 [-.087,.903,0],[-.087,.479,0],[-.087,.085,0],
 [.087,.903,0],[.087,.479,0],[.087,.085,0]
] as const;
export const joint={hips:0,chest:1,head:2,
 leftArm:3,leftForearm:4,leftHand:5,rightArm:6,rightForearm:7,rightHand:8,
 leftThigh:9,leftShin:10,leftFoot:11,rightThigh:12,rightShin:13,rightFoot:14} as const;
export type Person={
 resident?:'ivan'|'andres'|'cristian'|'luis';
 // Local animation cues, independent of voice playback and game state.
 streetwear?:boolean;bag?:boolean;conversation?:number;lookUp?:number;
 hostile?:boolean;wave?:number;
 id:number;body:Body;scale:number;yaw:number;speed:number;distance:number;
 talk:number;voicing?:number;recording?:boolean;look:number;stunned:boolean;applause?:number;admire?:number
};
export type Detail=0|1|2;
export type Rig=T.Matrix4[];
