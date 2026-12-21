import type {BufferGeometry} from 'three';
import type {Detail} from './rig';
import {Pattern} from './model-pattern';
import {portrait} from './model-face';
import {torso} from './model-torso';
import {limbs} from './model-limbs';

import {accessories} from './model-accessories';

export function model(style:number,detail:Detail):BufferGeometry{
 const m=new Pattern(detail);
 torso(m,style);
 portrait(m,style);
 limbs(m,style);
 accessories(m,style);
 return m.bake();
}
