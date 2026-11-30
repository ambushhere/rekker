---
name: Rekker
description: Every public-transport vehicle in Norway, live on one map, with a glanceable make it / run / too late verdict.
colors:
  accent: "#0a6cff"
  accent-ink: "#0656d1"
  on-accent: "#ffffff"
  verdict-ok: "#0f9a4c"
  verdict-run-text: "#7a5000"
  verdict-run-glass: "#ffc400"
  verdict-missed: "#d8203a"
  late: "#d85a06"
  seat: "#0b98ad"
  delay-0: "#13a454"
  delay-1: "#7cb518"
  delay-2: "#e6a100"
  delay-3: "#f2690d"
  delay-4: "#e0263c"
  ground: "#eceef1"
  ink: "#10151f"
  ink-2: "rgba(16, 21, 31, 0.66)"
  ink-3: "rgba(16, 21, 31, 0.42)"
  glass: "rgba(255, 255, 255, 0.56)"
  glass-strong: "rgba(255, 255, 255, 0.74)"
  edge: "rgba(16, 21, 31, 0.08)"
  fill: "rgba(16, 21, 31, 0.07)"
  fill-2: "rgba(16, 21, 31, 0.12)"
  hairline: "rgba(16, 21, 31, 0.1)"
  accent-dark: "#4b93ff"
  accent-ink-dark: "#7fb2ff"
  on-accent-dark: "#06142e"
  verdict-ok-dark: "#3ddc84"
  verdict-run-dark: "#ffd23f"
  verdict-missed-dark: "#ff5a6e"
  late-dark: "#ff8a3d"
  seat-dark: "#3fd0e0"
  delay-0-dark: "#3ddc84"
  delay-1-dark: "#a6e05a"
  delay-2-dark: "#ffd23f"
  delay-3-dark: "#ff8a3d"
  delay-4-dark: "#ff3d5a"
  ground-dark: "#0d1016"
  ink-dark: "#f3f6fb"
  ink-2-dark: "rgba(243, 246, 251, 0.68)"
  ink-3-dark: "rgba(243, 246, 251, 0.45)"
  glass-dark: "rgba(28, 31, 40, 0.5)"
  glass-strong-dark: "rgba(28, 31, 40, 0.68)"
  edge-dark: "rgba(255, 255, 255, 0.07)"
  fill-dark: "rgba(255, 255, 255, 0.09)"
  fill-2-dark: "rgba(255, 255, 255, 0.15)"
  hairline-dark: "rgba(255, 255, 255, 0.1)"
typography:
  verdict:
    fontFamily: "ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "46px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.04em"
  numeral:
    fontFamily: "ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "-0.005em"
  label:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "14px"
    fontWeight: 550
    lineHeight: 1.45
  caption:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.3
rounded:
  badge: "9px"
  card-dock: "24px"
  card: "26px"
  capsule: "999px"
spacing:
  xs: "8px"
  sm: "10px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  tap: "44px"
components:
  ask-capsule:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "6px 6px 6px 20px"
    height: "54px"
  send-button:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.capsule}"
    size: "40px"
  send-button-disabled:
    backgroundColor: "{colors.fill-2}"
    textColor: "{colors.ink-3}"
  locate-button:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    size: "54px"
  locate-button-on:
    textColor: "{colors.accent}"
  chip:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    padding: "0 16px"
    height: "42px"
  status-capsule:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.capsule}"
    padding: "0 16px 0 14px"
    height: "42px"
  card:
    backgroundColor: "{colors.glass-strong}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "18px 20px"
  line-badge:
    backgroundColor: "{colors.verdict-ok}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.badge}"
    padding: "3px 9px"
  line-badge-late:
    backgroundColor: "{colors.late}"
  card-close:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.capsule}"
    size: "30px"
  legend:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink-2}"
    typography: "{typography.caption}"
    rounded: "{rounded.capsule}"
    padding: "0 14px"
    height: "34px"
---

# Design System: Rekker

## Overview

**Creative North Star: "Glass on the Street Map"**

