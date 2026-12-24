'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, AudioLines, Check, ChevronDown, ChevronLeft, ChevronRight, Download, Mic, Play, Square, Trash2, UserRoundPlus } from 'lucide-react';
import { townIds, townGroup } from '@/components/reflejo/verbena/guion';
import { newLines, sharedLines, voiceLines } from '@/components/reflejo/voice-lines';
import { useRecorder } from './useRecorder';
import css from './Booth.module.css';

const scripts = {
  Pueblo: voiceLines.filter(line => townIds.has(line.id)),
  Abuelas: voiceLines.filter(line => townGroup(line.cue) === 'Abuela'),
  Vecinos: voiceLines.filter(line => townGroup(line.cue) === 'Vecino'),
  Borrachos: voiceLines.filter(line => townGroup(line.cue) === 'Borracho'),
  Taxis: voiceLines.filter(line => townGroup(line.cue) === 'Taxi'),
  Mercadillo: voiceLines.filter(line => townGroup(line.cue) === 'Mercadillo'),
  Bromas: voiceLines.filter(line => 'Llaves Maletero Boda Nevera Fachada Timbre'.split(' ').includes(townGroup(line.cue))),
  Compañeros: voiceLines.filter(line => 'Perro Gato Cobaya Mascotas'.split(' ').includes(townGroup(line.cue))),
  Equipo: voiceLines.filter(line => 'Andrés Cristian Iván Luis Equipo'.split(' ').includes(townGroup(line.cue))),
  Fiesta: voiceLines.filter(line => ['party','complaint','dance','decor'].includes(line.cue)),
  Karaoke: voiceLines.filter(line => line.cue === 'karaoke'),
  Informativo: voiceLines.filter(line => townGroup(line.cue) === 'Informativo'),
  Nuevas: voiceLines.filter(line => newLines.has(line.id)),
  Perro: voiceLines.filter(line => line.cue === 'dog'),
  Gato: voiceLines.filter(line => line.cue === 'cat'),
  Cobaya: voiceLines.filter(line => line.cue === 'cavy'),
  Cristian: voiceLines.filter(line => line.cue === 'cristian' || line.cue === 'mask'),
  Iván: voiceLines.filter(line => line.cue === 'ivan' || line.cue === 'chair'),
  Andrés: voiceLines.filter(line => line.cue === 'andres' || line.cue === 'meeting'),
  Luis: voiceLines.filter(line => line.cue === 'luis' || line.cue === 'call'),
  Patrulla: voiceLines.filter(line => line.cue.startsWith('officer')),
  'Charla A': voiceLines.filter(line => newLines.has(line.id) && line.cue === 'question'),
  'Charla B': voiceLines.filter(line => newLines.has(line.id) && line.cue === 'answer'),
  Taller: voiceLines.filter(line => line.cue === 'garage'),
  Estación: voiceLines.filter(line => line.cue === 'station'),
  Todas: voiceLines,
  Pesca: voiceLines.filter(line => line.cue === 'fish'),
  Persecución: voiceLines.filter(line => line.cue === 'pursuit'),
  Detención: voiceLines.filter(line => line.cue === 'arrest'),
  'Varias voces': voiceLines.filter(line => sharedLines.has(line.id)),
  Diálogos: voiceLines.filter(line => line.cue === 'question' || line.cue === 'answer'),
};
type Filter = keyof typeof scripts;
const filters = (Object.keys(scripts) as Filter[]).filter(key => scripts[key].length);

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
  const [alias, setAlias] = useState<string>();
  const [expanded,expand]=useState(false);
  const [filter, setFilter] = useState<Filter>('Pueblo');
  const [index, setIndex] = useState(0);
  const script = useRef<HTMLDivElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const lines = scripts[filter];
  const line = lines[index];
  const nickname = alias ?? 'anonimo';
  const valid = /^[a-z][a-z0-9_]{0,23}$/.test(nickname);
  const [permission, setPermission] = useState(false);
  const busy = phase !== 'ready' || recorder.loading;
  const pending = takes.filter(t => t.status === 'pending').length;
  const uploading = takes.some(t => t.status === 'queued' || t.status === 'saving');
  const rejected = takes.some(t => t.status === 'rejected');
  const delivered = takes.filter(t => t.synced).length;
  const recording = phase === 'recording';
  const waiting = phase === 'request';
  const voices = new Map<string, number>();
  for (const { alias } of takes) voices.set(alias, (voices.get(alias) ?? 0) + 1);
  const names = [...voices.keys()].sort();
  const finished = new Set(takes.filter(take => take.alias === nickname).map(take => take.line));
  const count = lines.filter(l => finished.has(l.id)).length;
  const present = takes.filter(t => t.line === line.id);
  const others = takes.filter(t => t.line !== line.id);
  const partner = line.cue === 'question' || line.cue === 'answer'
    ? scripts.Diálogos.find(l => l.cue !== line.cue && l.id.slice(1) === line.id.slice(1))
    : undefined;
  const reply = partner && (takes.find(t => t.line === partner.id && t.alias !== nickname)
    ?? takes.find(t => t.line === partner.id));

  function changeVoice(name: string) {
    if (name !== nickname) setPermission(false);
    recorder.stopPreview();
    recorder.clearError();
    setAlias(name);
    if (!name) nameInput.current?.focus();
  }

  function choose(i: number, next: Filter = filter) {
    recorder.stopPreview();
    recorder.clearError();
    setFilter(next);
    setIndex(i);
  }

  useEffect(() => {
    const list = script.current;
    const row = list?.children[index];
    if (list && row) {
      const rowBox = row.getBoundingClientRect();
      const bounds = list.getBoundingClientRect();
      if (rowBox.top < bounds.top || rowBox.bottom > bounds.bottom)
        list.scrollTop += rowBox.top - bounds.top - (bounds.height - rowBox.height) / 2;
    }
  }, [index, filter]);

  function renderTake(take: typeof takes[number]) {
    const active = playing === take.name;
    const locked = ['saving','queued','deleting'].includes(take.status);
    return <li key={take.id}>
      <button disabled={busy} onClick={() => recorder.listen(take)} aria-label={(active ? 'Parar ' : 'Escuchar ') + take.name}>
        {active ? <Square size={14} fill="currentColor"/> : <Play size={16} fill="currentColor"/>}
      </button>
      <span>{take.line} · {take.alias} · Toma {take.number}
        <small data-saved={take.synced && !take.notice}>{take.status === 'deleting' ? 'Retirando…' :
          take.notice || (take.synced ? 'Guardado en Reflejo' : 'Subiendo…')}</small>
      </span>
      <button disabled={busy} onClick={() => recorder.save(take.audio, take.name)} aria-label={'Descargar ' + take.name}><Download size={17}/></button>
      <button disabled={busy || locked} onClick={() => recorder.remove(take)} aria-label={'Borrar ' + take.name}><Trash2 size={17}/></button>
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
          <p>Cosas de pueblo · {townIds.size} frases nuevas. Elegid vuestro papel y grabad por turnos.</p>
        </div>
        <Tape label={line.id} moving={recording || !!playing}/>
      </div>
      <div className={css.filters} role="group" aria-label="Filtrar el guion">
        {filters.filter((key,i)=>expanded||i<12||key===filter).map(key => <button key={key} disabled={busy} aria-pressed={key === filter}
          onClick={() => choose(Math.max(0, scripts[key].indexOf(line)), key)}>{key}</button>)}
        <button type="button" className={css.catalogue} aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Menos filtros':'Todos los filtros'}</button>
      </div>
      <div className={css.layout}>
        <div className={css.console}>
          <div className={css.options}>
            <label>Tu apodo
              <input ref={nameInput} placeholder={alias === undefined ? 'anonimo' : 'tu_apodo'} value={alias ?? ''} maxLength={24}
                autoCapitalize="off" autoComplete="off" spellCheck={false} aria-invalid={!!nickname && !valid}
                disabled={busy} onChange={e => changeVoice(e.target.value.toLowerCase())}/>
            </label>
            <label className={css.choose}>Frase
              <select aria-label="Elegir frase" value={index} disabled={busy} onChange={e => choose(Number(e.target.value))}>
                {lines.map((l,i) => <option key={l.id} value={i}>{finished.has(l.id) ? '✓ ' : ''}{l.id} · {l.text}</option>)}
              </select>
              <ChevronDown size={16}/>
            </label>
            <span>{!nickname ? 'Escribe otro apodo o elige una voz del grupo.' : 'Usad un apodo distinto por persona. Se verá si publicáis las voces.'}
              {names.length > 0 && valid && <small className={css.progress} aria-live="polite">{count} de {lines.length} grabadas</small>}
            </span>
          </div>
          {!!nickname && !valid && <p className={css.error} role="alert">Empieza con una letra. Usa letras de la a a la z, números o guion bajo.</p>}
          {names.length > 0 && <div className={css.voices} role="group" aria-label="Cambiar de voz">
            <button disabled={busy} onClick={() => changeVoice('')}><UserRoundPlus size={16}/>Otra voz</button>
            {names.map(name => <button key={name} disabled={busy} onClick={() => changeVoice(name)} aria-pressed={nickname === name}>
              {name}{present.some(t => t.alias === name) && <Check size={15} aria-label={'Ya grabó ' + line.id}/>}
            </button>)}
          </div>}
          <label className={css.permission}>
            <input type="checkbox" checked={permission} disabled={busy || !valid} onChange={e => setPermission(e.target.checked)}/>
            <span>Autorizo el envío automático de mi voz y apodo al equipo de Reflejo para su revisión. Las tomas son privadas.</span>
          </label>
          <section aria-label="Grabadora" className={css.deck}>
            <div className={css.scene}><b>{line.id}</b><span>{line.scene}</span><small>{index+1} / {lines.length}</small></div>
            <div className={css.copy} data-long={line.text.length > 18} key={line.id} aria-live="polite">
              <h2>{line.text}</h2>
              <p>{line.direction}</p>
              {partner && <div className={css.dialogue}>
                <button disabled={busy} onClick={() => choose(scripts.Diálogos.indexOf(partner), 'Diálogos')}>
                  {line.cue === 'question' ? 'Ir a la respuesta' : 'Volver a la pregunta'} · {partner.id}
                </button>
                {reply && <button disabled={busy} onClick={() => recorder.listen(reply)}>
                  {playing === reply.name ? <><Square size={13}/>Parar</> : <><Play size={14}/>Escuchar a {reply.alias}</>}
                </button>}
              </div>}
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
              }} disabled={!valid || !permission || recorder.loading || phase === 'saving' || phase === 'packing'}>
                {recording || waiting ? <Square size={17} fill="currentColor"/> : <Mic size={20}/>}
                {recording ? 'Parar' : waiting ? 'Cancelar' : phase === 'saving' ? 'Guardando…' : finished.has(line.id) ? 'Otra toma' : 'Grabar'}
              </button>
              <button onClick={() => choose(index+1)} aria-label="Frase siguiente" disabled={busy || index === lines.length - 1}><ChevronRight/></button>
            </div>
          </section>
          <div className={css.delivery} role="status" data-saved={!busy && !uploading && !pending && !rejected && delivered > 0}>
            {recorder.loading ? 'Recuperando tus tomas…' : waiting || recording || phase === 'saving' ? 'La toma se subirá en cuanto termine la grabación.' :
              takes.some(t => t.status === 'deleting') ? 'Retirando la toma…' : uploading ? 'Subiendo a Reflejo… Espera a que termine.' :
              pending ? <>{pending === 1 ? 'Queda una toma por subir.' : 'Quedan ' + pending + ' tomas por subir.'} <button onClick={recorder.retry}>Reintentar</button></> :
              rejected ? 'Hay tomas sin enviar. Revisa la lista de abajo.' :
              delivered ? <><Check size={18}/> Guardado en Reflejo. Ya puedes salir.</> : 'Cada toma se envía al pulsar Parar o al llegar a 7 segundos.'}
          </div>
          <p className={css.hint} role="status">{waiting ? 'Permite el acceso al micrófono para empezar.' : recording ? 'Grabando… Pulsa Parar al terminar.'
            : sharedLines.has(line.id) ? 'Podéis grabar esta frase por turnos. Pulsad «Otra voz» al pasar el móvil.'
            : 'Graba en un sitio tranquilo. Si vas a gritar, aleja un poco el micro.'}</p>
          {error && <p className={css.error} role="alert">{error}</p>}
          {recorder.localError && <p className={css.error} role="alert">{recorder.localError}</p>}
          <section className={css.takes}>
            <div>
              <h2>Tomas <span aria-live="polite">{takes.length}</span></h2>
              <button disabled={busy || !takes.length} onClick={() => recorder.download()}><Download size={17}/>{phase==='packing'?'Preparando…':'Descargar ZIP'}</button>
            </div>
            {names.length > 1 && <details className={css.downloads}>
              <summary>Descargar por apodo · {names.length} voces</summary>
              {names.map(name => <button key={name} disabled={busy} onClick={() => recorder.download(name)}>
                <Download size={15}/>{name} · {voices.get(name)} {voices.get(name) === 1 ? 'toma' : 'tomas'}
              </button>)}
            </details>}
            {present.length>0 && <ul>{present.map(renderTake)}</ul>}
            {others.length>0 && <details>
              <summary>Otras frases · {others.length} {others.length===1?'toma':'tomas'}</summary>
              <ul>{others.map(renderTake)}</ul>
            </details>}
            <p>Guardamos una copia en este navegador. Si se corta la conexión, vuelve a abrir la cabina aquí para enviar lo pendiente. La papelera retira la toma de la bandeja y borra la copia local. El ZIP es opcional.</p>
          </section>
        </div>
        <aside className={css.script}>
          <div><h2>Guion</h2><span aria-live="polite">{valid && <>{nickname} · {count} de {lines.length} grabadas</>}</span></div>
          <div className={css.rows} ref={script}>
            {lines.map((l, i) => <button key={l.id} disabled={busy} aria-current={index===i} onClick={() => choose(i)}>
              <b>{l.id}</b><span>{l.text}</span>{finished.has(l.id) && <Check size={16} aria-label="Grabada"/>}
            </button>)}
          </div>
        </aside>
      </div>
    </div>
  </main>;
}
