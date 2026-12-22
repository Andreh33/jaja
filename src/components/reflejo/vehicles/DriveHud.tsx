'use client';

import { ArrowUp, Backpack, ChevronDown, ChevronUp, Disc3, Flag, Fuel, Gauge, Lightbulb, Power, Radio, Siren, Timer, Zap } from 'lucide-react';
import type { Dashboard } from './cruise';
import type { DriveAction, RoadStatus } from './driving';
import css from './Driving.module.css';

type Props = { road: RoadStatus; car?: Dashboard; command: (action: DriveAction) => void };

function Race({ race,field }: { race: NonNullable<RoadStatus['race']>;field:number }) {
  const { countdown, rank, turn, gate, count, metres, elapsed } = race;
  return (
    <>
      <div className={css.route}>
        <strong aria-label={'Puesto ' + rank + ' de '+field}>{rank}.º <span>/ {field}</span></strong>
        <span><Flag />{gate === count ? 'Meta' : 'Puerta ' + gate + '/' + count}</span>
        <b><ArrowUp aria-label="Rumbo al siguiente control" style={{ transform: 'rotate(' + turn + 'rad)' }} />{metres} m</b>
        <span><Timer />{elapsed.toFixed(1).replace('.', ',')} s</span>
      </div>
      {countdown > 0 && <output className={css.countdown} key={countdown}>{countdown}</output>}
    </>
  );
}

export function DriveHud({ road, car, command }: Props) {
  const { race, drift, pursuit, car: touring, stopped, bag, capacity, cargo, wins, station, cooldown } = road;
  const tyres = Math.round(100 * (1 - (car?.tyres ?? 0)));
  const nitro = car?.nitro ?? 0;
  const boost = wins < 10 ? wins + '/10' : nitro > 0 ? Math.ceil(nitro) + ' s' : cooldown ? cooldown + ' s' : 'Listo';
  const trunk = touring && car && car.speed <= 1 && !race && !drift && (bag > 0 || cargo > 0);
  if (road.arrest > 0) return (
    <div className={css.detained} role="alert">
      <Siren />
      <div><strong>Vehículo inmovilizado</strong><span>Multa de 100 €</span></div>
    </div>
  );
  return (
    <div className={css.road} data-pursuit={!!pursuit}>
      {car && <div className={css.instruments}>
        {touring && <>
          <button type="button" aria-keyshortcuts="J" aria-label={drift?'Cancelar tanda':race ? 'Cancelar carrera' : 'Iniciar carrera'} onClick={() => command('race')}>
            <kbd>J</kbd><Flag /><span>{race||drift ? 'Cancelar' : 'Carrera'}</span>
          </button>
          {road.rival&&<button type="button" title="Reta al coche cercano · F dos veces" onClick={()=>command('flash')}>
            <Lightbulb/><span>Ráfagas</span>
          </button>}
          <button type="button" data-boost={nitro > 0} aria-keyshortcuts="N" aria-label={'Nitro · ' + boost}
            title={wins < 10 ? 'Gana 10 carreras para desbloquear el nitro' : 'Nitro · ' + boost} onClick={() => command('nitro')}>
            <kbd>N</kbd><Zap /><span>Nitro <b>{boost}</b></span>
          </button>
        </>}
        <button type="button" aria-label={'Cambiar de emisora · ' + (station ?? 'Apagada')} aria-keyshortcuts="O"
          title={station ?? 'Radio apagada'} onClick={() => command('radio')}>
          <kbd>O</kbd><Radio /><span>{station ?? 'Radio'}</span>
        </button>
        {touring && <div className={css.tyres} data-alert={tyres <= 25 || car.burning} title="Estado de los neumáticos">
          <Disc3 /><span><em>Ruedas </em>{tyres}%</span>
        </div>}
        {car.fuel !== undefined && <div className={css.tyres} data-alert={car.fuel < 6} title="Gasóleo A · depósito de 50 litros">
          <Fuel /><span>{car.fuel.toFixed(1).replace('.', ',')} l</span>
        </div>}
        {car.broken ? null : stopped ? (
          <button type="button" aria-keyshortcuts="K" className={css.start} onClick={() => command('startEngine')}>
            <kbd>K</kbd><Power /><span>Start engine</span>
          </button>
        ) : !road.licensed && (
          <div className={css.timer} data-alert={road.engine <= 4} title="Tiempo hasta que se pare el motor">
            <Gauge /><span><em>Calado </em>{Math.ceil(road.engine)} s</span>
          </div>
        )}
      </div>}
      {road.checkpoint&&!race&&!drift&&!pursuit&&<div className={css.route}>
        <Siren/>Control · {road.checkpoint.street} <b>{road.checkpoint.distance} m</b><span>{road.checkpoint.seconds} s</span>
      </div>}
      {race && <Race race={race} field={road.field}/>}
      {drift && <div className={css.route} aria-label="Puntuación de derrape">
        <strong>{drift.score} / {drift.target}</strong>
        <b>{drift.outside?'Vuelve · '+Math.ceil(drift.grace)+' s':'×'+drift.combo.toFixed(1)}</b>
        <time>{Math.ceil(drift.seconds)} s</time>
      </div>}
      {pursuit && <div className={css.chase}>
        <Siren /> <span>Guardia Civil</span>
        <strong>{pursuit.arrest ? 'Detención' : pursuit.returning ? 'Vuelve a la patrulla' : pursuit.foot ? 'Agente a pie' : pursuit.hidden > 0 ? 'Sin contacto visual' : pursuit.count > 1 ? pursuit.count+' patrullas' : 'En persecución'}</strong>
        {pursuit.distance !== undefined && <b>{pursuit.distance} m</b>}
        <i style={{transform: 'scaleX(' + pursuit.arrest + ')'}} />
      </div>}
      {trunk && <div className={css.trunk}>
        <span><Backpack />{bag}</span>
        <span>Maletero <b>{cargo}/{capacity}</b></span>
        {bag > 0 && cargo < capacity && <button type="button" aria-keyshortcuts="U" aria-label="Guardar en el maletero" onClick={() => command('stow')}>
          <kbd>U</kbd><ChevronDown />Guardar
        </button>}
        {cargo > 0 && <button type="button" aria-keyshortcuts="Z" aria-label="Sacar del maletero" onClick={() => command('retrieve')}>
          <kbd>Z</kbd><ChevronUp />Sacar
        </button>}
      </div>}
    </div>
  );
}
