# Rekker — pitch (2 min)

Track: **Everyday**. Screen: Rekker open on all of Norway before you start.
Lines in *italics* are what you do on screen. Times are cumulative.

**Demo controls:** open `http://localhost:5173/?demo`.
**Tab** types the next prepared question (Shift+Tab goes back), **Enter** sends it, **Esc** resets to all of Norway.
No copy-paste and no second window: everything happens on the shown screen.

---

**Intro (~20 s, before the clock matters)** *(map on screen, you face the room)*

> Hi, I'm [name]. Quick question first: who here has stood at a bus stop in the cold,
> staring at an app, trying to guess if the bus is actually coming?
> *(pause, let hands go up)*
> Yeah. Me too, more times than I'd like to admit.
> So today I built Rekker: all of Norway's public transport, live, and you can just ask it things.

If time is tight, skip the Hook below and go straight to **0:15 — Problem**.

---

**0:00 — Hook** *(map of Norway already on screen, dots moving)*

> Every dot on this map is a bus, train, ferry or tram moving in Norway right now. About five thousand of them, from twenty operators, live.
> Green is on time. Red is late.

**0:15 — Problem**

> Every transit app shows you a timetable for one city. None of them let you ask a simple question,
> like "what's late right now?" or "am I going to make it?"
> So we built a map you can talk to.

**0:25 — Demo 1: delays** *(Tab, Enter)* `Show only vehicles more than 4 minutes late`

> *(map thins out and turns red)*
> Claude turns that sentence into a filter, runs it on live data, and answers with real numbers, not guesses.
> *(read the count and the worst line from the answer)*

**0:45 — Demo 2: a city** *(Tab, Enter)* `Where are the empty buses in Bergen right now?`

> *(map flies to Bergen)*
> And it's honest. Skyss doesn't report "empty" buses, so instead of making something up,
> it tells you that and shows the buses with free seats.

**1:05 — Demo 3: I'm late** *(Tab, Enter)* `I'm at Youngstorget, can I still catch something to Majorstuen?`

> *(card with the verdict, walking route, countdown)*
> This is the one I actually need every day. It takes realtime departures, my walking time, and gives a verdict:
> you'll make it, run, or too late. With a live countdown.

**1:30 — The twist**

> Here's the fun part: Ruter, Oslo's city buses, trams and metro, publishes no GPS positions at all.
> They're not on the map. But we still answer the question, from realtime departures.

**1:45 — How + close**

> Under the hood: Entur's open realtime data, polled every five seconds, and Claude Haiku 5.5 driving the map through four tools.
> No account, no app to install. Just ask.
> Rekker. Thanks!

---

## If something goes wrong

- **Wi-Fi drops:** the map keeps the last data and shows "offline". Say: "the Wi-Fi died, but the map remembers."
- **Claude is slow or fails:** do step 3 by clicking a dot instead. The card shows line, delay and occupancy.
- **Bergen step:** if Skyss starts reporting "empty", the answer just shows empty buses. That's fine, read it out.
- **Reset between runs:** press **Esc** (or click **all of Norway**).

## One-liners for Q&A

- **Data:** Entur, the national open data platform. No API key needed.
- **Why Haiku:** speed. An answer in 2–4 seconds matters more than depth for a command line.
- **Why not Ruter on the map:** they don't publish vehicle positions. Next step: reconstruct "ghost" buses from timetables and realtime stop times.
- **What's next:** live WebSocket feed instead of polling, push alerts ("your bus is 5 min late, leave later"), installable app.
