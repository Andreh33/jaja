import type {InStatement} from '@libsql/client';
import type {Boarding} from '../../components/reflejo/network/types';
import {DRIVE_GRACE_MS,ROOM_GRACE_MS} from '../../components/reflejo/network/wire';
import {presence} from './squad';

type Session={id:string;credential:string;player:string;connection:string;version:string;now:number};

// This runs in the same transaction, before advancing the caller's frame.
// Admission reads the driver's lease and actual vacancy, never a peer datagram.
// A trip token prevents old passengers attaching themselves to a re-taken car.
export function boardSeat(session:Session, frame:number, request:Boarding, pose?:{x:number;y:number;z:number}):InStatement {
  const {id,connection,credential,now,version,player}=session;
  return {
    sql:`UPDATE reflejo_seats SET pose=json_set(pose,'$.cabin',json((
      SELECT json_object('car',?,'driver',?,'trip',v.trip,'seat',slots.n)
      FROM (SELECT json_extract(value,'$.trip') AS trip, json_extract(value,'$.places') AS places,
        json_extract(value,'$.car') AS vehicle FROM reflejo_motion, json_each(vehicles)
        WHERE room=? AND key=? AND json_extract(value,'$.player')=? AND json_extract(value,'$.seen')>?) AS v
      CROSS JOIN (${request.trunk?'SELECT 5 n':'SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4'}) AS slots
      WHERE v.trip IS NOT NULL AND v.places>0 AND (slots.n=5 OR slots.n<=min(v.places,?))
      AND json_extract(v.vehicle,'$.lockedBy') IS NULL
      AND abs(json_extract(v.vehicle,'$.speed'))<=1
      AND abs(json_extract(v.vehicle,'$.y')-coalesce(?,json_extract(reflejo_seats.pose,'$.y')))<1.6
      AND (json_extract(v.vehicle,'$.x')-coalesce(?,json_extract(reflejo_seats.pose,'$.x')))*
          (json_extract(v.vehicle,'$.x')-coalesce(?,json_extract(reflejo_seats.pose,'$.x')))+
          (json_extract(v.vehicle,'$.z')-coalesce(?,json_extract(reflejo_seats.pose,'$.z')))*
          (json_extract(v.vehicle,'$.z')-coalesce(?,json_extract(reflejo_seats.pose,'$.z')))<25
      AND EXISTS(SELECT 1 FROM reflejo_seats WHERE room=? AND player=? AND paused=0 AND seen>?)
      AND NOT EXISTS(SELECT 1 FROM reflejo_motion,json_each(vehicles) WHERE room=?
        AND json_extract(value,'$.player')=? AND json_extract(value,'$.seen')>?)
      AND NOT EXISTS(SELECT 1 FROM reflejo_seats AS other
        WHERE other.room=? AND other.player<>? AND other.paused=0 AND other.seen>?
        AND json_extract(other.pose,'$.cabin.car')=?
        AND json_extract(other.pose,'$.cabin.trip')=v.trip
        AND json_extract(other.pose,'$.cabin.seat')=slots.n)
      ORDER BY slots.n LIMIT 1)))
      WHERE room=? AND credential=? AND connection=? AND seen>? AND frame<?
      AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=? AND expires>?)`,
    args:[request.car,request.driver,id,String(request.car),request.driver,now-DRIVE_GRACE_MS,
      request.places,pose?.y??null,pose?.x??null,pose?.x??null,pose?.z??null,pose?.z??null,
      id,request.driver,now-presence,id,player,now-DRIVE_GRACE_MS,
      id,player,now-presence,request.car,id,credential,connection,now-ROOM_GRACE_MS,frame,id,version,now],
  };
}
