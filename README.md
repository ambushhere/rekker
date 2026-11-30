# Rekker

Every public-transport vehicle in Norway on one map, and you can talk to it.

**Live map:** https://ambushhere.github.io/rekker/

The hosted site is static (GitHub Pages): the live map, the status and "show my location" work there.
The Claude command bar needs the small API server that holds the Anthropic key, so it only answers
when you run Rekker locally (below). The key never ships to the browser.

## Run

```
cd rekker
npm install
npm run dev        # web on :5173, API on :8787
```

`.env` (not committed):

```
ANTHROPIC_API_KEY=sk-ant-api03-...
ANTHROPIC_WORKSPACE_ID=wrkspc_...   # only if the key isn't scoped to a workspace
```

## Demo (2 min)

1. Open: all of Norway, ~5,000 live vehicles, colour = delay.
2. "Show only vehicles more than 4 minutes late" → map thins out and turns red.
3. "Where are the empty buses in Bergen right now?" → flies to Bergen. Skyss doesn't report "empty",
   so Claude says so and shows buses with free seats. (Only Tromsø reports "empty": "Where are the empty buses right now?" flies there.)
4. "I'm at Youngstorget, can I still catch something to Majorstuen?" → verdict, walking route, live countdown.
5. Ruter publishes no GPS, and we still answer the question.

"all of Norway" resets the view.

## Deploy

Every push to `main` builds `rekker/` with `BASE_PATH=/rekker/ VITE_STATIC=1` and publishes `dist/`
to GitHub Pages (`.github/workflows/pages.yml`).

## Design

iOS-style Liquid Glass over the map, light by day and dark by night (follows the system).
See [DESIGN.md](DESIGN.md) and [PRODUCT.md](PRODUCT.md).

## How it works

- Entur realtime vehicles GraphQL, polled every 5 s from the browser; dots glide between polls.
- Claude Haiku 5.5 (`server/index.ts`) gets the question plus a short context and calls tools:
  `set_filter`, `fly_to`, `catch_check`, `say`. The browser runs them and sends results back, so the answer quotes real numbers.
- "I'm late": Entur Journey Planner `trip` with realtime; spare = departure − (now + walk), running = walk × 0.55.
- The last vehicles response is kept in memory and localStorage, so the map still shows data if the Wi-Fi drops.
