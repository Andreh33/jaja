'use client'

import { useEffect, useRef } from 'react'
import { ArrowUp, CornerUpLeft, CornerUpRight, MapPin, Maximize2 } from 'lucide-react'
import type { Frame, Place } from './controls'
import { glazes } from './figures/catalog'
import { coordinate, villageIsland } from './vega/atlas'
import { districtChart } from './vega/district-chart'
import { drawRoute, measure, type Directions } from './vega/map-route'
import { field, sector, valleyReady, marketPlot, type Block, type Valley } from './vega/data'
import css from './MiniMap.module.css'

type Props = { frame: Frame; places: Place[]; open: () => void; route?: Directions; destination?: string }
type Context = CanvasRenderingContext2D
const tau = Math.PI * 2
const gold = '#ffc75c'
const paper = '#fff6de'
const ink = '#0b1c28'

function circle(c: Context, x: number, z: number, r: number, fill: string, stroke = '', weight = 1) {
  c.beginPath()
  c.arc(x, z, r, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.lineWidth = weight
    c.strokeStyle = stroke
    c.stroke()
  }
}

// The map uses metres in the same east/south axes as the renderer. Each tile
// owns a small set of batched paths, built only as the local player approaches.
function vectors([shells, lanes]: Block) {
  const buildings = new Path2D()
  for (const shell of shells) {
    const coords = shell[6]
    let i = 0
    for (const end of shell[5]) {
      buildings.moveTo(coords[2 * i] * 0.01, coords[2 * i + 1] * 0.01)
      for (i++; i < end; i++) buildings.lineTo(coords[2 * i] * 0.01, coords[2 * i + 1] * 0.01)
      buildings.closePath()
    }
  }
  const streets = [new Path2D(), new Path2D(), new Path2D(), new Path2D()]
  for (const [x, z, u, v, , k] of lanes) {
    const path = streets[k] ?? streets[0]
    path.moveTo(x * 0.01, z * 0.01)
    path.lineTo(u * 0.01, v * 0.01)
  }
  return { buildings, streets }
}
function atlas() {
  const district = districtChart()
  const tiles = new WeakMap<Block, ReturnType<typeof vectors>>()
  function towns(c: Context, data: Valley, x: number, z: number, span: number) {
    for (let u = field(x - span) - 1; u <= field(x + span) + 1; u++) {
      for (let v = field(z - span) - 1; v <= field(z + span) + 1; v++) {
        const block = data.tiles[sector(u, v)]
        if (!block) continue
        let batch = tiles.get(block)
        if (!batch) {
          batch = vectors(block)
          tiles.set(block, batch)
        }
        c.fillStyle = '#465d6e'
        c.fill(batch.buildings, 'evenodd')
        c.strokeStyle = '#2a4354'
        c.lineWidth = 0.48
        c.stroke(batch.buildings)
        for (const i of [3, 2, 0, 1]) {
          c.lineWidth = [4.4, 6.6, 2.25, 2.2][i]
          c.strokeStyle = ['#86a2b3', '#c1ccce', '#668495', '#56766f'][i]
          c.stroke(batch.streets[i])
        }
      }
    }
    for (const p of data.plazas) {
      const [a, b] = p.at
      if (Math.abs(x - a) < span + 23 && Math.abs(z - b) < span + 23)
        circle(c, a, b, 16, '#57716d', '#81a39f', 1.3)
    }
    if(Math.abs(x-6172)<span+15&&Math.abs(z-3040)<span+8)villageIsland(c)
    const [a, b] = marketPlot.at
    if (Math.abs(x - a) < span + 70 && Math.abs(z - b) < span + 50) {
      c.fillStyle = '#344d59'
      c.fillRect(a - 56, b - 39, 112, 78)
      c.fillStyle = '#548179'
      c.fillRect(a + 14, b - 39, 43, 78)
      c.fillStyle = '#728f9d'
      for (const i of [-40, -24, -7]) for (const j of [-36, 3]) c.fillRect(a + i - 5, b + j, 10, 33)
    }
  }
  return { district, towns }
}

