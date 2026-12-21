// Coordinates, speed and angles are encoded in hundredths. Timers use ms.
export type SquadUnit=[id:number,x:number,y:number,z:number,yaw:number,pitch:number,speed:number,life:number,kind:number,shot:number,fall:number,hurt:number,crouch?:number];
// The squad can only have one live throw. Its identity survives a host handover.
export type SquadLob=[id:number,thrower:number,x:number,y:number,z:number,endX:number,endY:number,endZ:number,flight:number,left:number];
export type SquadState={
 match:number;tick:number;round:number;pending:number;wait:number;
 kills:number;health:number;units:SquadUnit[];ack:number[];lob?:SquadLob;
};
// Actions are scoped to a match. Multiple pellets can share one packet.
export type SquadEvent={
 match:number;seq:number;gun:number;x:number;y:number;z:number;
 hits:[id:number,damage:number][];
};
export type SquadPacket={host:number;state:SquadState|null;events:{seat:number;event:SquadEvent}[]};
export type SquadLink={
 squad():SquadPacket;
 lead(value:SquadState|null):void;
 assist(event:SquadEvent):void;
};
