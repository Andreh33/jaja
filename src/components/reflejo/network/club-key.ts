import type {Club} from './club';
import {privateKey} from './invitations';

// Invitations are shareable. The independent random bearer must never appear in
// the link, the nickname, the clipboard or an export of the local save.
type Key = {invite:string; token:string; name:string; until:number; requested?:number};
const prefix='latech.reflejo.club.1.';
function read(key:string):Key|undefined {
  try {
    const data:Key = JSON.parse(localStorage.getItem(key) || 'null');
    if(data && privateKey.test(data.invite) && prefix+data.invite===key &&
       /^[a-f0-9]{64}$/.test(data.token) && typeof data.name==='string' && data.until>Date.now())return data;
  }catch{ /* Private mode / damaged local record */ }
}
export function clubAccess(invite:string){ return read(prefix+invite)?.token; }
export function savedClubs():Pick<Key,'invite'|'name'>[] {
  const result:Pick<Key,'invite'|'name'>[]=[];
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key?.startsWith(prefix))continue;
      const slot=read(key);
      if(slot&&(!slot.requested||Date.now()-slot.requested<86_400_000))result.push({invite:slot.invite,name:slot.name});
    }
  }catch{ /* no storage */ }
  return result;
}
export function keepKey(invite:string,token:string,club?:Club){
  try{
    const key=prefix+invite;
    const previous=read(key);
    if(!club&&previous?.token===token&&!previous.requested)return;
    // The request expires independently. Approval may happen while the player
    // is offline, so retaining the same key is essential on their next visit.
    const item:Key={invite,token,name:club?.name||'Solicitud pendiente',until:Date.now()+180*86400000,
      requested:club?undefined:Date.now()};
    localStorage.setItem(key,JSON.stringify(item));
    if(read(key)?.token===token)return;
  }catch{ /* fail visibly before leaving the owner without a key */ }
  throw new Error('Activa el almacenamiento de este navegador para guardar tu plaza en la cuadrilla.');
}
export function canKeepKey(){
  try{
    localStorage.setItem(prefix+'test','1');
    localStorage.removeItem(prefix+'test');
  }catch{throw new Error('Activa el almacenamiento de este navegador para crear una cuadrilla.')}
}
