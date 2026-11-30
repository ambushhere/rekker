// All Entur calls go straight from the browser (CORS is open). ET-Client-Name is mandatory.
const HEADERS = { 'Content-Type': 'application/json', 'ET-Client-Name': 'buildday-rekker' }

export type Vehicle = {
  vehicleId: string
  mode: string
  delay: number
  occupancyStatus: string
  bearing: number | null
  lastUpdated: string
  destinationName: string | null
  originName: string | null
  codespace: { codespaceId: string }
  line: { publicCode: string | null; lineRef: string; lineName: string | null } | null
  serviceJourney: { id: string } | null
  location: { latitude: number; longitude: number }
}

const VEHICLES_QUERY = `{ vehicles { vehicleId mode delay occupancyStatus bearing lastUpdated destinationName originName
  codespace{codespaceId} line{publicCode lineRef lineName} serviceJourney{id} location{latitude longitude} } }`

export async function fetchVehicles(signal?: AbortSignal): Promise<Vehicle[]> {
  const r = await fetch('https://api.entur.io/realtime/v2/vehicles/graphql', {
    method: 'POST', headers: HEADERS, body: JSON.stringify({ query: VEHICLES_QUERY }), signal,
  })
  if (!r.ok) throw new Error(`vehicles ${r.status}`)
  const j = await r.json()
  const list: Vehicle[] = j?.data?.vehicles ?? []
  return list.filter((v) => v.location && Number.isFinite(v.location.latitude))
}

export type Place = { id: string; name: string; lat: number; lon: number; layer: string }

export async function geocode(text: string, focus?: { lat: number; lon: number }): Promise<Place | null> {
  const p = new URLSearchParams({ text, size: '5', lang: 'no' })
  if (focus) { p.set('focus.point.lat', String(focus.lat)); p.set('focus.point.lon', String(focus.lon)) }
  const r = await fetch(`https://api.entur.io/geocoder/v1/autocomplete?${p}`, { headers: { 'ET-Client-Name': HEADERS['ET-Client-Name'] } })
  if (!r.ok) return null
  const j = await r.json()
  const f = j.features?.[0]
  if (!f) return null
  return {
    id: f.properties.id, name: f.properties.label ?? f.properties.name, layer: f.properties.layer,
    lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1],
  }
}

export type Leg = {
  mode: string
  distance: number
  duration: number
  expectedStartTime: string
  aimedStartTime: string
  expectedEndTime: string
  realtime: boolean
  fromPlace: { name: string; latitude: number; longitude: number }
  toPlace: { name: string; latitude: number; longitude: number }
  line: { publicCode: string | null; name: string | null } | null
  pointsOnLink: { points: string } | null
}
export type TripPattern = { expectedStartTime: string; expectedEndTime: string; duration: number; legs: Leg[] }

export async function planTrip(from: { lat: number; lon: number }, to: Place, dateTime: Date): Promise<TripPattern[]> {
  const toArg = to.id.startsWith('NSR:')
    ? `{place:${JSON.stringify(to.id)}}`
    : `{coordinates:{latitude:${to.lat},longitude:${to.lon}}}`
  const query = `{ trip(from:{coordinates:{latitude:${from.lat},longitude:${from.lon}}}, to:${toArg},
    numTripPatterns:8, dateTime:${JSON.stringify(dateTime.toISOString())}) {
    tripPatterns { expectedStartTime expectedEndTime duration legs {
      mode distance duration expectedStartTime aimedStartTime expectedEndTime realtime
      fromPlace{name latitude longitude} toPlace{name latitude longitude}
      line{publicCode name} pointsOnLink{points} } } } }`
  const r = await fetch('https://api.entur.io/journey-planner/v3/graphql', {
    method: 'POST', headers: HEADERS, body: JSON.stringify({ query }),
  })
  if (!r.ok) throw new Error(`trip ${r.status}`)
  const j = await r.json()
  if (j.errors) throw new Error(j.errors[0]?.message ?? 'trip error')
  return j.data.trip.tripPatterns
}

// Google encoded polyline → [lon, lat][]
export function decodePolyline(str: string): [number, number][] {
  let index = 0, lat = 0, lng = 0
  const out: [number, number][] = []
  while (index < str.length) {
    for (const which of [0, 1]) {
      let b, shift = 0, result = 0
      do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5 } while (b >= 0x20)
      const d = result & 1 ? ~(result >> 1) : result >> 1
      if (which === 0) lat += d; else lng += d
    }
    out.push([lng / 1e5, lat / 1e5])
  }
  return out
}