Rekker is a native-feeling phone tool laid over a live, full-bleed map of Norway. Nothing sits in a frame: every control is a floating object of frosted, saturated glass that lets the map show through, so the country stays visible behind every question. The system follows the device's appearance like the map does, a pale day basemap with white glass by day and a dark basemap with smoked glass by night, and both themes are first-class.

Density is low and the hierarchy is steep. One screen, one question, one verdict: the verdict card is the loudest thing that can appear, its whole glass tinted by the answer so it reads in peripheral vision before any word is read. Everything else (status, chips, legend) is quiet capsule furniture at the edges. Colour is never decoration; each hue has a job and only that job. Motion behaves like the platform: presses swell and settle on a soft spring, answers rise out of the ask bar.

The look deliberately rejects the dark navy dashboard with neon accents that Rekker used to wear.

**Key Characteristics:**
- Floating Liquid Glass objects over a full-bleed map; no panels docked to edges, no chrome bars.
- Light and dark follow the system, both for the glass and for the basemap.
- Capsules and circles for controls, 24-26px rounded rectangles for cards; concentric radii.
- System SF stack for text, SF Rounded with tabular figures for every number and time.
- Colour does jobs only: verdict green / amber / red, a five-step delay ramp, one blue for route and user, teal for seats.
- Mobile first: a bottom dock (locate + ask) with cards rising above it; a wide layout for laptops and projectors.

## Colors

A neutral glass-and-ink system on which every saturated hue is a signal, with a deeper light-theme set and a brighter dark-theme set of the same roles.

### Primary
- **Platform Blue** (accent / accent-dark): the one interactive and "you" colour. Send button, focus rings, active chip tint, the user's location dot, the planned route line on the map, the selected vehicle's ring. Accent Ink is its text-weight version on tinted glass (active chips, a neutral verdict).

### Secondary
- **Verdict Green** (verdict-ok): "You'll make it", the live dot, on-time line badges.
- **Hurry Amber** (verdict-run-glass for the glass tint, verdict-run-text for words on light glass): "Run!" and the "Or run" alternative. In dark mode one bright yellow serves both.
- **Too-Late Red** (verdict-missed): "Too late" only.
- **Late Orange** (late): a late vehicle's line badge and late headline in the vehicle card.

### Tertiary
- **Delay Ramp** (delay-0 to delay-4): on time, 1+ min, 4+ min, 10+ min, 20+ min. Used for vehicle dots, their glow and heading arrows on the map, the legend, and the "late" stat dot. Deeper by day so the dots hold on a pale basemap, brighter by night.
- **Seat Teal** (seat): occupancy ("empty"). It has its own hue so free seats are never confused with on-time green.

### Neutral
- **Day Ground / Night Ground** (ground / ground-dark): the page and the map's fallback background; also the opaque glass replacement when transparency is reduced.
- **Ink** with two alpha steps (ink, ink-2, ink-3): primary text, secondary text and icons, disabled text and placeholders' quieter neighbours.
- **Glass and Strong Glass** (glass, glass-strong): capsule controls use glass; cards use strong glass for reading.
- **Edge, Fill, Fill-2, Hairline**: the 0.5px inner outline of glass, the close-button well, the disabled send well, and the dividers inside cards.

### Named Rules
**The Colour Has a Job Rule.** Every saturated hue maps to one meaning (verdict, delay step, seats, you/route). No hue appears as decoration, and no meaning borrows another's hue.

**The One Blue Rule.** Blue means "you, your route, your action". It never encodes delay or occupancy.

**The Two Themes Rule.** Every colour token has a light and a dark value, switched by the system appearance; the map palette (route, labels, halos, delay ramp) switches with it.

## Typography

**Body Font:** System UI / SF Pro Text (with Segoe UI, Roboto, Helvetica Neue fallbacks)
**Numeral and Display Font:** ui-rounded / SF Pro Rounded (falls back to the system stack)

**Character:** The platform's own voice: plain, tight, slightly negative tracking. Rounded faces carry everything that is a number or a verdict, which gives times a friendly, instrument-like read and keeps them aligned with tabular figures.

