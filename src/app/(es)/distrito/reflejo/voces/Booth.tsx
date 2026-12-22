'use client';

import { useRef, useState } from 'react';
import { ArrowUpRight, AudioLines, Check, ChevronDown, ChevronLeft, ChevronRight, Download, Mic, Play, Square, Trash2 } from 'lucide-react';
import { voiceLines } from '@/components/reflejo/voice-lines';
import { useRecorder } from './useRecorder';
import css from './Booth.module.css';

function Tape({ label, moving }: { label: string; moving: boolean }) {
  return <svg className={css.tape} viewBox="0 0 202 132" aria-hidden="true" data-moving={moving}>
    <rect x="1" y="3" width="200" height="128" rx="10" fill="#597873"/>
    <rect x="1" y="1" width="200" height="126" rx="10" fill="#153d41" stroke="#719690" strokeWidth="2"/>
    <rect x="10" y="12" width="182" height="87" rx="5" fill="#fff5da"/>
    <path d="M10 43H192V56H10Z" fill="#ffca53"/>
    <path d="M10 56H192V69H10Z" fill="#f88547"/>
    <path d="M10 69H192V82H10Z" fill="#ed4841"/>
    <rect x="19" y="18" width="32" height="20" rx="3" fill="#0c292e"/>
    <text x="35" y="32" fontFamily="monospace" fontSize="13" textAnchor="middle" fill="#fff5da">{label}</text>
    <text x="59" y="33" fontWeight="800" fontSize="17" fontStyle="italic" fill="#0c292e">Reflejo</text>
    <path d="M118 33H181M22 90H180" stroke="#0c292e"/>
    <rect x="32" y="40" width="138" height="45" rx="22.5" fill="#0c292e"/>
    <rect x="79" y="50" width="44" height="25" rx="2" fill="#799e94"/>
    <path d="M79 50H89Q94 63 89 75H79ZM123 50H117Q113 63 117 75H123Z" fill="#091e20"/>
    {[55,147].map(x => <g key={x} transform={`translate(${x} 62.5)`}>
      <circle r="16" stroke="#60827d" strokeWidth="2" fill="#061a1c"/>
      <circle className={css.reel} r="11.46" stroke="#fff5da" strokeWidth="6" strokeDasharray="5 7"/>
    </g>)}
    <path d="M36 126L42 105H160L166 126Z" fill="#164044" stroke="#73948e"/>
    {[56,79,123,146].map(x => <circle key={x} cx={x} cy={x===79||x===123?114:118} r="4" fill="#071d20"/>)}
    {[11,191].map(x => <circle key={x} cx={x} cy="116" r="3" fill="#adc4b0"/>)}
  </svg>;
}

