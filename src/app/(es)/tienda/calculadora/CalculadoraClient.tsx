'use client';
import { collections, scenes, type Scene } from '@/lib/showroom';
import { track } from '@vercel/analytics';
import { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { buildCart, clearStorage, contactErrors, INITIAL_STATE, isStepValid, loadFromStorage, reducer, saveToStorage, TOTAL_STEPS, type WizardAction } from './_lib/state';
import ProgressBar from './_components/ProgressBar';
import Summary from './_components/Summary';
import MobileSummaryBar from './_components/MobileSummaryBar';
import SeoHorasBlock from './_components/SeoHorasBlock';
import { StepProject, StepServices, StepContent, StepContact, StepReview } from './_components/Steps';
import styles from './quote.module.css';

export default function CalculadoraClient() {
  const [state, rawDispatch] = useReducer(reducer, INITIAL_STATE);
  const [notice,setNotice] = useState('');
  const notesEdited = useRef(false);
  const started = useRef(false);
  const recordedSteps = useRef(new Set<number>());
  function dispatch(action: WizardAction) {
    if (action.type === 'SET_CONTACT') {
      if ('notes' in action.patch) notesEdited.current = true;
      if (notice) setNotice('');
    }
    if (action.type !== 'HYDRATE' && action.type !== 'RESET' && !started.current) {
      started.current = true;
      try { track('calculator_start', { source: 'quote' }); } catch { /* Optional analytics. */ }
    }
    rawDispatch(action);
  }
  const [hydrated, setHydrated] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const shouldFocus = useRef('');
  const workspace = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const restored = loadFromStorage();
    if (restored) rawDispatch({ type: 'HYDRATE', state: restored });
    const updateScene = (initial: boolean) => {
      // Switching demos in the same tab updates only the unedited sample.
      if (notesEdited.current) return;
      const sector = window.location.hash.slice(1) as Scene;
      const scene = scenes.includes(sector) ? collections[sector] : null;
      if (initial && scene) rawDispatch({ type: 'GOTO', step: 1 });
      if (scene || !initial) rawDispatch({ type: 'SET_CONTACT', patch: {
        notes: scene ? 'Vi la demostración de ' + scene.title.toLowerCase() + '. Quiero que mis clientes puedan ' + scene.ask + '. Necesito valorar esta función aparte.' : '',
      }});
    };
    updateScene(true);
    const changed = () => updateScene(false);
    window.addEventListener('hashchange', changed);
    // Browser-only recovery must finish before writing the initial server-rendered defaults.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrated(true);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  useEffect(() => { if (hydrated) saveToStorage(state); }, [state, hydrated]);
  useEffect(() => {
    if (!shouldFocus.current) return;
    const selector = shouldFocus.current;
    shouldFocus.current = '';
    const target = workspace.current?.querySelector<HTMLElement>(selector);
    if(!target) return;
    target.focus({preventScroll:true});
    const top=target.getBoundingClientRect().top;
    if(selector!=='#quote-step-title')target.scrollIntoView({block:'center',behavior:'instant'});
    else if(top<100||top>window.innerHeight*.6)target.scrollIntoView({block:'start',behavior:'instant'});
  }, [state]);
  const goTo = (step: number) => {
    if (step === TOTAL_STEPS && !isStepValid(4, state)) {
      const errors = contactErrors(state.contact);
      setNotice(errors.email || errors.phone || 'Comprueba los datos de contacto.');
      shouldFocus.current = errors.email ? '#quote-email' : '#quote-phone';
      dispatch({ type:'GOTO',step:4 });
      return;
    }
    setNotice('');
    shouldFocus.current = '#quote-step-title';
    dispatch({ type: 'GOTO', step });
    if (!recordedSteps.current.has(step)) {
      recordedSteps.current.add(step);
      try { track(step === TOTAL_STEPS ? 'calculator_complete' : 'calculator_step', { step, source: 'quote' }); } catch { /* Optional analytics. */ }
    }
  };
  const next = () => {
    if (state.step < 4 && !isStepValid(state.step,state)) return;
    goTo(state.step + 1);
  };
  const reset = () => { notesEdited.current = false; clearStorage(); started.current = false; recordedSteps.current.clear(); shouldFocus.current = '#quote-step-title'; dispatch({ type: 'RESET' }); setConfirmReset(false); setNotice('Presupuesto reiniciado.'); };
  const cart = buildCart(state);
  return <div ref={workspace} className={styles.workspace}>
    {state.contact.notes && state.step < 4 && <p className="mb-5 text-sm text-cyan-100 max-w-2xl">{state.contact.notes}</p>}
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-12"><div className="min-w-0"><ProgressBar step={state.step} onSelect={goTo} /><section aria-labelledby="quote-step-title" className={`${styles.panel} mt-6 p-5 sm:p-8 lg:p-9`}>
      {state.step === 1 && <StepProject state={state} dispatch={dispatch} />}{state.step === 2 && <StepServices state={state} dispatch={dispatch} />}{state.step === 3 && <StepContent state={state} dispatch={dispatch} />}{state.step === 4 && <StepContact state={state} dispatch={dispatch} />}{state.step === 5 && <StepReview state={state} cart={cart} onEdit={goTo} />}
      <p role="status" className="mt-4 text-sm text-amber-200">{notice}</p>
      <div className={`${styles.actions} mt-8 flex items-center justify-between gap-3 border-t border-white/10 pt-6`}><button type="button" onClick={() => goTo(state.step - 1)} disabled={state.step === 1} className={styles.button}><ArrowLeft size={16} /><span>Anterior</span></button>{state.step < TOTAL_STEPS && <button type="button" onClick={next} className={`${styles.button} ${styles.primary}`}><span>{state.step === 4 ? 'Ver presupuesto' : 'Continuar'}</span><ArrowRight size={16} /></button>}</div>
    </section><div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="max-w-sm text-xs leading-relaxed text-white/50">Tus selecciones se conservan en esta pestaña. Los datos de contacto solo se mantienen mientras usas la página.</p><button type="button" onClick={() => setConfirmReset(v => !v)} className={`${styles.textButton} inline-flex items-center gap-2 text-xs`} aria-expanded={confirmReset}><RotateCcw size={13} />Empezar de nuevo</button></div>{confirmReset && <div className="mt-3 flex flex-wrap items-center gap-4 rounded-xl border border-white/15 p-4"><p className="text-sm text-white/75">¿Descartar las selecciones y el contexto?</p><button type="button" className={styles.button} onClick={() => setConfirmReset(false)}>Conservar</button><button type="button" className={`${styles.button} ${styles.primary}`} onClick={reset}>Reiniciar</button></div>}</div><div className="sticky top-28 hidden lg:block"><Summary cart={cart} /></div></div>
    {state.step !== TOTAL_STEPS && <MobileSummaryBar cart={cart} />}
    <SeoHorasBlock />
  </div>;
}
