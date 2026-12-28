import type {BufferGeometry} from 'three';
import type {Detail} from './rig';
import {Pattern} from './model-pattern';
import {portrait} from './model-face';
import {torso} from './model-torso';
import {limbs} from './model-limbs';

import {accessories} from './model-accessories';
import {shadePasserby} from './complexion';

export function model(style:number,detail:Detail,uniform?:'work'|'braces',portraitPass=false):BufferGeometry{
 const m=new Pattern(detail);
 const close=m.near&&portraitPass;
 torso(m,style,uniform);
 portrait(m,style,uniform==='work',close);
 limbs(m,style);
 accessories(m,style,portraitPass&&!uniform);
 const g=m.bake();
 if(close)shadePasserby(g,style);
 return g;
}
