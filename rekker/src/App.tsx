import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { fetchVehicles, geocode, planTrip, decodePolyline, type Vehicle, type Place } from './entur'
import { Animator, createMap, hashId } from './map'
import {
  type Filter, type CatchOption, matches, stats, filterSummary, isEmptyFilter, fmtDelay,
  OPERATORS, OCCUPANCY_LABEL, MODE_LABEL, toOption, verdictOf, pickOption, runAlternative, RUN_FACTOR,
} from './model'
import { ask, type Msg, type ToolUse } from './claude'
import { IconClose, IconLocate, IconSend } from './icons'

// Phones, portrait tablets and landscape phones get the thumb-first dock layout.
const DOCK_QUERY = '(max-width: 899px), (max-height: 500px)'
function useDockLayout() {
  const [dock, setDock] = useState(() => window.matchMedia(DOCK_QUERY).matches)
  useEffect(() => {
    const mq = window.matchMedia(DOCK_QUERY)
    const on = () => setDock(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return dock
}

// Map padding that keeps a point or route clear of whatever panels are on screen right now.
function framePadding(m: maplibregl.Map) {
  const box = m.getContainer().getBoundingClientRect()
  const r = (sel: string) => document.querySelector(sel)?.getBoundingClientRect()
  const top = r('.top'), dock = r('.dock'), right = r('.right'), answer = r('.answer')
  const pad = { top: (top ? top.bottom - box.top : 0) + 24, bottom: 48, left: 40, right: 40 }
  if (dock && dock.height > 0) {
    const landscape = dock.width < box.width * 0.7
    if (landscape) pad.left = dock.right - box.left + 24
    else pad.bottom = box.bottom - dock.top + 24 + 28 // + the map attribution line that sits on the dock
  } else {
    if (right && right.height > 0) pad.right = box.right - right.left + 24
    if (answer) pad.bottom = Math.max(pad.bottom, box.bottom - answer.top + 24)
  }
  // never squeeze the visible map below a usable strip
  const minH = 120, minW = 160
  if (pad.top + pad.bottom > box.height - minH) pad.bottom = Math.max(16, box.height - minH - pad.top)
  if (pad.left + pad.right > box.width - minW) pad.right = Math.max(16, box.width - minW - pad.left)
  return pad
}

const POLL_MS = 5000
const YOUNGSTORGET = { lat: 59.9141, lon: 10.7465, name: 'Mesh Youngstorget' }
const CACHE_KEY = 'rekker:lastVehicles'

// Demo mode (open with ?demo): Tab in the input types the next prepared question, Esc resets the map.
const DEMO = new URLSearchParams(window.location.search).has('demo')
// Built for GitHub Pages: static files only, no /api server
const STATIC_SITE = import.meta.env.VITE_STATIC === '1'
const DEMO_QUERIES = [
  'Show only vehicles more than 4 minutes late',
  'Where are the empty buses in Bergen right now?',
  "I'm at Youngstorget, can I still catch something to Majorstuen?",
]

type Catch = {
  from: { lat: number; lon: number; name: string }
  to: Place
  options: CatchOption[]
  fetchedAt: number
  error?: string
}

function loadCache(): Vehicle[] {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]') } catch { return [] }
}

export default function App() {
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const animRef = useRef<Animator | null>(null)
  const [mapReady, setMapReady] = useState(false)

  const [vehicles, setVehicles] = useState<Vehicle[]>(loadCache)
  const [offline, setOffline] = useState(false)
  const [lastOk, setLastOk] = useState<number | null>(null)
  const [filter, setFilter] = useState<Filter>({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [styleGen, setStyleGen] = useState(0) // bumps when the basemap follows the system light/dark switch

  const [input, setInput] = useState('')
  const demoIdx = useRef(0)
  const typing = useRef<ReturnType<typeof setInterval> | null>(null)
  const demoText = useRef('')

  const inputRef = useRef<HTMLInputElement>(null)

  // Demo keys work wherever focus is (the input is disabled while Claude answers).
  const demoKeys = useRef<(e: KeyboardEvent) => void>(() => {})
  demoKeys.current = (e: KeyboardEvent) => {
    if (e.key === 'Tab') { e.preventDefault(); typeNextDemo(e.shiftKey ? -1 : 1); inputRef.current?.focus() }
    if (e.key === 'Escape') { e.preventDefault(); if (typing.current) clearInterval(typing.current); setInput(''); resetAll(); inputRef.current?.focus() }
  }
  useEffect(() => {
    if (!DEMO) return
    const h = (e: KeyboardEvent) => demoKeys.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const typeNextDemo = (step: 1 | -1) => {
    if (typing.current) clearInterval(typing.current)
    const n = DEMO_QUERIES.length
    const i = ((demoIdx.current + (step === 1 ? 0 : -2)) % n + n) % n
    demoIdx.current = i + 1
    const q = DEMO_QUERIES[i]
    demoText.current = q
    let k = 0
    setInput('')
    typing.current = setInterval(() => {
      k += 1
      setInput(q.slice(0, k))
      if (k >= q.length && typing.current) { clearInterval(typing.current); typing.current = null }
    }, 22)
  }
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<string | null>(null)
  const [answerFrom, setAnswerFrom] = useState<'Claude' | 'Location'>('Claude')
  const [me, setMe] = useState(YOUNGSTORGET)
  const [catchState, setCatch] = useState<Catch | null>(null)
  const [now, setNow] = useState(Date.now())
  const [catchSeq, setCatchSeq] = useState(0) // bumps on every new "I'm late" request, so the map re-frames
  const dockLayout = useDockLayout()

  // Expose the dock's height so map controls (attribution) can sit above it.
  const appRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const app = appRef.current
    const dock = app?.querySelector('.dock')
    if (!app || !dock) { app?.style.setProperty('--dock-h', '0px'); return }
    const ro = new ResizeObserver(() => app.style.setProperty('--dock-h', `${dock.getBoundingClientRect().height}px`))
    ro.observe(dock)
    return () => ro.disconnect()
  }, [dockLayout])

  // refs so the Claude tool loop always sees fresh state
  const vehiclesRef = useRef(vehicles); vehiclesRef.current = vehicles
  const filterRef = useRef(filter); filterRef.current = filter
  const meRef = useRef(me); meRef.current = me

  // ---------- map ----------
  useEffect(() => {
    if (!mapEl.current) return
    const map = createMap(mapEl.current, (m) => {
      animRef.current = new Animator(m)
      m.on('click', 'vehicles', (e) => {
        const id = e.features?.[0]?.properties?.id
        if (id) setSelectedId(String(id))
      })
      m.on('click', (e) => {
        if (!m.queryRenderedFeatures(e.point, { layers: ['vehicles'] }).length) setSelectedId(null)
      })
      m.on('mouseenter', 'vehicles', () => { m.getCanvas().style.cursor = 'pointer' })
      m.on('mouseleave', 'vehicles', () => { m.getCanvas().style.cursor = '' })
      setMapReady(true)
    }, () => {
      // basemap swapped with the system appearance: dots and the selection ring come back right away
      animRef.current?.redraw()
      setStyleGen((g) => g + 1)
    })
    mapRef.current = map
    return () => { animRef.current?.destroy(); map.remove() }
  }, [])

  // ---------- polling ----------
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      const ctrl = new AbortController()
      const to = setTimeout(() => ctrl.abort(), 8000)
      try {
        const list = await fetchVehicles(ctrl.signal)
        if (!alive) return
        if (list.length) {
          setVehicles(list); setOffline(false); setLastOk(Date.now())
          try { localStorage.setItem(CACHE_KEY, JSON.stringify(list)) } catch { /* quota */ }
        }
      } catch { if (alive) setOffline(true) }
      finally { clearTimeout(to) }
      if (alive) timer = setTimeout(tick, POLL_MS)
    }
    tick()
    return () => { alive = false; clearTimeout(timer) }
  }, [])

  const visible = useMemo(() => vehicles.filter((v) => matches(v, filter)), [vehicles, filter])
  const s = useMemo(() => stats(visible), [visible])

  useEffect(() => {
    if (mapReady) animRef.current?.update(visible, POLL_MS)
  }, [visible, mapReady])

  // selection highlight
  useEffect(() => {
    const m = mapRef.current
    if (!m || !mapReady || !selectedId) return
    const fid = hashId(selectedId)
    m.setFeatureState({ source: 'vehicles', id: fid }, { selected: true })
    return () => { if (m.getSource('vehicles')) m.setFeatureState({ source: 'vehicles', id: fid }, { selected: false }) }
  }, [selectedId, mapReady, visible, styleGen])

  const selected = selectedId ? vehicles.find((v) => v.vehicleId === selectedId) ?? null : null

  // ---------- "I'm late" mode ----------
  const runCatch = useCallback(async (to: Place, from: { lat: number; lon: number; name: string }) => {
    // Ask from a few minutes ago so departures you'd have to run for are included.
    const patterns = await planTrip(from, to, new Date(Date.now() - 4 * 60_000))
    const options = patterns.map(toOption).filter((o): o is CatchOption => !!o)
    const c: Catch = { from, to, options, fetchedAt: Date.now() }
    setCatch(c)
    return c
  }, [])

  useEffect(() => {
    if (!catchState) return
    const iv = setInterval(() => setNow(Date.now()), 1000)
    const rf = setInterval(() => {
      runCatch(catchState.to, catchState.from).catch(() => { /* keep last */ })
    }, 15_000)
    return () => { clearInterval(iv); clearInterval(rf) }
  }, [catchState?.to.id, catchState?.from.lat, catchState?.from.lon]) // eslint-disable-line react-hooks/exhaustive-deps

  const chosen = catchState ? pickOption(catchState.options, now) : null
  const chosenPatternKey = chosen ? chosen.pattern.expectedStartTime + chosen.lineLabel : ''

  // draw the route of the chosen option
  useEffect(() => {
    const m = mapRef.current
    if (!m || !mapReady) return
    const src = m.getSource('route') as maplibregl.GeoJSONSource | undefined
    if (!src) return
    if (!catchState || !chosen) { src.setData({ type: 'FeatureCollection', features: [] }); return }
    const features: GeoJSON.Feature[] = []
    const legs = chosen.pattern.legs
    const ti = legs.findIndex((l) => l.mode !== 'foot')
    legs.forEach((l, i) => {
      if (!l.pointsOnLink?.points) return
      if (i > ti && l.mode === 'foot') return
      features.push({ type: 'Feature', properties: { kind: l.mode === 'foot' ? 'walk' : 'transit' },
        geometry: { type: 'LineString', coordinates: decodePolyline(l.pointsOnLink.points) } })
    })
    const t = legs[ti]
    features.push({ type: 'Feature', properties: { kind: 'me', label: 'You' }, geometry: { type: 'Point', coordinates: [catchState.from.lon, catchState.from.lat] } })
    features.push({ type: 'Feature', properties: { kind: 'stop', label: t.fromPlace.name }, geometry: { type: 'Point', coordinates: [t.fromPlace.longitude, t.fromPlace.latitude] } })
    src.setData({ type: 'FeatureCollection', features })
    const b = new maplibregl.LngLatBounds()
    for (const f of features) {
      const g = f.geometry
      if (g.type === 'Point') b.extend(g.coordinates as [number, number])
      if (g.type === 'LineString') for (const c of g.coordinates) b.extend(c as [number, number])
    }
    routeBounds.current = b
    m.fitBounds(b, { padding: framePadding(m), maxZoom: 15.5, duration: 1200 })
  }, [chosenPatternKey, mapReady, catchState?.to.id, catchSeq, dockLayout]) // eslint-disable-line react-hooks/exhaustive-deps

  // Re-frame the route when the screen turns or resizes, so it never ends up under a panel.
  const routeBounds = useRef<maplibregl.LngLatBounds | null>(null)
  useEffect(() => {
    if (!catchState) { routeBounds.current = null; return }
    let t: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        const m = mapRef.current
        if (m && routeBounds.current) m.fitBounds(routeBounds.current, { padding: framePadding(m), maxZoom: 15.5, duration: 600 })
      }, 250)
    }
    window.addEventListener('resize', onResize)
    return () => { clearTimeout(t); window.removeEventListener('resize', onResize) }
  }, [!!catchState]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Claude tools ----------
  const runTool = useCallback(async (t: ToolUse): Promise<unknown> => {
    const inp = t.input as Record<string, unknown>
    switch (t.name) {
      case 'set_filter': {
        const f = inp as Filter
        setFilter(f); setSelectedId(null); setCatch(null)
        const list = vehiclesRef.current
        return filterSummary(list, list.filter((v) => matches(v, f)))
      }
      case 'fly_to': {
        const q = String(inp.placeQuery ?? '')
        const p = await geocode(q)
        if (!p) return { error: `could not find "${q}"` }
        const zoom = typeof inp.zoom === 'number' ? inp.zoom : p.layer === 'venue' ? 14 : 11
        mapRef.current?.flyTo({ center: [p.lon, p.lat], zoom, duration: 2200, essential: true })
        return { found: p.name }
      }
      case 'catch_check': {
        const fromQ = inp.fromQuery ? String(inp.fromQuery) : null
        let from = meRef.current
        if (fromQ && !/^(me|here|i|я|здесь|тут)$/i.test(fromQ.trim())) {
          const fp = await geocode(fromQ, meRef.current)
          if (fp) from = { lat: fp.lat, lon: fp.lon, name: fp.name }
        }
        const to = await geocode(String(inp.destinationQuery ?? ''), from)
        if (!to) return { error: 'destination not found' }
        setFilter({}); setSelectedId(null)
        const c = await runCatch(to, from)
        setCatchSeq((n) => n + 1)
        const nowMs = Date.now()
        const opts = [...c.options].sort((a, b) => a.departure.getTime() - b.departure.getTime())
          .map((o) => {
            const v = verdictOf(o, nowMs)
            return { line: o.lineLabel, mode: o.mode, stop: o.stopName, departsInMin: +((o.departure.getTime() - nowMs) / 60000).toFixed(1),
              walkMin: +(o.walkSec / 60).toFixed(1), verdict: v.verdict, slackMin: +(v.slackSec / 60).toFixed(1), realtime: o.realtime,
              arrival: osloTime(o.pattern.expectedEndTime) }
          }).filter((o) => o.departsInMin > -2).slice(0, 5)
        return { from: from.name, to: to.name, options: opts,
          note: `The on-screen card leads with the earliest ok option and mentions a faster run option if one exists; lead your answer the same way. verdict: ok = makes it walking with >2 min to spare; run = only if running (walk time ×${RUN_FACTOR}); missed = too late` }
      }
      case 'say':
        setAnswer(String(inp.text ?? ''))
        return { ok: true }
      default:
        return { error: 'unknown tool' }
    }
  }, [runCatch])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    ;(window as unknown as { __tool: unknown }).__tool = (name: string, input: unknown) =>
      runTool({ type: 'tool_use', id: 'dev', name, input } as ToolUse)
  }, [runTool])

  const submit = async (text: string) => {
    if (!text.trim() || busy) return
    if (STATIC_SITE) {
      // The hosted build has no server, and the API key never ships to the browser.
      setAnswerFrom('Claude')
      setAnswer('The assistant needs the Rekker server, which this hosted map doesn\'t run. The live map works here; to ask questions, run Rekker locally (see the README on GitHub).')
      return
    }
    setBusy(true); setAnswer(null); setAnswerFrom('Claude')
    const ctx = {
      userLocation: meRef.current,
      currentFilter: filterRef.current,
      nationwide: stats(vehiclesRef.current),
      currentlyShown: stats(vehiclesRef.current.filter((v) => matches(v, filterRef.current))),
      catchModeActive: !!catchState,
      time: new Date().toLocaleString('en-GB', { timeZone: 'Europe/Oslo' }),
    }
    const messages: Msg[] = [{ role: 'user', content: `${text}\n\n<context>${JSON.stringify(ctx)}</context>` }]
    try {
      for (let step = 0; step < 5; step++) {
        const res = await ask(messages)
        messages.push({ role: 'assistant', content: res.content })
        const uses = res.content.filter((b): b is ToolUse => b.type === 'tool_use')
        const texts = res.content.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text).join(' ').trim()
        if (!uses.length) { if (texts) setAnswer(texts); break }
        const hasActions = uses.some((u) => u.name !== 'say')
        const results = await Promise.all(uses.map(async (u) => {
          // A say sent alongside actions was written before the results: hold it, ask again with the numbers.
          if (hasActions && u.name === 'say') return { type: 'tool_result' as const, tool_use_id: u.id, content: 'Not shown: call say again after reading the results.' }
          try { return { type: 'tool_result' as const, tool_use_id: u.id, content: JSON.stringify(await runTool(u)) } }
          catch (e) { return { type: 'tool_result' as const, tool_use_id: u.id, content: String(e), is_error: true } }
        }))
        if (uses.every((u) => u.name === 'say')) break
        messages.push({ role: 'user', content: results })
      }
    } catch (e) {
      setAnswer(`Something went wrong: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }

  const resetAll = () => {
    setFilter({}); setCatch(null); setAnswer(null); setSelectedId(null)
    mapRef.current?.flyTo({ center: [13.5, 64.5], zoom: 3.9, duration: 1500 })
  }

  // Location button: ask the browser where we are, then fly there and drop a "You" marker.
  const [locating, setLocating] = useState(false)
  const [showMe, setShowMe] = useState(false)
  const meMarker = useRef<maplibregl.Marker | null>(null)

  const useGeo = () => {
    const show = (loc: typeof YOUNGSTORGET) => {
      setMe(loc); setShowMe(true); setLocating(false)
      // nudge the point below the header so the marker isn't hidden under it
      const m = mapRef.current
      if (m) m.flyTo({ center: [loc.lon, loc.lat], zoom: 15, padding: framePadding(m), duration: 1800, essential: true })
    }
    if (!navigator.geolocation) { setAnswerFrom('Location'); setAnswer('This browser has no location access, so I\'m using Mesh Youngstorget.'); show(YOUNGSTORGET); return }
    setLocating(true)
    if (answerFrom === 'Location') setAnswer(null)
    navigator.geolocation.getCurrentPosition(
      (p) => { if (answerFrom === 'Location') setAnswer(null); show({ lat: p.coords.latitude, lon: p.coords.longitude, name: 'my location' }) },
      (err) => {
        setAnswerFrom('Location')
        setAnswer(err.code === err.PERMISSION_DENIED
          ? 'Location access was blocked, so I\'m using Mesh Youngstorget. Allow location for this site to use your real position.'
          : 'Couldn\'t get your location, so I\'m using Mesh Youngstorget.')
        show(YOUNGSTORGET)
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30_000 })
  }

  useEffect(() => {
    const m = mapRef.current
    if (!m || !mapReady || !showMe) return
    if (!meMarker.current) {
      const el = document.createElement('div')
      el.className = 'me-marker'
      el.innerHTML = '<span class="me-pulse"></span><span class="me-dot"></span><span class="me-label">You</span>'
      meMarker.current = new maplibregl.Marker({ element: el }).setLngLat([me.lon, me.lat]).addTo(m)
    } else {
      meMarker.current.setLngLat([me.lon, me.lat])
    }
  }, [me, showMe, mapReady])

  const askForm = (
    <form className="ask" onSubmit={(e) => { e.preventDefault(); submit(input) }}>
      <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} autoFocus={!dockLayout}
        enterKeyHint="send" aria-label="Ask Rekker"
        onKeyDown={(e) => {
          if (!DEMO) return
          // Enter while it's still typing: finish the text and send the whole question
          if (e.key === 'Enter' && typing.current) {
            e.preventDefault(); clearInterval(typing.current); typing.current = null
            setInput(demoText.current); submit(demoText.current)
          }
        }}
        placeholder={dockLayout ? 'Can I make my bus?' : 'Ask anything: “which buses are late in Bergen?”'} disabled={busy} />
      <button type="submit" className="send" disabled={busy || !input.trim()} aria-label="Send">
        {busy ? <span className="spin" /> : <IconSend />}
      </button>
    </form>
  )

  const locateLabel = locating ? 'Locating…' : showMe ? me.name : 'Show my location'
  const sheet = (
    <>
      {catchState && <CatchCard c={catchState} chosen={chosen} now={now} onClose={() => setCatch(null)} />}
      {selected && <VehicleCard v={selected} onClose={() => setSelectedId(null)} />}
      {answer && <div className="panel answer" role="status">{answer}</div>}
    </>
  )
  const hasSheet = !!(catchState || selected || answer)

  return (
    <div className={`app ${dockLayout ? 'is-dock' : 'is-wide'}`} ref={appRef}>
      <div ref={mapEl} className="map" />

      <header className="top">
        {!dockLayout && askForm}
        <div className="status-row">
          <div className="status glass" role="group" aria-label="Network status">
            <span className="brand">
              <span className={`live-dot ${offline ? 'off' : ''}`} aria-hidden="true" />Rekker
            </span>
            <Stat tone="moving" n={s.total} label="on the move" short="moving" />
            <Stat tone="late" n={s.late} label="late > 4 min" short="late" />
            <Stat tone="empty" n={s.empty} label="empty" short="empty" />
            {offline
              ? <span className="stale">offline · {age(lastOk)}</span>
              : <span className="live">Live</span>}
          </div>
          {!isEmptyFilter(filter) && (
            <button className="chip glass on" onClick={() => setFilter({})} aria-label={`Clear filter: ${describe(filter)}`}>
              {describe(filter)} <IconClose size={14} />
            </button>
          )}
          {(catchState || !isEmptyFilter(filter) || answer) && <button className="chip glass" onClick={resetAll}>All of Norway</button>}
          {!dockLayout && (
            <button className={`chip glass ${showMe ? 'on' : ''}`} onClick={useGeo} disabled={locating} title="Show my location on the map">
              <IconLocate size={16} /> {locateLabel}
            </button>
          )}
        </div>
      </header>

      {dockLayout ? (
        <div className="dock">
          {hasSheet && <div className="sheet">{sheet}</div>}
          <div className="bar">
            <button className={`locate ${showMe ? 'on' : ''}`} onClick={useGeo} disabled={locating} aria-label={locateLabel} title={locateLabel}>
              {locating ? <span className="spin" /> : <IconLocate size={22} />}
            </button>
            {askForm}
          </div>
        </div>
      ) : (
        <>
          {answer && <div className="panel answer" role="status">{answer}</div>}
          <div className="right">
            {catchState && <CatchCard c={catchState} chosen={chosen} now={now} onClose={() => setCatch(null)} />}
            {selected && <VehicleCard v={selected} onClose={() => setSelectedId(null)} />}
          </div>
          <div className="legend glass" aria-label="Dot colour: delay">
            <span><i className="d0" />on time</span><span><i className="d2" />4+ min late</span>
            <span><i className="d3" />10+</span><span><i className="d4" />20+</span>
          </div>
        </>
      )}
    </div>
  )
}

function Stat({ tone, n, label, short }: { tone: string; n: number; label: string; short: string }) {
  return (
    <span className={`stat t-${tone}`}>
      <i /><b>{n.toLocaleString('en-US')}</b>{' '}
      <span className="long">{label}</span><span className="short">{short}</span>
    </span>
  )
}

function describe(f: Filter) {
  const parts: string[] = []
  if (f.minDelaySec != null) parts.push(`late ≥ ${Math.round(f.minDelaySec / 60)} min`)
  if (f.maxDelaySec != null) parts.push(`late ≤ ${Math.round(f.maxDelaySec / 60)} min`)
  if (f.modes?.length) parts.push(f.modes.map((m) => MODE_LABEL[m] ?? m).join(', '))
  if (f.occupancy?.length) parts.push(f.occupancy.map((o) => OCCUPANCY_LABEL[o] ?? o).join(', '))
  if (f.codespaces?.length) parts.push(f.codespaces.join(', '))
  if (f.linePublicCode) parts.push(`line ${f.linePublicCode}`)
  return parts.join(' · ')
}

function age(t: number | null) {
  if (!t) return 'cache'
  const s = Math.round((Date.now() - t) / 1000)
  return s < 60 ? `${s}s ago` : `${Math.round(s / 60)} min ago`
}

function VehicleCard({ v, onClose }: { v: Vehicle; onClose: () => void }) {
  const upd = Math.max(0, Math.round((Date.now() - new Date(v.lastUpdated).getTime()) / 1000))
  const late = v.delay > 240
  return (
    <div className="panel card">
      <button className="x" onClick={onClose} aria-label="Close"><IconClose /></button>
      <div className="line-row">
        <span className={`badge ${late ? 'late' : ''}`}>{v.line?.publicCode ?? '—'}</span>
        <span className="dest">→ {v.destinationName ?? '—'}</span>
      </div>
      <div className={`big ${late ? 'is-late' : 'is-ok'}`}>
        {fmtDelay(v.delay)} · {OCCUPANCY_LABEL[v.occupancyStatus] ?? v.occupancyStatus}
      </div>
      <div className="muted">
        {MODE_LABEL[v.mode] ?? v.mode} · {OPERATORS[v.codespace.codespaceId] ?? v.codespace.codespaceId}
        {v.line?.lineName ? <> · {v.line.lineName}</> : null}
      </div>
      {v.originName && <div className="muted">from {v.originName}</div>}
      <div className="muted small">GPS updated {upd < 90 ? `${upd}s` : `${Math.round(upd / 60)} min`} ago</div>
    </div>
  )
}

function CatchCard({ c, chosen, now, onClose }: { c: Catch; chosen: CatchOption | null; now: number; onClose: () => void }) {
  if (!chosen) {
    return <div className="panel card catch"><button className="x" onClick={onClose} aria-label="Close"><IconClose /></button>
      <div className="big">No trips found to {c.to.name}</div></div>
  }
  const v = verdictOf(chosen, now)
  const leaveIn = v.verdict === 'ok' ? v.slackSec : v.runSlackSec
  const title = v.verdict === 'ok' ? 'You’ll make it' : v.verdict === 'run' ? 'Run!' : 'Too late'
  const sorted = [...c.options].sort((a, b) => a.departure.getTime() - b.departure.getTime())
  const alt = runAlternative(c.options, chosen, now)
  const next = sorted.filter((o) => o !== chosen && o.departure > chosen.departure).slice(0, 2)
  return (
    <div className={`panel card catch v-${v.verdict}`}>
      <button className="x" onClick={onClose} aria-label="Close"><IconClose /></button>
      <div className="verdict" role="status">{title}</div>
      <div className="route">{short(c.from.name)} → {short(c.to.name)}</div>
      <div className="line-row">
        <span className="badge">{chosen.lineLabel}</span>
        <span className="dest">from {chosen.stopName}</span>
      </div>
      <div className="countdown">
        <div><b>{mmss((chosen.departure.getTime() - now) / 1000)}</b><span>to go</span></div>
        <div><b>{Math.round(chosen.walkSec / 60)} min</b><span>walk · {Math.round(chosen.walkSec * RUN_FACTOR / 60)} run</span></div>
        <div><b>{v.verdict === 'missed' ? '—' : mmss(leaveIn)}</b><span>{v.verdict === 'ok' ? 'spare' : 'spare if run'}</span></div>
      </div>
      <div className="muted small">
        {chosen.realtime ? `realtime · ${fmtDelay(chosen.delaySec)}` : 'scheduled'} · arrives {osloTime(chosen.pattern.expectedEndTime)}
        {' · '}{Math.round((now - c.fetchedAt) / 1000)}s ago
      </div>
      {alt && <div className="next run-alt">
        Or run: {alt.lineLabel} leaves {alt.stopName} in {mmss((alt.departure.getTime() - now) / 1000)} ({mmss(verdictOf(alt, now).runSlackSec)} to spare running)
      </div>}
      {next.length > 0 && <div className="next">
        Next: {next.map((o) => `${o.lineLabel} in ${Math.max(0, Math.round((o.departure.getTime() - now) / 60000))} min`).join(' · ')}
      </div>}
    </div>
  )
}

// "Majorstuen, Oslo" → "Majorstuen": the city is noise on a phone-width line
const short = (name: string) => name.split(',')[0]

function mmss(sec: number) {
  const neg = sec < 0; const a = Math.abs(Math.round(sec))
  return `${neg ? '−' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`
}

// Clock time in Oslo, whatever offset the API string carries
const osloFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit' })
const osloTime = (iso: string) => osloFmt.format(new Date(iso))
