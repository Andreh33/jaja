export const questions=[
 {prompt:'El semáforo está en rojo. ¿Qué haces?',options:['Acelero para cruzar','Me detengo antes de la línea','Toco el claxon y paso'],correct:1},
 {prompt:'¿Qué indica una señal de STOP?',options:['Detención obligatoria','Aparcamiento libre','Fin de la vía'],correct:0},
 {prompt:'Hay una persona cruzando por un paso de peatones. ¿Qué haces?',options:['Paso por detrás sin frenar','La aviso con el claxon','Espero a que termine de cruzar'],correct:2},
 {prompt:'¿Cómo avisas de que vas a girar a la derecha?',options:['Con las luces largas','Con el intermitente derecho','Con el freno de mano'],correct:1},
 {prompt:'¿Qué debes ponerte antes de arrancar un turismo?',options:['El cinturón de seguridad','Los auriculares','Las gafas de sol'],correct:0},
] as const;
export function qualifies(answers:readonly number[]){
 return questions.length===answers.length&&questions.every((q,i)=>Number.isInteger(answers[i])&&answers[i]>=0&&answers[i]<q.options.length)
  &&questions.filter((q,i)=>answers[i]===q.correct).length>=4;
}
