import * as maplibregl from 'maplibre-gl'
import type { Vehicle } from './entur'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

// A bundled build moves maplibre into assets/index-*.js, where its own "./maplibre-gl-worker.mjs" lookup fails:
// ship the worker as an asset and point maplibre at it.
if (import.meta.env.PROD) maplibregl.setWorkerUrl(workerUrl)

export type Theme = 'light' | 'dark'
const DARK_MQ = '(prefers-color-scheme: dark)'
export const currentTheme = (): Theme => (matchMedia(DARK_MQ).matches ? 'dark' : 'light')

// Day map for the street in daylight, night map after dark: the same choice iOS makes with the system appearance.
const STYLES: Record<Theme, string[]> = {
  light: ['https://tiles.openfreemap.org/styles/positron', 'https://tiles.openfreemap.org/styles/liberty'],
  dark: ['https://tiles.openfreemap.org/styles/dark', 'https://tiles.openfreemap.org/styles/liberty'],
}

// Map colours per theme. Delay hues are deeper by day so they hold on a pale basemap.
const PAL = {
  light: { bg: '#eceef1', halo: '#ffffff', label: '#1b2230', stroke: '#ffffff', route: '#0a6cff', walk: '#1b2230',
    delay: ['#13a454', '#7cb518', '#e6a100', '#f2690d', '#e0263c'] },
  dark: { bg: '#0d1016', halo: '#0d1016', label: '#e6ebf4', stroke: '#0d1016', route: '#4b93ff', walk: '#ffffff',
    delay: ['#3ddc84', '#a6e05a', '#ffd23f', '#ff8a3d', '#ff3d5a'] },
}

// Fetch the style first and fall back to the next one if it fails, so the map never swaps styles mid-load.
async function pickStyle(theme: Theme): Promise<string | maplibregl.StyleSpecification> {
  for (const url of STYLES[theme]) {
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000)
      const r = await fetch(url, { signal: ctrl.signal }); clearTimeout(t)
      if (r.ok) return await r.json()
    } catch { /* try next */ }
  }
  // Last resort: no basemap, just the dots on a plain ground.
  return { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources: {},
    layers: [{ id: 'bg', type: 'background', paint: { 'background-color': PAL[theme].bg } }] }
}

export function createMap(container: HTMLElement, onReady: (m: maplibregl.Map) => void, onRestyle?: () => void) {
  let theme = currentTheme()
  const map = new maplibregl.Map({
    container, center: [13.5, 64.5], zoom: 3.9, attributionControl: { compact: true },
    // ?shot keeps the frame so screenshots of the page include the map (review captures only)
    canvasContextAttributes: new URLSearchParams(location.search).has('shot') ? { preserveDrawingBuffer: true } : undefined,
  })
  pickStyle(theme).then((style) => { if (map.getContainer().isConnected) map.setStyle(style) })
  map.once('load', () => {
    addLayers(map, theme); onReady(map)
    // on a phone the credits sit behind the (i) button instead of a strip across the map
    if (innerWidth < 900) container.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')
  })

  // Follow the system appearance live: swap the basemap, rebuild our layers, keep the route that was on screen.
  const mq = matchMedia(DARK_MQ)
  const onChange = async () => {
    const next = currentTheme()
    if (next === theme) return
    // mid-load (first style or a previous swap): try again once the map has settled
    if (!map.getSource('vehicles') || !map.isStyleLoaded()) { map.once('idle', onChange); return }
    theme = next
    const route = map.getSource('route') as maplibregl.GeoJSONSource | undefined
    const routeData = route ? await route.getData() : null
    const style = await pickStyle(next)
    if (!map.getContainer().isConnected) return
    map.once('style.load', () => {
      addLayers(map, next)
      if (routeData) (map.getSource('route') as maplibregl.GeoJSONSource).setData(routeData)
      onRestyle?.()
    })
    map.setStyle(style, { diff: false })
  }
  mq.addEventListener('change', onChange)
  map.once('remove', () => mq.removeEventListener('change', onChange))

  if (import.meta.env.DEV) (window as unknown as { __map: maplibregl.Map }).__map = map
  return map
}

function arrowImage(): ImageData {
  const s = 24, c = document.createElement('canvas'); c.width = c.height = s
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.beginPath(); g.moveTo(s / 2, 1); g.lineTo(s / 2 + 5, 9); g.lineTo(s / 2 - 5, 9); g.closePath(); g.fill()
  return g.getImageData(0, 0, s, s)
}

const empty = { type: 'FeatureCollection', features: [] } as GeoJSON.FeatureCollection

