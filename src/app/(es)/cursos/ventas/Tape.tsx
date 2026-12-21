import { useId } from 'react';
import s from './tape.module.css';

function Reel({ cx, filled, u }: { cx: number; filled: number; u: (key: string) => string }) {
  return (
    <g transform={'translate(' + cx + ' 143)'}>
      <circle r={72} fill={u('light')} />
      <circle r={filled} fill="#37261d" stroke="#0f1820" strokeWidth="2" />
      {Array.from({ length: Math.max(0, Math.floor((filled - 38) / 2)) }, (_, i) => (
        <circle key={i} r={38 + i * 2} stroke="#503933" fill="none" strokeWidth=".8" />
      ))}
      <circle r={37} fill="#0b1014" />
      <g className={s.rotor}>
        <circle r={34} fill="#aea894" stroke="#120e0c" strokeWidth="2" />
        <circle r={31} fill="#eee7cf" stroke="#fff9ee" strokeWidth="2" />
        <circle r={20} fill="#0e181e" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <g key={angle} transform={'rotate(' + angle + ')'}>
            <path d="M-3.5 -22V-14Q0 -11 3.5 -14V-22" fill="#eee7cf" />
            <path
              d="M-6 -26Q-1 -29 6 -26"
              stroke="#b3a68e"
              strokeWidth="2.7"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    </g>
  );
}

export default function Tape({ index }: { index: number }) {
  const key = useId().replace(/:/g, '');
  const gid = (name: string) => key + '-' + name;
  const u = (name: string) => 'url(#' + gid(name) + ')';
  return (
    <svg viewBox="0 0 488 299" className={s.tape} aria-hidden="true">
      <defs>
        <linearGradient id={gid('metal')} x1="0%" y1="0%" x2="95%" y2="35%">
          <stop stopColor="#4e6268" />
          <stop offset=".07" stopColor="#303d42" />
          <stop offset=".6" stopColor="#263138" />
          <stop offset="1" stopColor="#19252d" />
        </linearGradient>
        <linearGradient id={gid('paper')} x1=".2" y1="0" x2=".95" y2="1">
          <stop stopColor="#fff8e4" />
          <stop offset=".37" stopColor="#efe9d6" />
          <stop offset="1" stopColor="#cfc8ad" />
        </linearGradient>
        <linearGradient id={gid('window')} x1="0" y1=".34" x2="1" y2=".82">
          <stop stopColor="#faf8df" stopOpacity=".09" />
          <stop offset=".23" stopColor="#ecf1f3" stopOpacity=".13" />
          <stop offset=".23" stopColor="#fff" stopOpacity=".02" />
          <stop offset=".65" stopColor="#fff" stopOpacity="0" />
          <stop offset=".65" stopColor="#fff" stopOpacity=".07" />
          <stop offset=".73" stopColor="#fff" stopOpacity=".12" />
          <stop offset=".73" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={gid('light')}>
          <stop stopColor="#5a6763" />
          <stop offset="1" stopColor="#13191b" />
        </radialGradient>
        <pattern id={gid('grooves')} width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0H4" stroke="#060909" strokeWidth="1.3" />
        </pattern>
        <pattern id={gid('mesh')} width="7" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".6" fill="#161c22" opacity=".22" />
          <circle cx="6" cy="4" r=".4" fill="#7e6a56" opacity=".28" />
        </pattern>
        <clipPath id={gid('clip')}>
          <rect x="95" y="101" width="298" height="84" rx="38" />
        </clipPath>
      </defs>
      <rect x="3" y="7" width="482" height="292" rx="18" fill="#030609" />
      <rect
        x="3"
        y="2"
        width="482"
        height="288"
        rx="16"
        stroke="#69747a"
        strokeWidth="1.5"
        fill={u('metal')}
      />
      <rect x="9" y="7" width="470" height="277" rx="13" stroke="#131a1d" fill={u('grooves')} />
      <rect
        x="28"
        y="22"
        width="432"
        height="200"
        rx="10"
        stroke="#0c1416"
        strokeWidth="4"
        fill={u('paper')}
      />
      <rect x="29" y="23" width="430" height="198" rx="9" fill={u('mesh')} />
      <path d="M29 90H459V173H29Z" fill="#ed6f3a" />
      <path d="M29 99H459V115H29ZM29 121H459V131H29Z" fill="#ffb45c" />
      <path d="M29 155H459V167H29Z" fill="#9d371e" />
      <rect x="43" y="37" width="44" height="40" rx="2" fill="#172025" />
      <g fontFamily="Arial,sans-serif" fontWeight="900" fill="#18212a">
        <text x="54" y="67" fontSize="28" fill="#faf2db">
          A
        </text>
        <text x="101" y="66" fontSize="31" letterSpacing="-1.5">
          Latech
        </text>
        <text x="437" y="68" textAnchor="end" fontSize="32" fontWeight="700" letterSpacing="-1">
          0{index + 1}
        </text>
        <text x="101" y="206" fontFamily="monospace" fontSize="11" letterSpacing="2">
          FORMACIÓN COMERCIAL
        </text>
        <text x="436" y="206" textAnchor="end" fontSize="11" letterSpacing="1.8">
          ESTÉREO
        </text>
      </g>
      <path d="M102 74H438" stroke="#26353b" />
      <rect x="90" y="97" width="308" height="94" rx="44" fill="#172025" stroke="#151b1f" strokeWidth="2" />
      <g clipPath={u('clip')}>
        <rect x="95" y="101" width="298" height="84" fill="#11181c" />
        <Reel cx={143} filled={66 - index * 7} u={u} />
        <Reel cx={345} filled={45 + index * 7} u={u} />
        <path d="M185 102H303V184H185Z" fill="#161e23" fillOpacity=".37" />
        <g stroke="#c7c7b1" strokeWidth="1.5">
          {Array.from({ length: 15 }, (_, i) => (
            <path key={i} d={'M' + (195 + i * 7) + ' 154v-' + (i % 7 === 0 ? 17 : 6)} />
          ))}
        </g>
        <path d="M95 101H393V185H95Z" fill={u('window')} />
      </g>
      <path
        d="M62 288L81 239Q83 232 91 232H397Q405 232 407 239L426 288"
        fill={u('metal')}
        stroke="#6b797b"
        strokeWidth="1.3"
      />
      <path d="M73 287L91 242H397L415 287" fill={u('grooves')} />
      {[109, 170, 318, 379].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy={i === 0 || i === 3 ? 271 : 265}
          r={i === 0 || i === 3 ? 9 : 7}
          fill="#0b1015"
          stroke="#616c69"
        />
      ))}
      {[
        [19, 19],
        [469, 19],
        [19, 273],
        [469, 273],
        [244, 249],
      ].map(([x, y], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ') rotate(' + (i * 29 + 12) + ')'}>
          <circle r="9" fill="#0f1518" />
          <circle r="6" fill="#a2aaa0" stroke="#e0e0cc" />
          <path d="M-5 0H5M0 -5V5" stroke="#303b3d" strokeWidth="2.2" />
        </g>
      ))}
    </svg>
  );
}