### Hierarchy
- **Verdict** (800, 46px on wide, clamp(36px, 11vw, 46px) in the dock, 32px on landscape phones, line-height 1, -0.04em): the verdict line on the catch card. Nothing else is this size.
- **Numeral** (700, 28px, 1.1, tabular): the three-column countdown (to go / walk / spare).
- **Headline** (700, 21px, 1.2): the vehicle card's delay line and "No trips found".
- **Title** (600, 17px): destination next to a line badge; also the ask input (500, 17px wide 18px, 16px in the dock so iOS does not zoom on focus).
- **Body** (400, 17px, 1.45, 16px in the dock): assistant answers, with pretty wrapping.
- **Label** (550, 14px): chips, status text, card notes; brand name 700 16px (15px in the dock); status counts 650 15px rounded tabular.
- **Caption** (400, 12.5px): countdown labels, legend, "updated 5s ago" lines.

### Named Rules
**The Rounded Numbers Rule.** Every time, count and line number is set in the rounded face with tabular figures, so a ticking countdown never jitters.

**The 16px Floor in Inputs Rule.** Text inputs on phones are never below 16px.

## Layout

The map is always full-bleed (100dvh) and everything else floats on it. Two layouts, chosen by viewport:

- **Dock (phones, portrait tablets):** a status row at the top under the safe area, a horizontally scrolling row of the status capsule and chips with no visible scrollbar, and a bottom dock holding a round locate button beside the ask capsule. Answer and vehicle cards stack in a sheet above the bar (max 560px wide, max 56dvh, scrolls with a soft faded bottom edge). Side gutters are 12px plus the safe-area inset; the dock sits at least 12px plus 4px above the bottom edge. A blurred, masked strip under the system status bar mirrors the iOS soft edge.
- **Landscape phone (height up to 500px, width 600px+):** the dock becomes a left column (min(420px, 52vw)) so the map keeps its width, and the verdict card tightens.
- **Wide (laptop, projector):** the status row is centred at top 18px, the ask capsule centred below it (max 720px), answers bottom-left (max 460px), cards in a 380px right column, and the legend bottom-left.

Spacing rhythm is small and even: 8px between capsules, 10px between dock items and card rows, 12px gutters and stacks, 16-20px card padding. Every touch target is at least 44px; the 30px close mark gets an invisible 44px hit area.

## Elevation & Depth

Depth is material, not structure. All floating objects share one glass recipe: a translucent fill, a backdrop blur of 22px with saturation 1.8 (1.7 at night) and a slight brightness shift, a top sheen gradient, a 1px specular rim lit from the top left (a masked gradient border), a 0.5px inner edge, and a two-part soft offset shadow. Cards use the stronger fill for legibility. Nothing is opaque except under reduced transparency, increased contrast, or browsers without backdrop-filter, where glass falls back to the solid ground colour.

### Shadow Vocabulary
- **Glass lift** (`box-shadow: inset 0 0 0 0.5px var(--edge), 0 12px 32px -12px var(--drop), 0 2px 8px -3px var(--drop-near)`): every glass capsule, card and button.
- **Accent glow** (`box-shadow: inset 0 1px 0 rgba(255,255,255,0.35), 0 4px 12px -4px color-mix(in oklab, var(--accent) 70%, transparent)`): the active send button only.
- **Focus halo** (adds `0 0 0 3px color-mix(in oklab, var(--accent) 28%, transparent)` to Glass lift): the ask capsule while typing.
- **Map pin** (`0 2px 8px rgba(0,0,0,0.35)`): the user's location dot.

### Named Rules
**The One Material Rule.** Every floating control is the same glass. New surfaces reuse the recipe; they do not invent a second card style.

**The Tinted Glass Rule.** State colour goes into the glass itself (mixed 16% into strong glass), never as a coloured stripe or border. The verdict card and the active chip both work this way.

## Shapes

