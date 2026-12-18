import { useId } from 'react';

/** Illustrative furnished plans for the fictional demo inventory. No parcel data. */
function Bed({ x, y, wide = false }: { x: number; y: number; wide?: boolean }) {
  const w = wide ? 29 : 19;
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} strokeWidth={1} data-bedroom="">
      <rect x={0} y={0} width={w} height={33} rx={1.6} fill="#315d71" />
      <path d={'M0 11H' + w + 'M0 14H' + w} opacity=".7" />
      <rect x={2} y={2.2} width={wide ? 11 : 15} height={6} rx={1} />
      {wide && <rect x={16} y={2.2} width={11} height={6} rx={1} />}
      <path d={'M' + (w + 2) + ' 0h8v9h-8z'} />
      <circle cx={w + 6} cy={4} r={1.6} />
    </g>
  );
}
function Table({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} strokeWidth="1.1">
      <circle r="13" fill="#355b6d" />
      {[0, 90, 180, 270].map((deg) => (
        <g key={deg} transform={'rotate(' + deg + ')'}>
          <rect x="-5.5" y="-20" width="11" height="6.5" rx="1.8" />
          <path d="M-5 -18H5" />
        </g>
      ))}
      <circle r="3" opacity=".7" />
    </g>
  );
}
function Lounge({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} strokeWidth="1.08">
      <rect x={0} y={0} width={44} height={17} rx={2} fill="#285771" />
      <path d="M5 0V12H39V0M22 0V12" />
      <rect x={11} y={-18} width={22} height={11} rx={2} fill="#274b5c" />
      <path d="M16 -14h5v4h-5z" />
      <circle cx="27" cy="-13" r="2" fill="#80cba4" stroke="none" />
    </g>
  );
}
function Bath({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} strokeWidth="1">
      <rect x="0" y="0" width="32" height="12" rx="1" fill="#28546b" />
      <rect x="2" y="2" width="28" height="8" rx="3.5" />
      <circle cx="6" cy="6" r="1" />
      <path d="M0 18h6a4 4 0 0 1 0 8H0ZM0 20h3v6M20 17v11H32V17Z" />
      <ellipse cx="26" cy="22.5" rx="3.5" ry="3" />
    </g>
  );
}
function Plant({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + r / 7 + ')'} stroke="#a9f6b6" strokeWidth=".7">
      <circle r="7" fill="#336754" />
      <path d="M-4 4L4 -4M0 0L-1 -5M-2 2L5 0M-3 3L-5 -2" />
    </g>
  );
}
function Entry({ x, y, mirror = false }: { x: number; y: number; mirror?: boolean }) {
  return (
    <path
      strokeWidth=".8"
      d="M0 0V-14Q14 -14 14 0"
      transform={'translate(' + x + ' ' + y + ') scale(' + (mirror ? -1 : 1) + ' 1)'}
    />
  );
}
function Kitchen({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} strokeWidth={1}>
      <path d="M0 0H43V11H0ZM12 0V11M28 0V11M16 2h9v7h-9z" />
      {[33, 38].map((x) => (
        <g key={x}>
          <circle cx={x} cy={3} r="1.2" />
          <circle cx={x} cy={7.8} r="1.2" />
        </g>
      ))}
    </g>
  );
}

function ThreeRooms({ stairs }: { stairs: boolean }) {
  const edge = stairs ? 190 : 206;
  const w = (edge - 12) / 3;
  return (
    <>
      <path d={'M12 14H' + edge + 'V134H91M77 134H12V14'} strokeWidth={3.5} />
      {Array.from({ length: 3 }, (_, i) => (
        <g key={i} transform={'translate(' + (12 + w * i) + ' 14)'}>
          {i > 0 && <path d="M0 0V49" strokeWidth="2.6" />}
          <path d={'M0 49H' + (w - 17) + 'M' + (w - 3) + ' 49H' + w} strokeWidth="2.4" />
          <Entry x={w - 17} y={49} />
          <Bed x={6} y={7} wide={i === 0} />
          <path d="M9 0H37" strokeWidth={3.3} stroke="#61ddff" />
        </g>
      ))}
      <path d="M12 88H36M50 88H55V134" strokeWidth={2.5} />
      <path d="M50 88V102Q36 102 36 88" strokeWidth=".8" />
      <Bath x={17} y={98} />
      <Kitchen x={61} y={78} />
      <Table x={stairs ? 100 : 111} y={111} />
      <Entry x={77} y={134} />
      <Lounge x={edge - 55} y={109} />
      <path
        d={'M' + (edge - 55) + ' 134h39M' + edge + ' 88V121M12 69V79'}
        strokeWidth="3.3"
        stroke="#61ddff"
      />
      {stairs ? (
        <g>
          <rect x="122" y="81" width="10" height="43" strokeWidth="1.2" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={'M122 ' + (85 + i * 4.4) + 'h10'} opacity=".8" strokeWidth=".85" />
          ))}
          <path d="M127 121V84M124 90L127 84L130 90" />
          {[29, 56, 86, 116].map((y, i) => (
            <Plant key={y} x={i % 2 === 1 ? 213 : 207} y={y} r={i % 2 === 0 ? 11 : 9} />
          ))}
        </g>
      ) : (
        <>
          <Plant x={218} y={26} />
          <Plant x={218} y={123} />
          <circle cx="218" cy="66" r="6" strokeWidth="1" />
          <path d="M214 52h8v5h-8zM214 75h8v5h-8z" strokeWidth=".9" />
        </>
      )}
    </>
  );
}

