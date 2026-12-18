'use client';

import { useState } from 'react';
import { PhoneForwarded, Check, ArrowDown } from 'lucide-react';
import styles from './voice.module.css';

const scenarios = [
  {
    sector: 'Restaurante',
    question: '¿Me guardas una mesa junto a la ventana?',
    tool: 'Libro de reservas',
    found: 'Hay sitio y se puede elegir mesa',
    answer: 'Sí, la mesa junto a la ventana está libre. ¿Confirmo la reserva para cuatro?',
    blocked: 'El sistema solo indica el aforo',
    handover:
      'Queda sitio para cuatro. Puedo pedir una mesa junto a la ventana y dejar que el equipo te lo confirme. ¿Te viene bien?',
    reason:
      'El aforo disponible permite reservar. Para garantizar una mesa concreta hace falta ver la distribución de la sala.',
  },
  {
    sector: 'Taller',
    question: 'Se me ha encendido un testigo. ¿Puedo llevar el coche hoy?',
    tool: 'Agenda del taller',
    found: 'Queda una cita de diagnóstico',
    answer: 'Puedo ofrecerte una revisión esta tarde. ¿Quieres reservar una hora para el diagnóstico?',
    blocked: 'La agenda no admite más citas',
    handover: 'Hoy no quedan citas. ¿Te paso con recepción para ver qué alternativas tienes?',
    reason:
      'El agente comprueba huecos de diagnóstico. El equipo técnico decide qué hacer con el vehículo y cuánto costará la reparación.',
  },
  {
    sector: 'Hotel',
    question: '¿Puedo entrar antes de la hora habitual?',
    tool: 'Sistema de recepción',
    found: 'La habitación ya está preparada',
    answer: 'Tu habitación ya está lista. Puedes pasar por recepción a recoger la llave.',
    blocked: 'La habitación sigue sin asignar',
    handover:
      'Todavía no puedo confirmarte la entrada. ¿Quieres que avise a recepción para que te llamen cuando esté lista?',
    reason:
      'Para ofrecer la entrada anticipada hay que verificar la reserva, comprobar el estado de la habitación y aplicar las condiciones del hotel.',
  },
] as const;

export default function Scenarios() {
  const [index, setIndex] = useState(0);
  const [blocked, setBlocked] = useState(true);
  const scenario = scenarios[index];
  return (
    <div className={styles.cases}>
      <div role="group" aria-label="Tipo de negocio" className={styles.sectors}>
        {scenarios.map((option, i) => (
          <button key={option.sector} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
            {option.sector}
          </button>
        ))}
      </div>
      <div className={styles.script}>
        <div className={styles.branch}>
          <p key={scenario.sector}>«{scenario.question}»</p>
          <fieldset>
            <legend>{scenario.tool}</legend>
            {[scenario.found, scenario.blocked].map((option, i) => (
              <button type="button" key={i} aria-pressed={!!i === blocked} onClick={() => setBlocked(!!i)}>
                {option}
              </button>
            ))}
          </fieldset>
        </div>
        <ArrowDown className={styles.path} size={24} aria-hidden />
        <div aria-live="polite" aria-atomic="true" className={styles.result}>
          <div key={scenario.sector + String(blocked)}>
            <small>
              {blocked ? <PhoneForwarded size={17} aria-hidden /> : <Check size={17} aria-hidden />}
              {blocked ? 'Interviene el equipo' : 'Responde el agente'}
            </small>
            <p>«{blocked ? scenario.handover : scenario.answer}»</p>
            <span>{scenario.reason}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
