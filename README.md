<div align="center">

<img src="docs/assets/logo.svg" alt="Sleepy Slides logo" width="96" height="96">

# Sleepy Slides

### A slideshow player for when your hands are busy.

Self-hosted decks for workouts, stretch routines, speeches and step-by-step how-tos. Press play
and it walks you through with big timers, 3-2-1 beeps, spoken "next up" cues and the screen
kept awake. No accounts, no database: every deck is a folder on disk.

[![License: MIT](https://img.shields.io/badge/license-MIT-cba6f7?style=flat-square&labelColor=1e1e2e)][license]
[![Docker pulls](https://img.shields.io/docker/pulls/sleepyboy/sleepy-slides?style=flat-square&logo=docker&logoColor=89b4fa&color=89b4fa&labelColor=1e1e2e)][dockerhub]
[![Image size](https://img.shields.io/docker/image-size/sleepyboy/sleepy-slides/latest?style=flat-square&logo=docker&logoColor=74c7ec&color=74c7ec&labelColor=1e1e2e&label=image)][dockerhub]
[![Build](https://img.shields.io/github/actions/workflow/status/anthonybench/sleepy-slides/docker.yml?branch=main&style=flat-square&logo=githubactions&logoColor=a6e3a1&labelColor=1e1e2e&label=build)][actions]
[![TypeScript](https://img.shields.io/badge/TypeScript-end%20to%20end-f9e2af?style=flat-square&logo=typescript&logoColor=f9e2af&labelColor=1e1e2e)](https://www.typescriptlang.org/)
[![amd64 + arm64](https://img.shields.io/badge/arch-amd64%20%2B%20arm64-fab387?style=flat-square&labelColor=1e1e2e)][dockerhub]

<img src="docs/assets/gallery.png" alt="The gallery: a search bar, category chips and deck cards" width="760">

</div>

## ✨ Features

|     |                                                                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------- |
| ⏱️  | **Hands-free playback.** Timed cards advance on their own, with a get-ready countdown, rests, rounds and seamless loops. |
| 🔔  | **Cues you can hear.** 3-2-1 beeps and spoken "next up" announcements, so you never have to look at the screen. |
| ↔️  | **Both sides.** Mark a stretch as two-sided and it plays left, a switch-sides pause, then right.                 |
| 🎤  | **Teleprompter.** Big text cards for speeches, with your private notes underneath. Timed or wait-for-me.         |
| 🖼️  | **Diagrams and photos.** Image cards with captions for procedures. Upload your own pictures in the editor.       |
| ✏️  | **Built-in editor.** Reorder, duplicate and edit cards with live landscape and phone previews.                   |
| 🔎  | **Gallery.** Search every deck, filtered by category: exercise, how-to or speech.                                |
| 🌙  | **Dark and light.** Catppuccin colors, dark by default.                                                          |
| 📱  | **Phone friendly.** Swipe to skip, keyboard shortcuts on desktop, and the screen stays awake while it plays.     |
| 📁  | **Plain files.** Each deck is `deck.json` plus an `assets/` folder: easy to back up, hand-edit or keep in git.   |

<table>
  <tr>
    <td width="50%"><img src="docs/assets/player-exercise.png" alt="A kettlebell swing card: stick figure, weight, big timer and form cues"></td>
    <td width="50%"><img src="docs/assets/teleprompter.png" alt="A timed teleprompter card from the Ignite talk template"></td>
  </tr>
  <tr>
    <td align="center"><b>Exercise</b>: figure, timer, form cues</td>
    <td align="center"><b>Speech</b>: teleprompter text, timed or not</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/howto.png" alt="A how-to image card showing a breaker panel diagram"></td>
    <td width="50%"><img src="docs/assets/editor.png" alt="The editor: card list, live previews and the card form"></td>
  </tr>
  <tr>
    <td align="center"><b>How-to</b>: a diagram per step</td>
    <td align="center"><b>Editor</b>: live previews as you type</td>
  </tr>
</table>

<p align="center">
  <img src="docs/assets/phone-light.png" alt="The player on a phone in the light theme" width="260"><br>
  <b>On a phone</b>, in the light theme
</p>

## 🚀 Quick start

```sh
docker run -d --name sleepy-slides \
  -p 7171:7171 \
  -v "$HOME/sleepy-slides/data":/data \
  sleepyboy/sleepy-slides:latest
```

Open <http://localhost:7171>. The first run adds a set of example decks to the data folder.

Or with Compose, from a clone of this repo:

```sh
docker compose up -d       # then open http://localhost:7171
```

The container runs as uid 1000 (`node`), so a bind-mounted data folder must be writable by it.

## 📚 Example decks

Each example is added to the data folder once. Delete one and it stays deleted.

| Exercise                                                        | Breathing and meditation                    | How-to                                   | Speech               |
| --------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------- | -------------------- |
| 7-Minute Workout, Gym Days A/B/C, Kettlebell Full Body, Kettlebell Arms & Shoulders | Box Breathing, 4-7-8, Coherent Breathing     | Switch to the Generator, Back to the Grid | Ignite Talk Template |
| Quick Sciatica Stretch, Desk Break Mobility                     | Physiological Sigh, Body Scan, 5-4-3-2-1 Grounding | Oil changes and carburetor cleaning: Crosstrek, chipper, generator; Jump-Start a Car | |

Breathing decks repeat on an even beat until you stop them: the "Get ready" plays once, then the
cycle loops with no gap. The kettlebell decks are sized for pairs of 5, 10, 15 and 20 lb bells,
with the suggested weight on each card. Breathing and meditation decks are filed under Exercise.

The exercise figures are generated SVG stick figures (`scripts/gen-figures.ts`), so there are no
third-party images.

## ⚙️ Configuration

All settings are environment variables.

| Variable    | Default                                     | Meaning                                                               |
| ----------- | ------------------------------------------- | --------------------------------------------------------------------- |
| `DATA_DIR`  | `/data` in the image, else `~/sleepy-slides/data` | Where decks are stored.                                          |
| `PORT`      | `7171`                                      | The port to listen on.                                                |
| `HOST`      | `0.0.0.0`                                   | The address to bind.                                                  |
| `SEED`      | `true`                                      | Add the example decks (each once; deleted ones stay deleted).         |
| `LOG_LEVEL` | `info`                                      | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`.       |

### HTTPS matters on phones

Browsers only allow the Screen Wake Lock API over HTTPS (or on `localhost`). Over plain HTTP the
player falls back to looping a silent video to keep the screen on, which works in most mobile
browsers but not all. For the real API, put it behind a reverse proxy with a certificate (Caddy,
Traefik, `tailscale cert`, ...).

## 🃏 Decks, cards and layouts

A **deck** has a category, a list of cards, and settings: autoplay, loop, transition (none, fade,
slide, zoom), rounds, automatic rest between exercises, rest between rounds, switch-sides pause,
get-ready countdown, beeps, spoken cues and whether to show notes.

A **card** has a layout and a duration in seconds, or _wait for me_ to pause until you tap next.

| Layout     | For                                                                               |
| ---------- | --------------------------------------------------------------------------------- |
| `exercise` | image, name, big timer and form cues; optional reps; _both sides_ plays it twice |
| `text`     | big teleprompter text for speeches and readings                                   |
| `title`    | heading and subtitle for intros, section breaks and disclaimers                   |
| `image`    | a photo or diagram filling the card, with a caption                               |

On disk:

```text
$DATA_DIR/
  seven-minute-workout/
    deck.json          # title, category, settings, cards
    assets/            # images the cards point at
  .trash/              # deleted decks are moved here, not erased
```

### Player keys

`Space` play/pause · `←` `→` previous/next · `+` add 30 s · `R` restart · `M` mute · `Esc` exit.
Swipe left or right on touch screens. Add `?card=N` to a deck's URL to start at card N.

## 🧑‍💻 Development

Needs Node 22.

```sh
npm install
npm run dev                  # API on :7171 + Vite on :5173 (open http://localhost:5173)
npm run build && npm start   # production: one process on :7171
npm test                     # vitest
npm run check                # typecheck
```

## 🗂️ Layout

```text
shared/             Zod schema (the data model) and the timeline that turns cards into steps
server/             Fastify: JSON API, uploads, filesystem store (atomic writes, path guards)
web/                React: gallery, player (state machine, audio, wake lock), editor
seed/               example decks
scripts/            stick-figure generator and seed deck builder
tests/              vitest
.github/workflows/  tests, then builds and publishes the image
```

To regenerate the examples after changing them: `npm run figures && npx tsx scripts/make-seeds.ts`.

## 🙏 Credits

Built with [Fastify](https://fastify.dev/), [React](https://react.dev/),
[Vite](https://vite.dev/) and [Zod](https://zod.dev/). Colors from
[Catppuccin](https://catppuccin.com/). The 7-minute workout follows Klika & Jordan, _ACSM's
Health & Fitness Journal_ (2013).

## 📄 License

[MIT][license].

[license]: LICENSE
[dockerhub]: https://hub.docker.com/r/sleepyboy/sleepy-slides
[actions]: https://github.com/anthonybench/sleepy-slides/actions/workflows/docker.yml
