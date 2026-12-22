import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,X} from 'lucide-react';
import {questions,qualifies} from './licence';
import css from './Driving.module.css';

export default function Exam({pass,leave}:{pass(answers:number[]):void;leave():void}){
 const ref=useRef<HTMLElement>(null);
 const [answers,update]=useState<number[]>([]);
 const [choice,choose]=useState(-1);
 const q=questions[answers.length];
 const score=answers.filter((value,i)=>value===questions[i].correct).length;
 useEffect(()=>{ref.current?.focus()},[answers]);
 function next(){
  if(!q){if(qualifies(answers))leave();else update([]);return}
  if(choice<0)return;
  const list=[...answers,choice];update(list);choose(-1);
  if(qualifies(list))pass(list);
 }
 return <div className={css.shade} data-exam="">
  <section className={css.exam} ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Carnet de conducir de Reflejo" onKeyDown={e=>{
   e.stopPropagation();
   if(e.key==='Escape')leave();
   if(e.key==='Tab'){
    const buttons=e.currentTarget.querySelectorAll('button:enabled');
    const first=buttons[0] as HTMLButtonElement,last=buttons[buttons.length-1] as HTMLButtonElement;
    if(e.shiftKey?(e.target===first||e.target===ref.current):e.target===last){e.preventDefault();(e.shiftKey?last:first).focus()}
   }
  }}>
   <header><small>Autoescuela Ágora · {q?'Pregunta '+(answers.length+1)+' / 5':'Resultado'}</small>
    <button onClick={leave} aria-label="Cerrar examen"><X/></button>
   </header>
   <div aria-live="polite">
    <h2>{q?q.prompt:qualifies(answers)?'¡Carnet conseguido!':'Te falta un poco'}</h2>
    {q?<div className={css.answers}>{q.options.map((answer,i)=>
     <button key={answer} aria-pressed={i===choice} onClick={()=>choose(i)}><b>{'ABC'[i]}</b>{answer}</button>)}</div>:
     <p>{score} de 5 aciertos. {qualifies(answers)?'Ya puedes conducir en Reflejo.':'Necesitas cuatro aciertos. Puedes volver a intentarlo.'}</p>}
   </div>
   <footer><span>{q?'Apruebas con 4 aciertos':'Carnet del juego'}</span>
    <button disabled={!!q&&choice===-1} onClick={next}>{q?answers.length===4?'Terminar':'Siguiente':qualifies(answers)?'Listo':'Reintentar'}{q?<ArrowRight/>:<Check/>}</button>
   </footer>
  </section>
 </div>;
}
