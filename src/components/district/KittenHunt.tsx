import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import Image from 'next/image';
import Link from 'next/link';
import { nextClue, shops } from './street';
import css from './District.module.css';

export const kittens = ['Cobre', 'Pizarra', 'Nube'] as const;
export const kittenImage = (n: number) => '/district/cats/' + kittens[n].toLowerCase() + '.webp';

export function KittenHunt({ trail, found, close }: { trail: number[]; found: number[]; close: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const completed = found.length === kittens.length;
  const target = picked ?? trail.find((id) => !found.includes(id)) ?? trail[0];
  const n = trail.indexOf(target);
  const name = kittens[n];
  return (
    <>
      <span className={css.intro}>Reto diario · {found.length}/3</span>
      <Dialog.Title className={css.title}>{completed ? '¡Están en casa!' : 'Los gatos del distrito'}</Dialog.Title>
      <Dialog.Description className={css.copy}>
        {completed
          ? 'Los tres han vuelto a casa. Han dejado una pista para ti en el laboratorio.'
          : 'Elige un gato para ver su pista. Tócalo cuando lo encuentres en la calle.'}
      </Dialog.Description>
      <div className={css.cats}>
        {trail.map((id, i) => (
          <button
            type="button"
            className={css.portrait}
            key={id}
            aria-pressed={!completed && target === id}
            aria-label={kittens[i] + (found.includes(id) ? ', en casa' : ', ver pista')}
            disabled={completed}
            onClick={() => setPicked(id)}
            data-found={found.includes(id)}
          >
            <Image src={kittenImage(i)} alt="" width={100} height={100} loading="eager" unoptimized />
            <span>{kittens[i]}</span>
            {found.includes(id) && <Check size={19} />}
          </button>
        ))}
      </div>
      {!completed && (
        <p className={css.clue} aria-live="polite" aria-atomic="true" key={target}>
          {found.includes(target)
            ? name + ' ya está en casa. Su última pista estaba en ' + shops[target].name + '.'
            : name + ' está en la acera. ' + nextClue([target], [])}
        </p>
      )}
      {completed ? (
        <Link href="/lab/senal" className={css.primary}>
          Descubrir la señal secreta
          <Sparkles size={18} />
        </Link>
      ) : (
        <button type="button" className={css.primary} onClick={close}>
          Volver a buscar
        </button>
      )}
      <p className={css.note}>
        El recorrido cambia a medianoche, hora de España peninsular. El progreso se guarda en este navegador.
      </p>
    </>
  );
}
