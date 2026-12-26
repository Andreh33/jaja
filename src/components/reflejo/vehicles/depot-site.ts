import type {Place} from '../city';

export const depot:Place={
 id:'vega-local-deposito',zone:'Montijo',name:'Depósito de vehículos',
 x:4740,z:-794,yaw:0,hint:'Carretera de Torremayor · Recogida en ventanilla'
};
export const depotSlot={x:4745.6,z:-800.5,yaw:0};
export function atDepot(body:{x:number;y:number;z:number}){
 return Math.abs(body.y)<1.9&&(body.x-depot.x)**2+(body.z+799)**2<5.4**2;
}
