import type {Changes} from './changes';
import {exchange,RoomFailure} from './http';
import {forgetRoom,rememberRoom,savedRoom,type SavedRoom} from './session';
import type {Drive} from './wire';

/**
 * Release only after every chunk of a collapse has been acknowledged. A timed
 * out request may have committed; retry the identical sequence with a new frame.
 * Keep enough information to resume on reload while the server holds the seat.
 */
export async function depart(room:SavedRoom, changes:Changes, seq:number, frame:number, revision:number,
  park?:Drive, send=exchange) {
  const {id,connection,token}=room;
  let attempt=0;
  function preserve(){
    const slot=savedRoom();
    if(slot?.token!==token||slot.connection!==connection)return;
    room.pending=changes.save();
    rememberRoom(room);
  }
  changes.dropLoads();
  while(changes.waiting){
    const command=changes.command(seq,performance.now(),true);
    if(!command)break;
    preserve();
    const start=Date.now();
    try{
      const reply=await send({action:'sync',id,connection,revision,frame:++frame,command,drive:park},token);
      if(reply.seq<command.seq)throw new Error('Cambios sin confirmar.');
      changes.ack(reply.seq);
      revision=reply.revision;
      seq=reply.seq;
      park=undefined;
      room.until=start+reply.heldUntil-reply.now;
      attempt=0;
      preserve();
    }catch(error){
      if(error instanceof RoomFailure&&error.permanent || ++attempt>2 || Date.now()>=room.until)
        throw new Error('Cambios pendientes. Recupera tu plaza para terminar de sincronizar.');
    }
  }
  await send({action:'leave',id,connection,frame:++frame,drive:park},token);
  forgetRoom(token,connection);
}