function draw(c: Context, layer: ReturnType<typeof atlas>, frame: Frame, places: Place[], route?: Directions) {
  const { pose, war } = frame
  const { x, z, yaw } = pose
  const span = war ? 37.5 : frame.driving ? 132 : frame.pose.action & 128 ? 145 : 83
  const scale = 76 / span
  const radius = span * 1.94
  const data = x + radius > 340 ? valleyReady() : undefined
  c.setTransform(c.canvas.width / 240, 0, 0, c.canvas.height / 160, c.canvas.width / 2, c.canvas.height / 2)
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = '#143649'
  c.fillRect(-120, -80, 240, 160)
  c.save()
  c.rotate(yaw)
  c.scale(scale, scale)
  c.translate(-x, -z)
  if (x - radius < 350) layer.district(c, frame.bridge)
  if (x + radius > 350) {
    c.fillStyle = '#293f4b'
    c.fillRect(350, -15800, 12800, 22000)
    if (data) layer.towns(c, data, x, z, radius)
  }
  // The reticle and the compass are independent of the rotation of the terrain.
  c.restore()
  const shade = c.createRadialGradient(0, 0, 25, 0, 0, 150)
  shade.addColorStop(0, war ? '#091b2b6b' : '#0a1a2309')
  shade.addColorStop(0.8, war ? '#081626a8' : '#0a192d5a')
  shade.addColorStop(1, '#081725ea')
  c.fillStyle = shade
  c.fillRect(-120, -80, 240, 160)
  const fov = c.createRadialGradient(0, 0, 4, 0, 0, 67)
  fov.addColorStop(0, war ? '#b4e8f388' : '#ffce658a')
  fov.addColorStop(1, '#d7f0ff00')
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, 68, -2.25, -0.89)
  c.closePath()
  c.fillStyle = fov
  c.fill()
  const s = Math.sin(yaw),
    q = Math.cos(yaw)
  function pin(px: number, pz: number, shop: boolean) {
    const dx = (px - x) * scale,
      dz = (pz - z) * scale
    const a = q * dx - s * dz,
      b = s * dx + q * dz
    if (Math.abs(a)>114 || Math.abs(b)>74) return
    if (!shop) {
      circle(c, a, b, 2.5, '#b7d1dc', ink, 1.3)
      return
    }
    c.beginPath()
    c.moveTo(a - 5, b)
    c.lineTo(a, b + 5)
    c.lineTo(a + 5, b)
    c.lineTo(a, b - 5)
    c.closePath()
    c.lineWidth = 1.8
    c.strokeStyle = ink
    c.stroke()
    c.fillStyle = gold
    c.fill()
  }
  if (!war) {
    if (x - radius < 230)
      for (const p of places) {
        const a = coordinate(p)
        pin(a.x, a.z, !!p.project)
      }
    if (data) {
      for (const [, , u, v, , , branch] of data.places) pin(branch?.x ?? u, branch?.z ?? v, !!branch)
      pin(marketPlot.at[0] + 14, marketPlot.at[1], true)
    }
  }
  if (war) {
    for (const r of [33.16, 60.8]) circle(c, 0, 0, r, '', '#e3ffff59', 1)
    c.setLineDash([2.4, 4.2])
    c.strokeStyle = '#d3ffff54'
    c.beginPath()
    c.moveTo(-66, 0)
    c.lineTo(66, 0)
    c.moveTo(0, -66)
    c.lineTo(0, 66)
    c.stroke()
    c.setLineDash([])
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if(route){
    c.save()
    c.rotate(yaw)
    c.scale(scale,scale)
    c.translate(-x,-z)
    drawRoute(c,route,scale)
    c.restore()
    // The edge marker follows the first street leaving the visible area,
    // including the initial detour when the goal lies behind a wall.
    for (const point of route.line) {
      const dx=(point.x-x)*scale,dz=(point.z-z)*scale
      const a=q*dx-s*dz,b=s*dx+q*dz
      const k=Math.max(Math.abs(a)/108,Math.abs(b)/69)
      if (k<=1) continue
      c.save()
      c.translate(a/k,b/k);c.rotate(Math.atan2(b,a))
      c.beginPath();c.moveTo(7,0);c.lineTo(-5,-6);c.lineTo(-5,6);c.closePath()
      c.lineWidth=3;c.strokeStyle=ink;c.stroke();c.fillStyle='#dbc3ff';c.fill()
      c.restore()
      break
    }
  }
  const gate = frame.road?.gate
  if (gate) {
    const dx = (gate.x - x) * scale, dz = (gate.z - z) * scale
    const k = Math.min(1, 60 / Math.max(1, Math.hypot(dx, dz)))
    c.save()
    c.translate(k * (q * dx - s * dz), k * (s * dx + q * dz))
    c.rotate(Math.PI / 4)
    c.fillStyle = gate.final ? '#ffca53' : '#89ffed'
    c.strokeStyle = '#0a2432'
    c.lineWidth = 2
    c.fillRect(-6, -6, 12, 12)
    c.strokeRect(-6, -6, 12, 12)
    c.restore()
  }
  for (const car of frame.myCars??[]) {
    const dx=(car.x-x)*scale,dz=(car.z-z)*scale
    const d=Math.hypot(dx,dz)
    if(d<5||d>68)continue
    c.save()
    c.translate(q*dx-s*dz,s*dx+q*dz)
    c.fillStyle='#89ffed'
    c.strokeStyle='#082a36'
    c.lineWidth=1.5
    c.beginPath()
    c.roundRect(-5,-3.5,10,7,2)
    c.fill()
    c.stroke()
    c.fillStyle='#082a36'
    c.fillRect(-3,-2,6,2)
    c.restore()
  }
  for (const p of frame.people) {
    if (!p.online) continue
    const dx = (p.pose.x - x) * scale,
      dz = (p.pose.z - z) * scale
    const d = Math.hypot(dx, dz),
      k = d > 64 ? 64 / d : 1
    const a = k * (q * dx - s * dz),
      b = k * (s * dx + q * dz)
    const colour = glazes[p.avatar.color]?.color ?? '#6be4ed'
    if (war) {
      c.fillStyle = colour
      c.strokeStyle = paper
      c.lineWidth = 1.4
      c.fillRect(a - 3.4, b - 3.4, 6.8, 6.8)
      c.strokeRect(a - 3.4, b - 3.4, 6.8, 6.8)
    } else {
      circle(c, a, b, 7.5, ink, colour, 2.25)
      c.fillStyle = paper
      c.font = 'bold 10px system-ui'
      c.fillText(String(p.seat + 1), a, b + 0.5)
    }
  }
  if (war)
    for (const p of war.radar) {
      circle(
        c,
        p.x * 60.8,
        p.z * 60.8,
        p.flash ? 6.85 : p.heavy ? 5.67 : 4.22,
        p.flash ? '#fff' : p.heavy ? '#ffbf6e' : '#ff6251',
        '#471620',
        1.16,
      )
    }
  c.beginPath()
  c.moveTo(0, -10)
  c.lineTo(7, 7.6)
  c.lineTo(0, 4.7)
  c.lineTo(-7, 7.6)
  c.closePath()
  c.lineWidth = 3.1
  c.strokeStyle = ink
  c.stroke()
  c.fillStyle = war ? '#c5fff5' : gold
  c.fill()
  circle(c,-100,-60,14,ink,'#acc4d27a')
  circle(c,-100+12*s,-60-12*q,3,gold)
  c.font = '800 12px system-ui'
  c.fillStyle = paper
  c.fillText('N',-100,-59.5)
}

