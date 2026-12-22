import {shopLink} from './vega/data';
import Exam from './vehicles/Exam';
import {powers} from './powers/catalog';
import InventoryPanel from './InventoryPanel';
import {Zap,Backpack} from 'lucide-react';
import type {CSSProperties,RefObject} from 'react';
import {useCallback,useState} from 'react';
import { Images, ArrowLeft, ArrowUpRight, Camera, Check, ChevronLeft, ChevronRight, Copy, Map as Paper, Minus, MoveHorizontal, Plus, RotateCcw, Scan, Sparkle, CarFront } from 'lucide-react';
import ContactSheet from './ContactSheet';
import { shops } from '../district/street';
import { finishes } from '../district/brand-catalog';
import { editions } from './editions';
import type {Exhibit,Engine} from './controls';
import css from './Experience.module.css';

export function Logo({id}:{id:string}){
 const bg=finishes[id]?.back;
 return <span aria-hidden="true" className={css.logo} style={{backgroundColor:bg,backgroundImage:'url(/district/brands/'+id+'.webp)'}}/>;
}

export default function Boutique({current,api,back,map,notify}:{current:Exhibit;api:RefObject<Engine|null>;back():void;map():void;notify(label:string):void}){
 const {id,detail,active,ready,error}=current;
 const shop=shops.find(p=>p.id===id);
 const ed=editions[id];
 const car=id==='autoescuela-agora'||id==='autos-rs-montijo';
 const [copied,mark]=useState(false);
 const [busy,working]=useState(false);
 const [album,setAlbum]=useState(false);
 const [pack,setPack]=useState(false);
 const [exam,setExam]=useState(false);
 const dismiss=useCallback(()=>setAlbum(false),[setAlbum]);
 if(!shop||!ed)return null;
 const n=shops.indexOf(shop);
 const next=(d:number)=>api.current?.shop(shops[(n+d+shops.length)%shops.length].id);
 const action=active?shop.undo:shop.action;
 const lens=detail?ed.subject:ed.detail;
 async function copy(){
  try{
   const path=current.branch&&shopLink(current.branch);
   const url=new URL(path??'/distrito/reflejo',location.origin);
   if(!path){
    url.searchParams.set('origen',id);
    url.searchParams.set('visita','1');
   }
   await navigator.clipboard.writeText(url.href);
   mark(true);notify('Enlace a '+shop!.name+' copiado');
  }catch{notify('No se pudo copiar el enlace')}
 }
 async function snap(){
  if(!api.current||busy)return;
  working(true);
  try{
   const data=await api.current.picture();
   const a=document.createElement('a');
   a.download=id+'-reflejo.jpg';
   a.href=URL.createObjectURL(data);a.click();
   window.setTimeout(()=>URL.revokeObjectURL(a.href),4500);
   notify('Foto de '+shop!.name+' guardada');
  }catch{notify('No se pudo guardar la foto')}
  finally{working(false)}
 }
 return <section aria-label={shop.name} className={css.boutique} style={{'--accent':ed.accent,'--house':ed.ink} as CSSProperties} data-ready={ready} data-seat={car&&detail} data-album={album}>
  {pack&&api.current&&<InventoryPanel inventory={api.current.inventory} close={()=>setPack(false)}/>}
  {album&&<ContactSheet id={id} close={dismiss}/>}
  {exam&&id==='autoescuela-agora'&&<Exam pass={answers=>api.current?.exam(answers)} leave={()=>setExam(false)}/>}
  <header>
   <button onClick={back} className={css.stepOut} aria-label="Volver a la calle"><ArrowLeft/><span>Volver a la calle</span></button>
   <div className={css.storeIdentity}>
    <Logo id={id}/>
    <div><h2>{shop.name}</h2><p>{current.branch?.hint??shop.location}</p></div>
   </div>
   <div className={css.tools}>
    <button disabled={!ready} onClick={()=>setPack(true)} aria-label="Mochila y venta de pescado" title="Vender pescado"><Backpack/></button>
    <button aria-label="Copiar enlace al local" title="Copiar enlace al local" onClick={copy}>{copied?<Check/>:<Copy/>}</button>
    <button aria-label="Guardar foto" title="Guardar foto" disabled={!ready||busy} onClick={snap}><Camera/></button>
    <button onClick={map} aria-label="Mapa de locales" title="Mapa de locales"><Paper/></button>
   </div>
  </header>
  {!ready&&<div className={css.showLoading}><Logo id={id}/><p role="status">{error?'No se ha podido abrir este local':'Entrando en '+shop.name}</p>{error&&<button onClick={()=>api.current?.shop(id)}>Intentar de nuevo</button>}</div>}
  {ready&&<>
   <button className={css.archiveButton} aria-label="Comparar con fotos del proyecto" onClick={()=>setAlbum(true)}><Images/><span>Comparar</span></button>
   <div className={css.orbitControls}>
    {!(car&&detail)&&<>
    <button aria-label="Acercar" onClick={()=>api.current?.interact('closer')}><Plus/></button>
    <button aria-label="Alejar" onClick={()=>api.current?.interact('wider')}><Minus/></button>
    </>}
    <button aria-label="Restablecer vista" title="Restablecer vista · R" onClick={()=>api.current?.interact('reset')}><RotateCcw/></button>
   </div>
   {powers[id]&&<button className={css.equip} title={powers[id].hint} onClick={()=>api.current?.interact('equip')}>
     <Zap fill="currentColor"/><span><small>Poder del local</small>{powers[id].equip}</span>
   </button>}
   {id==='autos-rs-montijo'&&<button className={css.toCourt} onClick={()=>api.current?.workshop()}><CarFront/>Comprar y tunear<ArrowUpRight size={16}/></button>}
   {id==='autoescuela-agora'&&<button className={css.toCourt} onClick={()=>setExam(true)}><CarFront/>{api.current?.licensed()?'Carnet obtenido · Practicar':'Examen de conducir'}<ArrowUpRight size={16}/></button>}
   {id==='zonasport'&&<button className={css.toCourt} onClick={()=>api.current?.interact('court')}><span/>Tenis con amigos<ArrowUpRight size={16}/></button>}
   <div className={css.interact}>
    <div className={css.gesture}><MoveHorizontal size={17}/> Arrastra para mirar</div>
    <div className={css.showActions}>
     <button className={css.showAction} onClick={()=>api.current?.interact('toggle')} aria-pressed={active} title={action+' · E'}>{active?<RotateCcw/>:<Sparkle fill="currentColor"/>}{action}</button>
     <button onClick={()=>api.current?.interact('detail')} title={lens+' · V'} aria-pressed={detail}>{car&&!detail?<CarFront/>:<Scan/>}{lens}</button>
    </div>
   </div>
  </>}
  <footer>
   <div className={css.visitNext}>
    <button aria-label="Local anterior" onClick={()=>next(-1)}><ChevronLeft/></button>
    <span>{String(n+1).padStart(2,'0')} / {shops.length}</span>
    <button aria-label="Local siguiente" onClick={()=>next(1)}><ChevronRight/></button>
   </div>
   <div className={css.shopLinks}>
    <a target="_blank" rel="noopener noreferrer" href={'/proyectos/'+id}>Ver proyecto <ArrowUpRight/></a>
    <a target="_blank" rel="noopener noreferrer" href={shop.url}>{ed.web} <ArrowUpRight/></a>
   </div>
  </footer>
 </section>;
}
