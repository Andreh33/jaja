'use client';
import { useId, useRef, useState, type CSSProperties } from 'react';
import { ChevronsLeftRight, MoveUpRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import styles from './street.module.css';

type Props={ id:string; name:string; number:string; title:string; copy:string; source:string; caption:string };
export default function StreetView({id,name,number,title,copy,source,caption}:Props){
  const [cut,setCut]=useState(38);
  const [tracking,setTracking]=useState(false);
  const uid=useId();
  const control=useRef<HTMLInputElement>(null);
  return <section className={styles.view} aria-labelledby={uid}>
    <div className={styles.head}>
      <div>
        <span className={styles.label}>Distrito Latech · Local {number}</span>
        <h2 id={uid}>{title}</h2>
      </div>
      <p>{copy}</p>
    </div>
    <div className={styles.frame} style={{'--cut':cut+'%'} as CSSProperties} data-grab={tracking}>
      <div className={styles.district}>
        <Image src={'/district/'+id+'.webp'} alt={'Escaparate de '+name+' en el distrito 3D'} fill sizes="90vw" unoptimized/>
      </div>
      <div className={styles.photo}>
        <Image src={source} alt={caption+' · '+name} fill sizes="90vw" data-catalog={id==='gonzalez-del-viejo'}/>
      </div>
      <div className={styles.handle} aria-hidden="true"><span><ChevronsLeftRight size={25}/></span></div>
      <input ref={control} type="range" min={0} max={100} value={cut}
        aria-label={'Comparar '+caption.toLowerCase()+' con el local 3D'}
        aria-valuetext={cut+' % de referencia y '+(100-cut)+' % de distrito'}
        onChange={e=>setCut(Number(e.currentTarget.value))}
        onPointerDown={()=>setTracking(true)} onPointerUp={()=>setTracking(false)}
        onPointerCancel={()=>setTracking(false)} onLostPointerCapture={()=>setTracking(false)}
        onBlur={()=>setTracking(false)}/>
    </div>
    <div className={styles.controls}>
      <button type="button" aria-pressed={cut===100} onClick={()=>setCut(100)}>{caption}</button>
      <button type="button" className={styles.middle} onClick={()=>{setCut(50);control.current?.focus({preventScroll:true})}}><ChevronsLeftRight size={17}/> Comparar</button>
      <button type="button" aria-pressed={cut===0} onClick={()=>setCut(0)}>Escaparate 3D</button>
    </div>
    <div className={styles.linkWrap}>
      <Link href={'/distrito#'+id} prefetch={false}>Entrar en el local <MoveUpRight size={19}/></Link>
    </div>
  </section>;
}