export default function Booth() {
  const recorder = useRecorder();
  const { takes, playing, phase, elapsed, error } = recorder;
  const [alias, setAlias] = useState('');
  const [index, setIndex] = useState(0);
  const script = useRef<HTMLDivElement>(null);
  const line = voiceLines[index];
  const nickname = alias || 'anonimo';
  const valid = /^[a-z][a-z0-9_]{0,23}$/.test(nickname);
  const busy = phase !== 'ready';
  const recording = phase === 'recording';
  const waiting = phase === 'request';
  const finished = new Set(takes.map(take => take.line));
  const present = takes.filter(t => t.line === line.id);
  const others = takes.filter(t => t.line !== line.id);

  function choose(i: number) {
    recorder.stopPreview();
    recorder.clearError();
    setIndex(i);
    const list = script.current;
    const row = list?.children[i];
    if (list && row) {
      const rowBox = row.getBoundingClientRect();
      const bounds = list.getBoundingClientRect();
      if (rowBox.top < bounds.top || rowBox.bottom > bounds.bottom)
        list.scrollTop += rowBox.top - bounds.top - (bounds.height - rowBox.height) / 2;
    }
  }

  function renderTake(take: typeof takes[number]) {
    const active = playing === take.name;
    return <li key={take.name}>
      <button disabled={busy} onClick={() => recorder.listen(take)} aria-label={(active ? 'Parar ' : 'Escuchar ') + take.name}>
        {active ? <Square size={14} fill="currentColor"/> : <Play size={16} fill="currentColor"/>}
      </button>
      <span>{take.line} · {take.alias} · Toma {take.number}</span>
      <button disabled={busy} onClick={() => recorder.save(take.audio, take.name)} aria-label={'Descargar ' + take.name}><Download size={17}/></button>
      <button disabled={busy} onClick={() => recorder.remove(take)} aria-label={'Borrar ' + take.name}><Trash2 size={17}/></button>
    </li>;
  }

  return <main className={css.booth} id="main-content" tabIndex={-1}>
    <div className={css.wrap}>
      <header className={css.header}>
        <strong><AudioLines aria-hidden="true" size={23}/>Reflejo</strong>
        <a href="/distrito/reflejo" target="_blank" rel="noopener">Abrir el juego <ArrowUpRight size={16}/></a>
      </header>
      <div className={css.hero}>
        <div>
          <h1>Cabina de voces</h1>
          <p>Elige una frase y pon voz a los vecinos de Montijo y Puebla.</p>
        </div>
        <Tape label={line.id} moving={recording || !!playing}/>
      </div>
      <div className={css.layout}>
        <div className={css.console}>
          <div className={css.options}>
            <label>Tu alias
              <input placeholder="anonimo" value={alias} maxLength={24} autoCapitalize="off" autoComplete="off" spellCheck={false}
                aria-invalid={!valid} disabled={busy} onChange={e => setAlias(e.target.value.toLowerCase())}/>
            </label>
            <label className={css.choose}>Frase
              <select aria-label="Elegir frase" value={index} disabled={busy} onChange={e => choose(Number(e.target.value))}>
                {voiceLines.map((l,i) => <option key={l.id} value={i}>{finished.has(l.id) ? '✓ ' : ''}{l.id} · {l.text}</option>)}
              </select>
              <ChevronDown size={16}/>
            </label>
            <span>Usad un apodo distinto por persona. Se verá si publicáis las voces.</span>
          </div>
          {!valid && <p className={css.error} role="alert">Empieza con una letra. Usa letras de la a a la z, números o guion bajo.</p>}
          <section aria-label="Grabadora" className={css.deck}>
            <div className={css.scene}><b>{line.id}</b><span>{line.scene}</span><small>{index+1} / {voiceLines.length}</small></div>
            <div className={css.copy} data-long={line.text.length > 18} key={line.id} aria-live="polite">
              <h2>{line.text}</h2>
              <p>{line.direction}</p>
            </div>
            <div className={css.ruler}>
              <div><i style={{width: recording ? elapsed / 7 * 100 + '%' : '0%'}}/></div>
              <span>{recording ? elapsed.toFixed(1).replace('.', ',') + ' / 7 s' : 'Máx. 7 s'}</span>
            </div>
            <div className={css.transport}>
              <button onClick={() => choose(index-1)} aria-label="Frase anterior" disabled={busy || index === 0}><ChevronLeft/></button>
              <button className={css.record} data-recording={recording} onClick={() => {
                if (recording || waiting) recorder.stop();
                else void recorder.record(line.id, nickname);
              }} disabled={!valid || phase === 'saving' || phase === 'packing'}>
                {recording || waiting ? <Square size={17} fill="currentColor"/> : <Mic size={20}/>}
                {recording ? 'Parar' : waiting ? 'Cancelar' : phase === 'saving' ? 'Guardando…' : present.length ? 'Otra toma' : 'Grabar'}
              </button>
              <button onClick={() => choose(index+1)} aria-label="Frase siguiente" disabled={busy || index === voiceLines.length - 1}><ChevronRight/></button>
            </div>
          </section>
          <p className={css.hint} role="status">{waiting ? 'Permite el acceso al micrófono para empezar.' : recording ? 'Grabando… Pulsa Parar al terminar.' : 'Graba en un sitio tranquilo. Si vas a gritar, aleja un poco el micro.'}</p>
          {error && <p className={css.error} role="alert">{error}</p>}
          <section className={css.takes}>
            <div>
              <h2>Tomas <span aria-live="polite">{takes.length}</span></h2>
              <button disabled={busy || !takes.length} onClick={recorder.download}><Download size={17}/>{phase==='packing'?'Preparando…':'Descargar ZIP'}</button>
            </div>
            {present.length>0 && <ul>{present.map(renderTake)}</ul>}
            {others.length>0 && <details>
              <summary>Otras frases · {others.length} {others.length===1?'toma':'tomas'}</summary>
              <ul>{others.map(renderTake)}</ul>
            </details>}
            <p>Los audios se quedan en esta pestaña. Descarga el ZIP antes de cerrar o recargar. Comparte solo voces con permiso para usarlas en el juego.</p>
          </section>
        </div>
        <aside className={css.script}>
          <div><h2>Guion</h2><span>{finished.size} de {voiceLines.length} grabadas</span></div>
          <div className={css.rows} ref={script}>
            {voiceLines.map((l, i) => <button key={l.id} disabled={busy} aria-current={index===i} onClick={() => choose(i)}>
              <b>{l.id}</b><span>{l.text}</span>{finished.has(l.id) && <Check size={16} aria-label="Grabada"/>}
            </button>)}
          </div>
        </aside>
      </div>
    </div>
  </main>;
}