Capsules and circles for anything you press or read at a glance (999px: ask, chips, status, legend, location label; 50%: send, locate, close, dots). Cards are generous rounded rectangles (26px, 24px in the dock), concentric with the capsules beside them. Line badges are small rounded rectangles (9px). Map dots are circles with a thin halo stroke; route lines have round caps, walking legs are dotted. Icons are a single stroke set on a 24px grid, 2px stroke, round caps and joins.

## Components

### Ask Capsule (signature input)
- **Character:** the app's one question box, a long glass pill.
- **Shape:** full capsule, 54px tall in the dock; 6px inset around a 40px send circle (7px and 44px on wide).
- **Input:** transparent, 500 weight, placeholder in ink-2 at 400.
- **Focus:** the whole capsule takes a soft blue halo; the input itself shows no ring.
- **Send:** solid blue circle with an up arrow and a faint inner highlight; disabled turns into a grey well; while busy it shows a spinner.

### Locate Button
- **Shape:** 54px glass circle beside the ask capsule, same height.
- **States:** icon in ink; blue when the user's location is shown; spinner while locating.

### Chips and Status Capsule
- **Style:** 42px glass capsules, 14px label, icon in ink-2.
- **Selected:** blue mixed 16% into strong glass, text and icon in Accent Ink.
- **Status capsule:** brand with a pulsing live dot (amber and still when offline), then counts with coloured dots (blue moving, red late, teal empty), rounded tabular numbers; "offline · age" in amber text when stale.
- **Press:** swells to 1.06 and settles on the spring.

### Cards
- **Corner Style:** 26px (24px in the dock).
- **Background:** strong glass; see Elevation.
- **Internal Padding:** 18px 20px (16px 18px in the dock, 12px 16px landscape).
- **Close:** 30px circular grey well, top right, with a 44px hit area; darkens on hover, shrinks to 0.9 on press.
- **Entrance:** rises 18px from the bar, scales from 0.94 and clears a 6px blur over 620ms on the spring.

### Verdict Card (signature)
The whole card's glass takes the verdict colour (green, amber, red; blue while neutral), with the verdict line in that colour at the Verdict size. Below: the route in ink-2, a blue line badge with the stop, a three-column countdown split by hairlines, a caption line of provenance ("realtime · on time · updated 5s ago"), and hairline-separated rows for the "Or run" alternative (amber) and the next departures. On "Run!" the tint breathes between 16% and 34% every 1.1s.

### Vehicle Card
Line badge (green on time, orange late) beside the destination, a rounded headline for the delay, muted detail lines and a caption with GPS age.

### Answer Card
Strong-glass card with body text only; it rises like the others and is announced as a live status.

### Legend (wide only)
A 34px glass capsule bottom-left with four delay dots and caption labels.

### Map Layer
Vehicles are delay-ramp dots with a soft same-colour glow, heading arrows from zoom 9.5 and line labels from zoom 12; a selected vehicle gets a 3px ring (blue by day, white by night). The route is a solid blue line; walking legs are dotted ink. Basemaps: Positron by day, Dark by night, Liberty as fallback, a plain ground colour as the last resort.

## Do's and Don'ts

### Do:
- **Do** build every floating surface from the one glass recipe (glass fill, 22px blur with saturation, sheen, top-left rim, 0.5px edge, Glass lift shadow).
- **Do** give every colour token a light and a dark value and switch with the system appearance, map included.
- **Do** put state colour into the glass (16% mix into strong glass) rather than adding borders or stripes.
- **Do** set every number and time in the rounded face with tabular figures.
- **Do** keep touch targets at 44px or more and inputs at 16px or more on phones.
- **Do** animate presses with the spring (scale 1.06 for glass controls, 0.9 for small round actions) and let cards rise from the bar; honour reduced motion, reduced transparency and increased contrast.

### Don't:
- **Don't** return to the dark navy panel with neon accents; Rekker is glass over a map, not a dashboard.
- **Don't** use blue for anything but the user, their route and their actions, or green for anything but on time / make it.
- **Don't** dock opaque panels or bars to the screen edges; controls float with gutters and the map shows through.
- **Don't** add a second card style, coloured borders or hard shadows.
- **Don't** set the verdict size anywhere except the verdict line.
