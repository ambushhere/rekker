import type { Vehicle, TripPattern } from './entur'

export type Filter = {
  minDelaySec?: number
  maxDelaySec?: number
  modes?: string[]
  occupancy?: string[]
  codespaces?: string[]
  linePublicCode?: string
}

export const LATE_SEC = 240

export const OPERATORS: Record<string, string> = {
  SKY: 'Skyss (Vestland, Bergen)', AKT: 'AKT (Agder, Kristiansand)', TRO: 'Troms fylkestrafikk (Tromsø)',
  ATB: 'AtB (Trøndelag, Trondheim)', BRA: 'Brakar (Buskerud, Drammen)', NOR: 'Reis Nordland (Bodø)',
  KOL: 'Kolumbus (Rogaland, Stavanger)', VOT: 'Farte (Vestfold og Telemark)', MOR: 'FRAM (Møre og Romsdal, Ålesund)',
  OST: 'Østfold kollektivtrafikk', INN: 'Innlandstrafikk', VYG: 'Vy tog', FIN: 'Snelandia (Finnmark)',
  VYX: 'Vy Express', VYB: 'Vy buss', NWY: 'Nor-Way Bussekspress', SJN: 'SJ Nord', FLT: 'Flytoget',
  FLI: 'Flybussen', GOA: 'Go-Ahead Nordic', BFO: 'Boreal (Finnmark)', TEL: 'Telemark', NBU: 'Norgesbuss',
  RUT: 'Ruter (Oslo, Akershus)',
}

export const OCCUPANCY_LABEL: Record<string, string> = {
  empty: 'empty', manySeatsAvailable: 'many seats', seatsAvailable: 'seats available',
  fewSeatsAvailable: 'few seats', standingAvailable: 'standing only', crushedStandingRoomOnly: 'packed',
  full: 'full', notAcceptingPassengers: 'not boarding', noData: 'no data',
}

export const MODE_LABEL: Record<string, string> = {
  BUS: 'bus', COACH: 'coach', FERRY: 'ferry', RAIL: 'train', TRAM: 'tram', METRO: 'metro',
}

export function matches(v: Vehicle, f: Filter): boolean {
  if (f.minDelaySec != null && v.delay < f.minDelaySec) return false
  if (f.maxDelaySec != null && v.delay > f.maxDelaySec) return false
  if (f.modes?.length && !f.modes.includes(v.mode)) return false
  if (f.occupancy?.length && !f.occupancy.includes(v.occupancyStatus)) return false
  if (f.codespaces?.length && !f.codespaces.includes(v.codespace.codespaceId)) return false
  if (f.linePublicCode && (v.line?.publicCode ?? '').toLowerCase() !== f.linePublicCode.toLowerCase()) return false
  return true
}

export function isEmptyFilter(f: Filter) {
  return !Object.values(f).some((x) => x != null && !(Array.isArray(x) && x.length === 0) && x !== '')
}

export function stats(list: Vehicle[]) {
  let late = 0, empty = 0
  for (const v of list) {
    if (v.delay > LATE_SEC) late++
    if (v.occupancyStatus === 'empty') empty++
  }
  return { total: list.length, late, empty }
}

export function fmtDelay(sec: number) {
  const m = Math.round(sec / 60)
  if (Math.abs(sec) < 60) return 'on time'
  return m > 0 ? `+${m} min late` : `${-m} min early`
}

// Summary sent back to Claude after a filter runs, so its reply is grounded in numbers.
export function filterSummary(list: Vehicle[], visible: Vehicle[]) {
  const worst = visible.filter((v) => v.delay < 7200).sort((a, b) => b.delay - a.delay).slice(0, 5).map((v) => ({
    line: v.line?.publicCode ?? '?', destination: v.destinationName, delayMin: Math.round(v.delay / 60),
    operator: v.codespace.codespaceId, mode: v.mode, occupancy: v.occupancyStatus,
  }))
  const byOp: Record<string, number> = {}
  for (const v of visible) byOp[v.codespace.codespaceId] = (byOp[v.codespace.codespaceId] ?? 0) + 1
  return { totalNationwide: list.length, matching: visible.length, ...stats(visible), byOperator: byOp, worst5: worst }
}

// ---------- "I'm late" mode ----------

export const RUN_FACTOR = 0.55
export type Verdict = 'ok' | 'run' | 'missed'

export type CatchOption = {
  pattern: TripPattern
  walkSec: number
  departure: Date
  stopName: string
  lineLabel: string
  mode: string
  realtime: boolean
  delaySec: number
}

export function toOption(p: TripPattern): CatchOption | null {
  const i = p.legs.findIndex((l) => l.mode !== 'foot')
  if (i < 0) return null
  const t = p.legs[i]
  const walkSec = p.legs.slice(0, i).reduce((s, l) => s + l.duration, 0)
  return {
    pattern: p, walkSec, departure: new Date(t.expectedStartTime), stopName: t.fromPlace.name,
    lineLabel: t.line?.publicCode ?? t.line?.name ?? t.mode, mode: t.mode, realtime: t.realtime,
    delaySec: (new Date(t.expectedStartTime).getTime() - new Date(t.aimedStartTime).getTime()) / 1000,
  }
}

export function verdictOf(o: CatchOption, now = Date.now()): { verdict: Verdict; slackSec: number; runSlackSec: number } {
  const dep = o.departure.getTime()
  const slackSec = (dep - (now + o.walkSec * 1000)) / 1000
  const runSlackSec = (dep - (now + o.walkSec * RUN_FACTOR * 1000)) / 1000
  const verdict: Verdict = slackSec > 120 ? 'ok' : runSlackSec > 0 ? 'run' : 'missed'
  return { verdict, slackSec, runSlackSec }
}

// Primary option: the earliest one you make walking. If none, the earliest you make running (with ≥30 s to spare).
export function pickOption(opts: CatchOption[], now = Date.now()) {
  const sorted = [...opts].sort((a, b) => a.departure.getTime() - b.departure.getTime())
  return sorted.find((o) => verdictOf(o, now).verdict === 'ok')
    ?? sorted.find((o) => verdictOf(o, now).runSlackSec >= 30)
    ?? sorted[sorted.length - 1] ?? null
}

// A faster option that only works if you run, shown as a hint under the primary one.
export function runAlternative(opts: CatchOption[], primary: CatchOption | null, now = Date.now()) {
  if (!primary) return null
  return [...opts].sort((a, b) => a.departure.getTime() - b.departure.getTime())
    .find((o) => o.departure < primary.departure && verdictOf(o, now).verdict === 'run' && verdictOf(o, now).runSlackSec >= 30) ?? null
}