function Patio() {
  return (
    <>
      <path d="M56 14H228V134H56V94M56 80V14" strokeWidth="3.5" />
      <path d="M56 70h58M128 70h49M191 70h37M144 70V14M184 134V91H204M218 91H228" strokeWidth={2.5} />
      <Entry x={114} y={70} />
      <Entry x={191} y={70} mirror />
      <path d="M56 94H42Q42 80 56 80" strokeWidth=".8" />
      <path d="M204 91v14q14 0 14-14" strokeWidth=".8" />
      <Bed x={76} y={24} wide />
      <Bed x={158} y={24} />
      <Kitchen x={127} y={122} />
      <Lounge x={69} y={111} />
      <Table x={151} y={98} />
      <Bath x={190} y={99} />
      <path d="M74 14h33M178 14h30M56 35V55M56 101V124M72 134h38" strokeWidth="3.5" stroke="#61ddff" />
      <Plant x={25} y={29} r={11} />
      <Plant x={42} y={44} />
      <Plant x={23} y={119} r={10} />
      <path d="M31 70H52M31 75H52M31 80H52M31 85H52" strokeWidth=".78" opacity=".6" />
    </>
  );
}
function Studio() {
  return (
    <>
      <path d="M31 14H183V57M183 71V134H31V14" strokeWidth="3.5" />
      <path d="M103 14V51M103 65V79H31M136 134V95H144M158 95H183" strokeWidth="2.5" />
      <path
        d="M103 65H89Q89 51 103 51M183 71H169Q169 57 183 57M158 95V109Q144 109 144 95"
        strokeWidth=".85"
      />
      <Bed x={45} y={25} wide />
      <Kitchen x={132} y={15} />
      <Lounge x={45} y={112} />
      <Table x={138} y={61} />
      <Bath x={143} y={100} />
      <path d="M47 14h42M31 30V57M51 134H103M183 31V45" strokeWidth="3.5" stroke="#61ddff" />
      <Plant x={118} y={25} />
      <Plant x={115} y={117} />
      <path d="M9 34H31M9 76H31" stroke="#8abbd4" />
      <circle cx="19" cy="50" r="6" />
      <Plant x={19} y={66} />
    </>
  );
}
const footprint = [
  { x: 12, w: 194, ext: 'M206 14H229V134H206Z' },
  { x: 56, w: 172, ext: 'M12 14H56V134H12Z' },
  { x: 31, w: 152, ext: 'M9 25H31V76H9Z' },
  { x: 12, w: 178, ext: 'M190 14H229V134H190Z' },
];

export default function Plan({ index = 0 }: { index?: number }) {
  const uid = 'flat' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { x, w, ext } = footprint[index] ?? footprint[0];
  return (
    <svg
      viewBox={index === 2 ? '0 0 196 148' : '0 0 240 148'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      aria-hidden="true"
      focusable="false"
      strokeLinejoin="round"
    >
      <defs>
        <pattern id={uid} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 0H6V6" opacity=".2" strokeWidth=".6" />
        </pattern>
        <pattern id={uid + 'e'} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6L6 0" opacity=".42" strokeWidth=".8" />
        </pattern>
      </defs>
      <path d="M0 0H240V148H0Z" fill={'url(#' + uid + ')'} stroke="none" />
      <rect x={x} y="14" width={w} height="120" fill="#133e53" stroke="none" />
      <path d={ext} fill={index === 3 ? '#1a4b41' : '#286273'} stroke="#a9edd3" strokeWidth="1.6" />
      <path d={ext} fill={'url(#' + uid + 'e)'} stroke="none" />
      <path d={'M' + x + ' 7h' + w + 'm0 -3v6M' + x + ' 4v6'} opacity=".65" strokeWidth=".95" />
      {index === 1 ? <Patio /> : index === 2 ? <Studio /> : <ThreeRooms stairs={index === 3} />}
    </svg>
  );
}