export default function MiniMap({ frame, places, open, route, destination }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const layer = useRef<ReturnType<typeof atlas> | null>(null)
  const last = useRef<{frame:Frame;places:Place[];valley:Valley|undefined;at:number;node:HTMLCanvasElement}|null>(null)
  useEffect(() => {
    const node = canvas.current
    if (!node) return
    // Voice lines, tickets and shop prompts update independently from the
    // chart. A stationary player does not need the paths painted ten times
    // per second. Never throttle people, radar, car gates or active routes.
    const now=performance.now(),valley=valleyReady(),saved=last.current
    const dynamic=route||frame.war||frame.people.length||frame.road?.gate||frame.driving
    if(!dynamic && saved?.node===node && saved.places===places && saved.valley===valley && now-saved.at<1000){
      const prev=saved.frame,a=prev.pose,b=frame.pose
      if(a.x===b.x && a.z===b.z && a.yaw===b.yaw && (a.action&128)===(b.action&128) &&
          prev.bridge===frame.bridge && prev.myCars?.length===frame.myCars?.length &&
          !frame.myCars?.some((p,i)=>prev.myCars?.[i].x!==p.x || prev.myCars?.[i].z!==p.z))return
    }
    last.current=dynamic ? null : {frame,places,valley,at:now,node}
    const c = node.getContext('2d', { alpha: false })
    if (!c) return
    layer.current ??= atlas()
    draw(c, layer.current, frame, places, route)
  }, [frame, places, route])
  if (frame.war?.dead) return null
  const pass = frame.ticket?.stage
  const Turn=route?.turn==='left'?CornerUpLeft:route?.turn==='right'?CornerUpRight:route?.turn==='finish'?MapPin:ArrowUp
  const instruction=route?.turn==='left'?'Gira a la izquierda':route?.turn==='right'?'Gira a la derecha':route?.direct?'Rumbo directo':'Destino'
  return (
    <button
      type="button"
      className={css.dial}
      onClick={open}
      aria-label={
        route ? destination+'. '+instruction+' a '+measure(route.metres)+'. Abrir mapa completo' :
          frame.war ? 'Radar de enemigos y mapa. Abrir mapa completo' : 'Minimapa. Abrir mapa completo'
      }
      title="Abrir mapa"
      data-ticket={pass === 'pocket' || pass === 'return' || undefined}
      data-crane={!!frame.crane || undefined}
      data-motor={!!frame.driving || !!frame.road?.pursuit || undefined}
      data-war={!!frame.war || undefined}
    >
      <canvas ref={canvas} width={480} height={320} aria-hidden="true" />
      {!route&&!frame.war&&!frame.place.railTime&&<div className={css.street} aria-hidden="true">{frame.place.name}</div>}
      {route&&<div className={css.guidance} title={destination} aria-hidden="true">
        <Turn/><strong>{measure(route.metres)}</strong>
        <small>{route.direct?'Rumbo':route.metres===route.distance?destination:measure(route.distance)}</small>
      </div>}
      <span aria-hidden="true">
        <Maximize2 />
      </span>
    </button>
  )
}
