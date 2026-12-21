'use client'

import { useEffect, useRef } from 'react'
import { Maximize2 } from 'lucide-react'
import type { Frame, Place } from './controls'
import { glazes } from './figures/catalog'
import { coordinate, roads, lake } from './Atlas'
import { field, sector, valleyReady, marketPlot, type Block, type Valley } from './vega/data'
import css from './MiniMap.module.css'

type Props = { frame: Frame; places: Place[]; open: () => void }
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
  const street = new Path2D(
    roads.join(' ') + ' M-136 87C-175 85 -143 147 -187 146S-204 116 -182 103S-162 53 -198 47 M222 87H350',
  )
  const water = new Path2D(lake)
  const green = new Path2D(
    'M-221 -175H-138V163H-221Z M139 -152H211V27H139Z M-65 -70H-26V-34H-65Z M-115 64 H-68 V84H-115Z M69 65H116 V85H69Z M25 -58H64 V-34H25Z M137 41H216V154H137Z',
  )
  const civic = new Path2D('M-38 -151H38V-103H-38Z M-116 -144H-70V-95H-116Z M70 -146H121V-95H70Z')
  const tiles = new WeakMap<Block, ReturnType<typeof vectors>>()
  function district(c: Context, bridge: number) {
    c.fillStyle = '#294050'
    c.fillRect(-222, -176, 444, 340)
    c.fillStyle = '#2e504d'
    c.fill(green)
    c.strokeStyle = '#7695a6'
    c.lineWidth = 5
    c.stroke(street)
    c.fillStyle = '#5e6466'
    c.fill(civic)
    c.fillStyle = '#133347'
    c.fill(water)
    c.strokeStyle = '#69a4b690'
    c.lineWidth = 1.2
    c.stroke(water)
    c.fillStyle = bridge ? '#fb7150' : '#b4d2da'
    c.fillRect(-1.86, 39, 3.72, 16.2)
    c.fillStyle = '#7d9aae'
    c.fillRect(222, 81, 128, 12)
    circle(c, 0, 94, 5, '#c7dce5')
    circle(c, 0, -88, 5, '#17384c', '#91c6db', 1.8)
  }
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

function draw(c: Context, layer: ReturnType<typeof atlas>, frame: Frame, places: Place[]) {
  const { pose, war } = frame
  const { x, z, yaw } = pose
  const span = war ? 37.5 : frame.driving ? 132 : frame.pose.action & 128 ? 145 : 83
  const scale = 76 / span
  const data = x + span > 340 ? valleyReady() : undefined
  c.setTransform(c.canvas.width / 160, 0, 0, c.canvas.height / 160, c.canvas.width / 2, c.canvas.height / 2)
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = '#143649'
  c.fillRect(-80, -80, 160, 160)
  c.save()
  c.rotate(yaw)
  c.scale(scale, scale)
  c.translate(-x, -z)
  if (x - span < 350) layer.district(c, frame.bridge)
  if (x + span > 350) {
    c.fillStyle = '#293f4b'
    c.fillRect(350, -15800, 12800, 22000)
    if (data) layer.towns(c, data, x, z, span)
  }
  // The reticle and the compass are independent of the rotation of the terrain.
  c.restore()
  const shade = c.createRadialGradient(0, 0, 25, 0, 0, 80)
  shade.addColorStop(0, war ? '#091b2b6b' : '#0a1a2309')
  shade.addColorStop(0.8, war ? '#081626a8' : '#0a192d5a')
  shade.addColorStop(1, '#081725ea')
  c.fillStyle = shade
  c.fillRect(-80, -80, 160, 160)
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
    if (dx * dx + dz * dz > 65 * 65) return
    const a = q * dx - s * dz,
      b = s * dx + q * dz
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
    if (x - span < 230)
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
  for (let i = 0; i < 32; i++) {
    const a = yaw + (tau * i) / 32
    const r = i % 8 ? 73 : 69
    c.beginPath()
    c.moveTo(r * Math.sin(a), -r * Math.cos(a))
    c.lineTo(77 * Math.sin(a), -77 * Math.cos(a))
    c.strokeStyle = i % 8 ? '#dce7ea69' : '#ebf3ee'
    c.lineWidth = i % 8 ? 1.06 : 1.75
    c.stroke()
  }
  const nx = 69 * s,
    nz = -69 * q
  circle(c, nx, nz, 8.35, ink)
  c.font = '800 11px system-ui'
  c.fillStyle = gold
  c.fillText('N', nx, nz + 0.35)
}

export default function MiniMap({ frame, places, open }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const layer = useRef<ReturnType<typeof atlas> | null>(null)
  useEffect(() => {
    const node = canvas.current
    const c = node?.getContext('2d', { alpha: false })
    if (!node || !c) return
    layer.current ??= atlas()
    draw(c, layer.current, frame, places)
  }, [frame, places])
  if (frame.war?.dead) return null
  const pass = frame.ticket?.stage
  return (
    <button
      type="button"
      className={css.dial}
      onClick={open}
      aria-label={
        frame.war ? 'Radar de enemigos y mapa. Abrir mapa completo' : 'Minimapa. Abrir mapa completo'
      }
      title="Abrir mapa"
      data-ticket={pass === 'pocket' || pass === 'return' || undefined}
      data-crane={!!frame.crane || undefined}
      data-war={!!frame.war || undefined}
    >
      <canvas ref={canvas} width={320} height={320} aria-hidden="true" />
      <span aria-hidden="true">
        <Maximize2 />
      </span>
    </button>
  )
}
