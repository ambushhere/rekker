---
version: 1
slug: "rekker-src-app-tsx"
primary_target: "rekker/src/App.tsx"
related_targets: []
---

# Rekker map app (rekker/src/App.tsx)

Scope: the single app screen (live map, ask bar, verdict and vehicle cards, status). Visitor mode: Operate.
Audience and job: a person running late, phone in hand, outdoors; gets a make it / run / too late verdict in a glance. Secondary: curious network watchers on desktop.
Constraints: PRODUCT.md principles; English UI; demo mode (?demo) on desktop must keep working.

## Direction contract

THESIS: Rekker is a native-feeling iOS map tool, not a dashboard skin. Controls are floating Liquid Glass objects over a full-bleed map; it refuses the dark-panel-with-neon-accent dashboard look.
OWN-WORLD: Adaptive light and dark that follows the system (positron map by day, dark map by night). Glass: blur + saturation, specular rim lit from the top left, concentric capsule radii, soft offset shadows. Type: the system SF stack, rounded numerals for times. Colour does jobs only: verdict green / amber / red, a delay ramp on the map, one blue for the route and the user.
STORY: The user sees live Norway, asks "can I make my bus?", and reads the verdict before anything else, then the countdown.
FIRST VIEWPORT: Phone: a status capsule at the top (logo, live dot, moving / late / empty), the map, and at the bottom a round locate button plus the ask capsule. Answers rise from the bar as glass cards above it.
FORM: seed: none (pinned) — "для мобильной версии сделаем как больше liquid glass, как в iOS 27". Signature move: verdict-tinted glass; the whole verdict card's glass takes the verdict colour, so peripheral vision reads it.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
