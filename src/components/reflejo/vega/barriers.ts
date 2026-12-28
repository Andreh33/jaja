import type { Part } from '../city'
import type { Ground } from '../ground'
import { HOUSE_LIMIT } from '../network/wire'
import { firstMotor } from '../vehicles/force-impact'
import type { Lane, Valley } from './data'
import { originalLane } from './peatonales'
import { furnitureSurvey } from './replanteo'
import type { Masking } from './masking'

// Use the high end of the existing damage bitmap. Never renumber building
// fragments, furniture or District parts when a streamed sector is reloaded.
export const firstBarrier = HOUSE_LIMIT - 1048576
const specialBarrier = firstMotor - 8192
export const barrierBase = {
  colon: specialBarrier,
  montijo: specialBarrier + 1024,
  carrasco: specialBarrier + 2048,
  gasolinera: specialBarrier + 3072,
  pozoquebrao: specialBarrier + 4096,
  cabrillas: specialBarrier + 5120,
  almendro: specialBarrier + 6144,
  patos: specialBarrier + 7168,
  isaac: specialBarrier + 7680,
}
const bases = new WeakMap<Valley, WeakMap<Lane, number>>()
export function barrierKey(data: Valley, row: Lane, slot: number) {
  let streets = bases.get(data)
  if (!streets) {
    streets = new WeakMap()
    let next = firstBarrier
    const survey = furnitureSurvey(data), added: Lane[] = []
    for (const id of Object.keys(data.tiles).map(Number).sort((a, b) => a - b)) {
      const lanes = data.tiles[id][1], surveyed = survey.tiles[id]?.[1].length ?? 0
      for (let i = 0; i < lanes.length; i++) {
        const lane = lanes[i]
        if (originalLane(lane)[5] > 1) continue
        if (i >= surveyed) { added.push(lane); continue }
        streets.set(lane, next)
        next += 64
      }
    }
    // Allocate infill after every existing lane, including later tiles.
    for (const lane of added) {
      streets.set(lane, next)
      next += 64
    }
    if (next > specialBarrier) throw Error('Demasiadas calles para los cierres de esta edición')
    bases.set(data, streets)
  }
  const first = streets.get(row)
  if (first === undefined || slot < 0 || slot >= 64) throw Error('Cierre fuera del plano de esta edición')
  return first + slot
}

// A fence is drawn inside a larger street buffer. Keep the range and its
// independent collider in sync even if one of them streams back in first.
export function barriers(ground: Ground, masks?: Masking) {
  const damaged = new Set<number>()
  const live = new Map<number, { part: Part; remove?: () => void }>()
  function set(id: number, broken: boolean) {
    if (damaged.has(id) === broken) return
    if (broken) damaged.add(id)
    else damaged.delete(id)
    masks?.set(id, broken)
    const item = live.get(id)
    if (!item) return
    item.remove?.()
    item.remove = broken ? undefined : ground.fixtures([item.part])
  }
  return {
    fixtures(parts: Part[]) {
      const active: number[] = [], fixed: Part[] = []
      for (const part of parts) {
        const id = part.breakaway
        if (!id) { fixed.push(part); continue }
        active.push(id)
        live.set(id, { part, remove: damaged.has(id) ? undefined : ground.fixtures([part]) })
      }
      const remove = ground.fixtures(fixed)
      return () => {
        remove()
        for (const id of active) {
          live.get(id)?.remove?.()
          live.delete(id)
        }
      }
    },
    crash(part: Part) {
      const id = part.breakaway
      if (!id || damaged.has(id) || live.get(id)?.part !== part) return []
      set(id, true)
      return [id]
    },
    sync(ids: ReadonlySet<number>) {
      for (const id of damaged) if (!ids.has(id)) set(id, false)
      for (const id of ids) if (id >= firstBarrier && id < firstMotor) set(id, true)
    },
  }
}
