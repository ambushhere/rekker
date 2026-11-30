import Anthropic from '@anthropic-ai/sdk'
import { Hono } from 'hono'
import { serve } from '@hono/node-server'

// Credentials resolve from the environment (ANTHROPIC_API_KEY, put it in .env).
// Keys not scoped to a workspace need the workspace id header (ANTHROPIC_WORKSPACE_ID in .env).
const client = new Anthropic(process.env.ANTHROPIC_WORKSPACE_ID
  ? { defaultHeaders: { 'anthropic-workspace-id': process.env.ANTHROPIC_WORKSPACE_ID } }
  : {})
const MODEL = 'claude-haiku-5-5' // plan: speed over depth for the command line

const SYSTEM = `You drive a live map of every public-transport vehicle in Norway (Entur realtime data, ~5–6k vehicles).
The user types a request in any language. Act on it with tools, then reply with the say tool.

How to work:
1. Call the action tools the request needs (set_filter, fly_to, catch_check). Several in one turn is fine.
2. You will get their results back. Only then, in your next turn, call say once, with one or two short sentences in English,
   built on the numbers in the results (counts, worst lines, minutes). Never invent numbers.
Never call say in the same turn as another tool. Never talk about tools, filters' field names or your own process in say.

set_filter replaces the whole current filter. Pass {} to show everything. Delays are in seconds ("more than 4 minutes" → minDelaySec 240).
Modes: BUS, COACH, FERRY, RAIL, TRAM. Occupancy values: empty, manySeatsAvailable, seatsAvailable, fewSeatsAvailable,
standingAvailable, full, noData. "Empty buses" → occupancy ["empty"]; "free seats" → ["empty","manySeatsAvailable","seatsAvailable"].
Occupancy coverage is uneven: only Troms (TRO, Tromsø) reports "empty"; Skyss (SKY, Bergen) reports only seatsAvailable/standingAvailable;
many operators report noData. If a filter returns 0 because a region doesn't report that status, immediately call set_filter again for that region with
occupancy ["manySeatsAvailable","seatsAvailable"], then say in one sentence that the operator doesn't report "empty" and how many buses there have free seats.
Region → operator codespace: Bergen/Vestland SKY; Kristiansand/Agder AKT; Tromsø/Troms TRO; Trondheim/Trøndelag ATB;
Drammen/Buskerud BRA; Bodø/Nordland NOR; Stavanger/Rogaland KOL; Vestfold og Telemark VOT; Ålesund/Møre og Romsdal MOR;
Østfold OST; Innlandet INN; Finnmark FIN, BFO; Vy trains VYG; Vy Express VYX; Vy buss VYB; Nor-Way NWY; Flytoget FLT; SJ Nord SJN; Go-Ahead GOA.
When the request names a city or region, filter by its codespace AND fly_to it.
Ruter (Oslo city buses, tram, metro) publishes no GPS positions, so Oslo city vehicles are not on the map.
For "can I make it / will I catch something to X" questions use catch_check; Oslo works there via realtime departures.
If the user says where they are, pass it as fromQuery; otherwise the user's location from context is used.
In say for catch_check, give the verdict first (you'll make it / run / too late), the line and the minutes.`

const tools: Anthropic.Tool[] = [
  {
    name: 'set_filter',
    description: 'Replace the map filter. Omitted fields mean no constraint. Returns counts and the 5 most delayed matching vehicles.',
    input_schema: {
      type: 'object',
      properties: {
        minDelaySec: { type: 'number', description: 'Only vehicles delayed at least this many seconds' },
        maxDelaySec: { type: 'number', description: 'Only vehicles delayed at most this many seconds' },
        modes: { type: 'array', items: { type: 'string', enum: ['BUS', 'COACH', 'FERRY', 'RAIL', 'TRAM'] } },
        occupancy: { type: 'array', items: { type: 'string' } },
        codespaces: { type: 'array', items: { type: 'string' }, description: 'Operator codespace ids, e.g. SKY' },
        linePublicCode: { type: 'string', description: 'Public line number, e.g. "251"' },
      },
    },
  },
  {
    name: 'fly_to',
    description: 'Move the map to a place in Norway (geocoded by Entur).',
    input_schema: {
      type: 'object',
      properties: {
        placeQuery: { type: 'string', description: 'Place name, e.g. "Bergen"' },
        zoom: { type: 'number', description: 'Optional zoom, 11 for a city, 14 for a stop' },
      },
      required: ['placeQuery'],
    },
  },
  {
    name: 'catch_check',
    description: '"I\'m late" mode: plans trips with realtime departures from the user to a destination and returns, per option, '
      + 'minutes until departure, walking time and a verdict (ok / run / missed). Shows the route and a live countdown.',
    input_schema: {
      type: 'object',
      properties: {
        destinationQuery: { type: 'string', description: 'Where the user wants to go, e.g. "Majorstuen"' },
        fromQuery: { type: 'string', description: 'Where the user is, if they said so, e.g. "Youngstorget"' },
      },
      required: ['destinationQuery'],
    },
  },
  {
    name: 'say',
    description: 'Show your short answer (1–2 sentences, English) under the map. Call once, last.',
    input_schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  },
]

const app = new Hono()

app.post('/api/ask', async (c) => {
  const { messages } = await c.req.json<{ messages: Anthropic.MessageParam[] }>()
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system: SYSTEM,
      tools,
      tool_choice: { type: 'auto' },
      output_config: { effort: 'low' },
      messages,
    })
    if (res.stop_reason === 'refusal') return c.json({ error: 'Claude declined this request' }, 400)
    return c.json({ content: res.content, stop_reason: res.stop_reason })
  } catch (e) {
    if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return c.json({ error: 'ANTHROPIC_API_KEY is not set (add it to rekker/.env)' }, 500)
    if (e instanceof Anthropic.AuthenticationError) return c.json({ error: 'ANTHROPIC_API_KEY is missing or invalid on the server' }, 500)
    if (e instanceof Anthropic.RateLimitError) return c.json({ error: 'rate limited, try again' }, 429)
    if (e instanceof Anthropic.APIError) return c.json({ error: `Claude API ${e.status}: ${e.message}` }, 502)
    return c.json({ error: String(e) }, 500)
  }
})

const port = Number(process.env.API_PORT ?? 8787)
serve({ fetch: app.fetch, port })
console.log(`rekker api on :${port}`)
