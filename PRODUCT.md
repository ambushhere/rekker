# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: a person in Norway who is running late for public transport. They are on the move, usually on a phone,
often outside, and need one answer fast: will I make it, should I run, or is it already gone.
They don't want to read a timetable or compare apps; they want a verdict they can trust in a glance.

Secondary (confirmed as a use, not the focus): people curious about what is happening across the whole network,
such as which vehicles are late or where there are free seats, region by region.

## Product Purpose

Rekker shows every public-transport vehicle in Norway live on one map, and lets you ask it questions in plain language.
Its core job is the "I'm late" answer: from where you are to where you are going, using realtime departures and your
walking time, it gives a verdict (you'll make it / run / too late) with a live countdown.

Success: the user gets a correct, honest verdict in seconds and acts on it without opening another app.

Status: started at Claude Build Day Oslo (30 Nov 2026) and continuing as a product after the hackathon,
so decisions are made for real users on phones, not only for the stage.

## Positioning

- One map for the whole country and every operator at once, not one city's app.
- You ask in plain language instead of navigating filters; answers quote the live numbers they are based on.
- An honest verdict for a person who is late, including "run" and "too late", built on realtime departures plus walking time.
- Works for Oslo even though Ruter publishes no vehicle GPS: the verdict comes from realtime departures.

## Operating Context

- Used on the go: walking to a stop, standing in a doorway, in cold or bright light, often one-handed.
- Time pressure is the normal state; seconds matter, and answers must update while the user is moving (refresh every 15 s, countdown every second).
- Location comes from the browser; when it is blocked or unavailable the app falls back to a default place and says so.

## Capabilities and Constraints

- Data: Entur open APIs, no key, header `ET-Client-Name` required.
  - Realtime vehicles GraphQL: about 4,000–6,000 vehicles nationwide depending on time of day; delay in seconds; occupancy for some operators only.
  - Journey Planner GraphQL `trip`: realtime departures (Ruter included), walking legs, polylines.
  - Geocoder autocomplete.
- Ruter (Oslo city buses, tram, metro) publishes no vehicle positions; they are not on the map.
- Occupancy coverage is uneven: only Troms (TRO) reports "empty"; Skyss (Bergen) reports only seats available / standing; many operators report no data.
- Some delay values are bad data (over 2 hours); they are excluded from "most delayed" answers.
- Vehicle `speed` is null in the feed and is not used.
- Assistant: Claude Haiku 5.5 via a small server (`POST /api/ask`), tool use with `set_filter`, `fly_to`, `catch_check`, `say`. The browser runs the tools and sends results back so answers use real numbers.
- Verdict rules: spare = departure − (now + walking time); "run" assumes walking time × 0.55; "you'll make it" needs more than 2 minutes spare walking.
- Interface language: English. Assistant answers: English.
- Undecided: product name beyond "Rekker", hosting/deployment, accounts (none today), notifications, offline beyond keeping the last data.

## Brand Commitments

- Name: Rekker.
- Voice: short and honest. One or two sentences, real numbers, and a plain "we don't have that data" when the data isn't there. No jokes, no filler, no invented figures.

## Evidence on Hand

- Working app: `rekker/` (Vite + React + TypeScript, MapLibre, Hono server).
- Live data from Entur at any moment; demo runs verified on 30 Nov 2026.
- Plan and pitch: `PLAN.md`, `PITCH.md`.
- No users, testimonials, usage metrics, partnerships or press exist yet. Do not fabricate them.

## Product Principles

1. The verdict comes first. A late person should understand "make it / run / too late" before reading anything else.
2. Honest over impressive. Show what the data supports, say plainly when it doesn't, never fill gaps with guesses.
3. Live means live. Numbers, countdowns and positions update on their own; stale data is labelled as stale.
4. Ask, don't configure. Plain-language questions replace menus and filters; manual controls are a fallback.
5. Phone in the street first. Every decision should hold up one-handed, outdoors, in a hurry.
