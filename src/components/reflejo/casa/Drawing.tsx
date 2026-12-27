import type { PointerEvent } from 'react';
import { catalog, swatches, stair, type Design, type Furnishing } from './plan';
function SymbolItem({ o, active, index }: { o: Furnishing; active: boolean; index: number }) {
  const { w, d, layer, name } = catalog[o.kind],
    bed = o.kind === 'bed' || o.kind === 'single',
    seat = ['sofa', 'lounge', 'armchair'].includes(o.kind);
  return (
    <g
      transform={'translate(' + o.x + ' ' + o.z + ') rotate(' + -o.angle * 15 + ')'}
      data-item={index}
      stroke="#28221d"
      strokeWidth=".035"
      fill={swatches[o.color]}
    >
      <title>{name}</title>
      <rect x={-w / 2} y={-d / 2 + 0.065} width={w} height={d} rx={0.1} fill="#17141455" stroke="none" />
      <rect
        x={-w / 2}
        y={-d / 2}
        width={w}
        height={d}
        rx={Math.min(w, d) * 0.13}
        opacity={layer === 2 ? 0.55 : 1}
      />
      {bed && (
        <>
          <rect x={-0.43 * w} y={-d / 2 + 0.09} width={w * 0.86} height=".43" rx=".13" fill="#efe9de" />
          <path d={'M' + -w / 2 + ' -.42h' + w} stroke="#ebe9da" strokeWidth=".09" />
        </>
      )}
      {seat && (
        <>
          <rect x={-0.44 * w} width={w * 0.88} y={-0.4 * d} height=".25" rx=".09" />
          <path d={'M0 -.1v.45M' + (-w / 2 + 0.15) + ' -.1v.5M' + (w / 2 - 0.15) + ' -.1v.5'} />
        </>
      )}
      {o.kind === 'tv' && (
        <rect x="-.81" y="-.09" width="1.62" height=".12" fill={o.off ? '#111' : '#74fde6'} />
      )}
      {layer === 3 && (
        <>
          <circle r=".21" fill="#f3a448" />
          <circle cy=".02" r=".078" fill="#402715" stroke="none" />
          {[-0.088, 0, 0.088].map((x) => (
            <circle key={x} cx={x} cy={-0.082} r=".032" stroke="none" fill="#402715" />
          ))}
        </>
      )}
      {['pool', 'sink', 'bath'].includes(o.kind) && (
        <rect x={-0.4 * w} y={-0.41 * d} rx=".14" width={w * 0.8} height={d * 0.82} fill="#87cfd2" />
      )}
      {catalog[o.kind].group === 'Luces' && <circle r=".17" fill={o.off ? '#41413f' : '#fff9b6'} />}
      {active && (
        <rect
          x={-w / 2 - 0.065}
          y={-d / 2 - 0.065}
          width={w + 0.13}
          height={d + 0.13}
          rx=".09"
          fill="none"
          stroke="#fdc34e"
          strokeWidth=".095"
        />
      )}
    </g>
  );
}
type Event = PointerEvent<SVGSVGElement>;
export function Drawing({
  plan,
  high,
  selected,
  draw,
  end,
  cancel,
}: {
  plan: Design;
  high: boolean;
  selected: number;
  draw: (e: Event, start: boolean) => void;
  end: () => void;
  cancel: () => void;
}) {
  const level = high ? plan.upper! : plan;
  return (
    <svg
      viewBox={high ? '-.5 3.4 19 9.3' : '-.5 -.6 19 13.45'}
      onPointerDown={(e) => draw(e, true)}
      onPointerMove={(e) => draw(e, false)}
      onPointerUp={end}
      onPointerCancel={cancel}
      aria-label={high ? 'Plano de la planta alta y terraza' : 'Plano de la planta baja y patio'}
    >
      <defs>
        <pattern id="slats" width="1" height=".25" patternUnits="userSpaceOnUse">
          <path d="M0 .24H1M.28 0v.24" stroke="#17100a33" strokeWidth=".017" />
        </pattern>
      </defs>
      <rect width="18.2" height={high ? 8.2 : 12.2} x="-.1" y={high ? 3.9 : -0.1} fill="#202c2b" />
      {level.tiles.map((t, i) => (
        <g key={i} transform={'translate(' + (i % 18) + ' ' + (Math.floor(i / 18) + (high ? 4 : 0)) + ')'}>
          <rect width=".989" height=".989" fill={swatches[t]} />
          {t === 12 && <rect width="1" height="1" fill="url(#slats)" />}
        </g>
      ))}
      <g textAnchor="middle" fontSize=".31" fontWeight="600" letterSpacing=".05" fill="#10232a99">
        {!high && (
          <text x="15" y="2.1">
            PATIO · 72 M²
          </text>
        )}
        <text x="14" y="8.2">
          {high ? 'TERRAZA' : 'GARAJE DOBLE'}
        </text>
        {!high && (
          <text x="5.5" y="12.57" fill="#ffda91">
            ▲ ENTRADA
          </text>
        )}
      </g>
      {plan.upper && (
        <g>
          <rect
            x={stair.west}
            y={stair.back}
            width={stair.east - stair.west}
            height={stair.front - stair.back}
            fill="#644833"
          />
          {Array.from({ length: stair.steps }, (_, i) => (
            <path
              key={i}
              d={`M${stair.west + (i * (stair.east - stair.west)) / stair.steps} 4.1v1.4`}
              stroke="#fff9"
              strokeWidth=".03"
            />
          ))}
          <rect x="12.9" y="4.48" width="2.44" height=".64" fill="#183538" rx=".15" />
          <text x="14.12" y="4.92" textAnchor="middle" fill="#fff5c3" fontSize=".35" fontWeight="600">
            {high ? 'Bajar →' : '← Subir'}
          </text>
        </g>
      )}
      {!high && (
        <path
          d="M10.8 6v5h2.5V6M14.7 6v5h2.5V6"
          fill="none"
          stroke="#fff9"
          strokeWidth=".06"
          strokeDasharray=".16 .13"
        />
      )}
      {Object.entries(level.walls).map(([key, w]) => {
        const [x, z, v] = key.split('/').map(Number),
          opening = w.kind === 'door' || w.kind === 'arch';
        return (
          <g key={key} transform={'translate(' + x + ' ' + z + ') rotate(' + (v ? 90 : 0) + ')'}>
            <rect x="-.04" y="-.108" height=".216" width="1.08" fill="#152021" opacity={opening ? 0.2 : 1} />
            <rect y="-.064" height=".128" width="1" fill={swatches[w.color]} opacity={opening ? 0.4 : 1} />
            {['glass', 'window'].includes(w.kind) && (
              <rect x=".1" y="-.07" height=".14" width=".8" fill="#6ecede" />
            )}
            {w.kind === 'door' && (
              <path d="M0 0v.91A.91 .91 0 0 0 .91 0" fill="none" stroke="#203534" strokeWidth=".035" />
            )}
          </g>
        );
      })}
      {[1, 2, 0, 3].map((l) =>
        plan.objects.map((o, i) =>
          !!o.floor === high && catalog[o.kind].layer === l ? (
            <SymbolItem key={i} index={i} o={o} active={selected === i} />
          ) : null,
        ),
      )}
    </svg>
  );
}
