import { LESSONS } from './curso-content';
import { LABS } from './curso-lab';
import { projects } from './projects';

const production = [
  [
    'colegio-santo-tomas',
    'Admisión desde el móvil',
    'Una familia busca los plazos de infantil. ¿Cómo averiguarías en qué paso se pierde?',
  ],
  [
    'toldos-noa',
    'Una consulta incompleta',
    'Te piden «más contactos». ¿Y si ya llegan suficientes, pero faltan datos para responder?',
  ],
  [
    '05-maquinaria',
    'Una pieza por referencia',
    'El cliente quiere enseñar recambios. ¿Necesita una tienda o le basta un catálogo?',
  ],
  [
    'autos-rs-montijo',
    'Del coche a la vivienda',
    '¿Cómo le enseñarías a una inmobiliaria lo que hicimos para un concesionario?',
  ],
  [
    'autoescuela-agora',
    'La reunión del viernes',
    'Alguien promete tenerlo listo el viernes. ¿Qué puedes confirmar hoy?',
  ],
  [
    'quality-homes',
    'Dos oficinas, una consulta',
    'Si mañana te releva otra persona, ¿podría retomar la conversación con lo que dejaste escrito?',
  ],
] as const;

/** A public project illustrates the subject. All questions and business data are fictional. */
export const SERIES = production.map(([project, subject, teaser], order) => ({
  order,
  number: String(order + 1).padStart(2, '0'),
  project,
  credit: projects.find((p) => p.id === project)?.name ?? 'Proyecto del estudio',
  backdrop: '/district/backdrops/' + project + '.webp',
  title: LESSONS[order].title,
  skill: LESSONS[order].skill,
  summary: LESSONS[order].description,
  lab: LABS[order].title,
  subject,
  teaser,
}));
export type Chapter = (typeof SERIES)[number];
export type ClassBrief = Chapter & {
  id: string;
  unlocked: boolean;
  completed: boolean;
  solved: boolean;
  answers: number;
  duration: number;
  watched: number;
};

export { timecode } from './curso-timing';