function addLayers(map: maplibregl.Map, theme: Theme) {
  if (map.getSource('vehicles')) return
  const c = PAL[theme]
  if (!map.hasImage('arrow')) map.addImage('arrow', arrowImage(), { sdf: true })
  map.addSource('vehicles', { type: 'geojson', data: empty })
  map.addSource('route', { type: 'geojson', data: empty })

  map.addLayer({ id: 'route-transit', type: 'line', source: 'route', filter: ['==', ['get', 'kind'], 'transit'],
    paint: { 'line-color': c.route, 'line-width': 6, 'line-opacity': 0.95 }, layout: { 'line-cap': 'round' } })
  map.addLayer({ id: 'route-walk', type: 'line', source: 'route', filter: ['==', ['get', 'kind'], 'walk'],
    paint: { 'line-color': c.walk, 'line-width': 3, 'line-dasharray': [1, 1.5] }, layout: { 'line-cap': 'round' } })
  map.addLayer({ id: 'route-points', type: 'circle', source: 'route', filter: ['==', ['geometry-type'], 'Point'],
    paint: { 'circle-radius': 8, 'circle-color': ['match', ['get', 'kind'], 'me', c.halo, c.route],
      'circle-stroke-color': ['match', ['get', 'kind'], 'me', c.route, c.halo], 'circle-stroke-width': 3 } })
  map.addLayer({ id: 'route-labels', type: 'symbol', source: 'route', filter: ['==', ['geometry-type'], 'Point'],
    layout: { 'text-field': ['get', 'label'], 'text-size': 13, 'text-offset': [0, 1.4], 'text-anchor': 'top',
      'text-font': ['Noto Sans Bold'] },
    paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 2 } })

  const delayColor: maplibregl.ExpressionSpecification = ['step', ['get', 'delay'],
    c.delay[0], 60, c.delay[1], 240, c.delay[2], 600, c.delay[3], 1200, c.delay[4]]

  map.addLayer({ id: 'vehicles-glow', type: 'circle', source: 'vehicles',
    paint: { 'circle-color': delayColor, 'circle-opacity': theme === 'dark' ? 0.18 : 0.14, 'circle-blur': 1,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 4, 10, 12, 14, 22] } })
  map.addLayer({ id: 'vehicles', type: 'circle', source: 'vehicles',
    paint: {
      'circle-color': delayColor,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 1.6, 8, 3, 11, 5.5, 14, 8],
      'circle-stroke-color': ['case', ['boolean', ['feature-state', 'selected'], false], theme === 'dark' ? '#ffffff' : '#0a6cff', c.stroke],
      'circle-stroke-width': ['case', ['boolean', ['feature-state', 'selected'], false], 3, theme === 'dark' ? 0.6 : 1],
    } })
  map.addLayer({ id: 'vehicles-arrow', type: 'symbol', source: 'vehicles', minzoom: 9.5,
    filter: ['has', 'bearing'],
    layout: { 'icon-image': 'arrow', 'icon-rotate': ['get', 'bearing'], 'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 9.5, 0.7, 14, 1.2] },
    paint: { 'icon-color': delayColor } })
  map.addLayer({ id: 'vehicles-label', type: 'symbol', source: 'vehicles', minzoom: 12,
    layout: { 'text-field': ['get', 'line'], 'text-size': 11, 'text-offset': [0, 1.2], 'text-anchor': 'top',
      'text-font': ['Noto Sans Regular'] },
    paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.5 } })
}

// ---------- smooth motion between polls ----------

type Track = { from: [number, number]; to: [number, number]; v: Vehicle }

export class Animator {
  private tracks = new Map<string, Track>()
  private t0 = 0
  private dur = 5000
  private raf = 0
  private lastDraw = 0
  private map: maplibregl.Map
  constructor(map: maplibregl.Map) { this.map = map }

  update(list: Vehicle[], durationMs: number) {
    const now = performance.now()
    const k = this.progress(now)
    const next = new Map<string, Track>()
    for (const v of list) {
      const prev = this.tracks.get(v.vehicleId)
      const to: [number, number] = [v.location.longitude, v.location.latitude]
      let from = to
      if (prev) {
        // start from where the dot is drawn right now, so nothing jumps
        from = lerp(prev.from, prev.to, k)
        // big jumps (bad GPS, new trip) snap instead of sliding across the map
        if (Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1]) > 0.05) from = to
      }
      next.set(v.vehicleId, { from, to, v })
    }
    this.tracks = next
    this.t0 = now
    this.dur = durationMs
    this.draw(true)
    if (!this.raf) this.loop()
  }

  private progress(now: number) { return Math.min(1, (now - this.t0) / this.dur) }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    if (now - this.lastDraw < 80) return // ~12 fps is plenty for 6k points
    this.draw(false)
  }

  private draw(force: boolean) {
    const now = performance.now()
    const k = this.progress(now)
    if (!force && k >= 1 && this.lastDraw - this.t0 > this.dur) return
    this.lastDraw = now
    const features: GeoJSON.Feature[] = []
    for (const [id, t] of this.tracks) {
      const p = lerp(t.from, t.to, ease(k))
      const props: Record<string, unknown> = { id, delay: t.v.delay, line: t.v.line?.publicCode ?? '' }
      if (t.v.bearing != null) props.bearing = t.v.bearing
      features.push({ type: 'Feature', id: hashId(id), geometry: { type: 'Point', coordinates: p }, properties: props })
    }
    const src = this.map.getSource('vehicles') as maplibregl.GeoJSONSource | undefined
    src?.setData({ type: 'FeatureCollection', features })
  }

  /** Push every dot again, e.g. after the basemap was swapped and the source rebuilt. */
  redraw() { this.draw(true) }

  destroy() { cancelAnimationFrame(this.raf) }
}

const lerp = (a: [number, number], b: [number, number], k: number): [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const ease = (k: number) => k
const idCache = new Map<string, number>()
export function hashId(s: string) {
  let n = idCache.get(s)
  if (n == null) { n = 0; for (let i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) >>> 0; idCache.set(s, n) }
  return n
}
