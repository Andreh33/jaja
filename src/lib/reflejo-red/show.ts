import type {InStatement} from '@libsql/client';
import {branches,phase,showroom,type Vote} from '../../components/reflejo/network/show';
import {DRIVE_GRACE_MS,ROOM_GRACE_MS} from '../../components/reflejo/network/wire';
import {presence} from './squad';

type Session={id:string;credential:string;player:string;connection:string;version:string;now:number};

export function castVote(session:Session, frame:number, vote:Vote, pose?:{x:number;y:number;z:number}):InStatement[] {
  const {id,connection,credential,now,version,player}=session;
  const clock=phase(now);
  const site=pose&&branches[showroom(pose)];
  if(!clock.voting||vote.round!==clock.round||vote.owner===player||!site)return [];
  return [{
    sql:`UPDATE reflejo_seats SET pose=json_set(pose,'$.vote',json(?))
      WHERE room=? AND credential=? AND connection=? AND seen>? AND frame<?
      AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=? AND expires>?)
      AND EXISTS(SELECT 1 FROM reflejo_seats WHERE room=? AND player=? AND paused=0 AND seen>?)
      AND EXISTS(SELECT 1 FROM reflejo_motion,json_each(vehicles) WHERE room=? AND key=?
        AND json_extract(cranes,'$.sky.night')=1
        AND json_extract(value,'$.player')=? AND json_extract(value,'$.seen')>?
        AND abs(json_extract(value,'$.car.speed'))<=1 AND abs(json_extract(value,'$.car.y'))<2.7
        AND coalesce(json_extract(value,'$.car.damage'),0)<1
        AND (json_extract(value,'$.car.x')-?)*(json_extract(value,'$.car.x')-?)+
            (json_extract(value,'$.car.z')-?)*(json_extract(value,'$.car.z')-?)<961)`,
    args:[JSON.stringify(vote),id,credential,connection,now-ROOM_GRACE_MS,frame,id,version,now,
      id,vote.owner,now-presence,id,String(vote.car),vote.owner,now-DRIVE_GRACE_MS,site.x,site.x,site.z,site.z],
  }];
}