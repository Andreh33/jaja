import { liveSharing } from '@/lib/shared-experiences';
import { createHash, randomBytes } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { decodeScreen } from '@/lib/showroom';
import { getClientIp, rateLimit } from '@/lib/rate-limit';

const headers={'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'};
const reply=(body:object,status=200)=>Response.json(body,{status,headers});
const error=(message:string,status:number)=>reply({error:message},status);
const digest=(token:string)=>createHash('sha256').update(token).digest('hex');
type Room={screen:string;revision:number;expires:number;seen:number};
const lifetime=20*60_000;
async function setup(){
  if(!process.env.TURSO_DATABASE_URL?.startsWith('file:'))return;
  await db.run(sql`CREATE TABLE IF NOT EXISTS demo_rooms (
     id TEXT PRIMARY KEY NOT NULL, screen TEXT NOT NULL, revision INTEGER NOT NULL,
     expires INTEGER NOT NULL, seen INTEGER NOT NULL
  )`);
}
export async function POST(req:Request){
  if(!liveSharing)return error('Sala inactiva.',404);
  const origin=req.headers.get('origin');
  const host=new URL(req.url);
  host.host=req.headers.get('host')||host.host;
  if(origin!==host.origin || req.headers.get('sec-fetch-site')==='cross-site')return error('Origen inválido.',403);
  if(!req.headers.get('content-type')?.startsWith('application/json'))return error('Solicitud inválida.',415);
  if(!Number(req.headers.get('content-length')) || Number(req.headers.get('content-length'))>480)return error('Formato inesperado.',413);
  const input=await req.json().catch(()=>null);
  if(!input || typeof input!=='object' || !['create','update','join','sync','end'].includes(input.action))return error('Acción no disponible.',400);
  const {action,screen,revision}=input;
  const creating=action==='create';
  if((creating || action==='update') && (typeof screen!=='string' || !decodeScreen(screen)))return error('Selección no válida.',400);
  if(action==='update'&&(!Number.isSafeInteger(revision)||revision<0))return error('Revisión no válida.',400);
  if(!creating&&(typeof input.token!=='string'|| !/^[a-f0-9]{48}$/.test(input.token)))return error('Invitación no válida.',400);
  const limit=creating?12:340;
  if(!rateLimit('showroom-'+(creating?'start':'sync')+getClientIp(req),{max:limit,windowMs:60000}).allowed)return error('Espera unos segundos antes de volver a intentarlo.',429);
  const now=Date.now();
  const token=creating?randomBytes(24).toString('hex'):input.token;
  const id=digest(token);
  try{
    if(creating){
      await setup();
      await db.run(sql`DELETE FROM demo_rooms WHERE expires <= ${now}`);
      await db.run(sql`INSERT INTO demo_rooms(id,screen,revision,expires,seen) VALUES (${id},${screen},0,${now+lifetime},0)`);
      return reply({token,screen,revision:0,expires:now+lifetime,seen:0},201);
    }
    if(action==='end'){
      await db.run(sql`DELETE FROM demo_rooms WHERE id=${id}`);
      return reply({ended:true});
    }
    if(action==='update'){
      const updated=(await db.all<Room>(sql`UPDATE demo_rooms SET screen=${screen},revision=revision+1 WHERE id=${id} AND revision=${revision} AND expires>${now} RETURNING screen,revision,expires,seen`))[0];
      if(updated)return reply(updated);
    }
    if(action==='join')await db.run(sql`UPDATE demo_rooms SET seen=1 WHERE id=${id} AND expires>${now}`);
    const row=(await db.all<Room>(sql`SELECT screen,revision,expires,seen FROM demo_rooms WHERE id=${id} AND expires>${now}`))[0];
    if(!row)return error('La sala ha terminado. Crea otra para seguir.',410);
    return reply(row,action==='update'?409:200);
  }catch{return error('La sala no está disponible ahora. Puedes seguir con la demo individual.',503)}
}
