import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { watchPresence, type VisitSlot } from '../src/components/reflejo/presence';
import { visitVisibility } from '../src/app/(es)/admin/(protected)/reflejo/visibility';
import { VisitDetail } from '../src/app/(es)/admin/(protected)/reflejo/controls';

function browser() {
  const timers = new Map<number, { run: () => void; delay: number }>();
  const signals: {id:string; seq:number; status:string; played:boolean; share:boolean; credentials:RequestCredentials|undefined}[]=[];
  let index=0;
  const register = (run: () => void, delay:number) => {
    timers.set(++index,{run,delay});
    return index;
  };
  const cancel = (id:number) => timers.delete(id);
  const win=Object.assign(new EventTarget(),{crypto:globalThis.crypto,setInterval:register,clearInterval:cancel,setTimeout:register,clearTimeout:cancel});
  const doc=Object.assign(new EventTarget(),{hidden:false});
  const nav={doNotTrack:'0',globalPrivacyControl:false};
  const replaced=new Map<string,PropertyDescriptor|undefined>();
  const previousPreview=process.env.NEXT_PUBLIC_LATECH_PREVIEW;
  delete process.env.NEXT_PUBLIC_LATECH_PREVIEW;
  for(const [key,value] of Object.entries({
    window:win, document:doc, navigator:nav,
    fetch:async (url:string, init:RequestInit)=>{
      assert.equal(url,'/api/distrito/visita');
      signals.push({...JSON.parse(String(init.body)),credentials:init.credentials});
      return new Response(null,{status:204});
    },
  })) {
    replaced.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
    Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  return {timers,signals,nav,win,
    hide(hidden:boolean) {
      doc.hidden=hidden;
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    restore(){
      for(const [key,descriptor] of replaced)
        if(descriptor) Object.defineProperty(globalThis,key,descriptor);
        else Reflect.deleteProperty(globalThis,key);
      if(previousPreview===undefined)delete process.env.NEXT_PUBLIC_LATECH_PREVIEW;
      else process.env.NEXT_PUBLIC_LATECH_PREVIEW=previousPreview;
    },
  };
}

test('Portada, privacidad, pausa y error de imagen terminan la presencia sin reactivarla',()=>{
  const b=browser(), slot:VisitSlot={id:'',seq:0,entered:false};
  try {
    b.nav.doNotTrack='1';
    assert.equal(watchPresence(slot,false),undefined);
    b.nav.doNotTrack='0';
    b.nav.globalPrivacyControl=true;
    assert.equal(watchPresence(slot,false),undefined);
    b.nav.globalPrivacyControl=false;
    assert.equal(watchPresence(slot,true),undefined);
    assert.equal(slot.id,'');
    assert.equal(b.timers.size,0);

    const dispose=watchPresence(slot,false)!;
    slot.send!('cover',false,false,false);
    slot.send!('social',false,false,false);
    slot.send!('play',true,false,true);
    slot.send!('pause',true,false,true);
    b.hide(true);
    b.win.dispatchEvent(new Event('pagehide'));
    b.hide(false);
    slot.send!('play',true,false,true);
    // React cleans up the old effect before enabling the error view.
    dispose();
    assert.equal(watchPresence(slot,true),undefined);
    b.win.dispatchEvent(new Event('pageshow'));
    b.hide(false);
    assert.equal(slot.send,undefined);
    assert.equal(b.timers.size,0);
    assert.deepEqual(b.signals.map(p=>p.status),['portada','jugando','pausa','fuera','pausa','jugando','fuera']);
    assert.ok(b.signals.every((p,i)=>p.id===slot.id && p.seq===i+1 && p.played===(i>0)));
    for(const p of b.signals) {
      const shared=['jugando','pausa'].includes(p.status);
      assert.equal(p.share,shared);
      assert.equal(p.credentials,shared?'same-origin':'omit');
    }
  } finally {b.restore();}
});

test('El panel oculta los detalles sin hidratación, al caducar sin red y al salir de la pestaña',()=>{
  const html=renderToStaticMarkup(createElement(VisitDetail,{until:90000,value:'Alicia',fallback:'Anónimo'}));
  assert.match(html,/Anónimo/);
  assert.doesNotMatch(html,/Alicia/);
  const b=browser();
  try {
    const issued=Date.now()+1000, first=issued+25, last=issued+90_000;
    const watched=visitVisibility(issued,[last,first]);
    assert.equal(watched.snapshot(),Infinity);
    const stop=watched.subscribe(()=>{});
    assert.equal(watched.snapshot(),issued);
    for(const end of [first,last]) {
      assert.equal(b.timers.size,1);
      const [id,t]=Array.from(b.timers)[0];
      assert.equal(t.delay,end-watched.snapshot());
      b.timers.delete(id);
      t.run();
      assert.equal(watched.snapshot(),end);
    }
    assert.equal(b.timers.size,0);
    stop();
    const another=visitVisibility(issued,[last]);
    const release=another.subscribe(()=>{});
    b.hide(true);
    b.hide(false);
    assert.equal(b.timers.size,0);
    assert.equal(another.snapshot(),Infinity);
    release();
  } finally {b.restore();}
});
