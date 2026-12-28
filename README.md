# Sleepy Slides

A self-hosted slideshow player for things you do with your hands busy: workout and stretch
routines, speeches (teleprompter), and step-by-step procedures. No accounts. The home page is a
searchable gallery of decks. Press play and it walks you through with big timers, 3-2-1 beeps,
spoken "next up" cues, and the screen kept awake.

Decks are plain folders on disk (`$DATA_DIR/<deck>/deck.json` + `assets/`), so they're easy to
back up, hand-edit, copy between machines, or put in git.

Every deck is in exactly one **category** (exercise, how-to, speech); the chips under the search
bar filter by it. Example decks ship in `seed/` and are added to the data folder once each:

- **Exercise:** 7-Minute Workout, Quick Sciatica Stretch, Desk Break Mobility, Box Breathing
- **How-to:** Switch to the Generator, Back to the Grid (both from the homestead `generator.md`),
  Pour-Over Coffee, Jump-Start a Car
- **Speech:** Wedding Toast, My Homelab in 5 Minutes, Ignite Talk Template

## Run

```sh
npm install
npm run dev          # API on :7171 + Vite on :5173 (open http://localhost:5173)
npm run build && npm start   # production: one process on :7171
npm test             # vitest
npm run check        # typecheck
```

Docker:

```sh
SLEEPY_SLIDES_DATA=$HOME/sleepy-slides/data docker compose up -d --build
```

The container runs as uid 1000 (`node`); the data folder must be writable by it.

| Env | Default | |
| --- | --- | --- |
| `DATA_DIR` | `~/sleepy-slides/data` | deck storage |
| `PORT` | `7171` | |
| `HOST` | `0.0.0.0` | |
| `SEED` | `true` | add example decks from `seed/` (each once; deleted ones stay deleted) |
| `LOG_LEVEL` | `info` | |

## Decks, cards, layouts

A **deck** has a category, cards, and settings: autoplay, loop, transition (none/fade/slide/zoom), rounds,
automatic rest between exercises, rest between rounds, switch-sides pause, get-ready countdown,
beeps, spoken cues, and showing notes.

A **card** has a layout and a duration in seconds, or *wait for me* (`null`) to pause until you
advance:

| Layout | For |
| --- | --- |
| `exercise` | image + name + big timer + form cues; optional reps; *both sides* plays it twice |
| `text` | big teleprompter text (speeches, readings) |
| `title` | heading + subtitle (intros, section breaks, disclaimers) |
| `image` | a photo/diagram filling the card with a caption (procedures) |

The player expands cards and settings into a flat list of steps (`shared/timeline.ts`): lead-in,
each card (twice for both-sides), rests between exercises, round rests, repeated per round.

## Player keys

`Space` play/pause · `←` `→` prev/next · `+` add 30 s · `R` restart · `M` mute · `Esc` exit.
Swipe left/right on touch. `?card=N` in the URL starts at card N.

## HTTPS matters on phones

Browsers only allow the Screen Wake Lock API in a secure context (HTTPS or `localhost`). Over
plain `http://slides.home` the player falls back to looping a silent video to keep the screen on,
which works in most mobile browsers but not all. For the real API, serve it over HTTPS (e.g.
`tailscale cert`, or Caddy with a certificate).

## Layout

```
shared/   Zod schema (single source of truth) + timeline/totals
server/   Fastify: JSON API, asset upload/serving, filesystem store (atomic writes, path guards)
web/      React: gallery, player (engine.ts state machine, audio, wake lock), editor
seed/     example decks (regenerate: npm run figures && npx tsx scripts/make-seeds.ts)
scripts/  stick-figure SVG generator, seed deck builder
tests/    vitest
```
