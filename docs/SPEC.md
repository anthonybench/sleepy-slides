# Sleepy Slides: spec (v1, as built)

Successor to `../_arch_sleepy-slides/docs/SPEC.md` (the 2026-09 draft). It keeps that draft's
settled decisions (the filesystem is the database, the editor is in v1, two themes, autoplay set
per deck, a `null` duration meaning "wait for me", TypeScript throughout) and changes the slide model
per `_ephemeral/init.md`:

- **Cards with layouts** (`exercise`, `text`, `title`, `image`) replace "three widget slots".
  Layouts are a discriminated union in `shared/schema.ts`; adding one = schema + renderer
  (`web/slide/StepView.tsx`) + form (`web/editor/CardForm.tsx`).
- **Transitions are in** (none/fade/slide/zoom; enter animations only, respects reduced motion).
- **Loop** (start over at the end) added beside **rounds**.
- **Rests are deck settings, not cards**: `restSeconds` between consecutive exercise cards,
  `roundRestSeconds`, `switchSeconds` for both-sides exercises, `leadInSeconds`. The rest
  screen previews the next card. This settles the old open question "first-class rest?".
- **Home = searchable card gallery** with category filter chips and a cover image per deck.
- **One category per deck**: `exercise | how-to | speech` (`deck.category`). Decks from
  before this had free-form `tags`; on read they map to a category (`speech` tag → speech,
  `procedure` → how-to, else exercise).
- **Themes**: dark (Catppuccin Mocha, default) and light; a plain toggle, no "system" option.
- **Seeding**: each example in `seed/` is copied into `DATA_DIR` once; `.seeded.json` records
  which, so new examples arrive after upgrades and deleted ones stay deleted.

## Storage and API

`$DATA_DIR/<slug>/deck.json` + `assets/`. Directory name is authoritative for the id. Writes
are tmp + fsync + rename. Delete moves to `$DATA_DIR/.trash/<id>-<unix>`. No server cache.
Invalid hand-edited decks show in the gallery flagged, and the editor lists the errors.

```
GET    /api/decks                 summaries (with totalSeconds, manualStops, cover)
GET    /api/decks/:id             deck + ETag
POST   /api/decks                 {title} → new deck (201)
PUT    /api/decks/:id             full replace; If-Match required (428/412); ?force=1 overwrites
DELETE /api/decks/:id             move to trash
POST   /api/decks/:id/duplicate
GET    /api/decks/:id/assets      file names
POST   /api/decks/:id/assets      multipart upload (jpg/png/webp/gif/svg, 10 MB) → {src}
DELETE /api/decks/:id/assets/:n
GET    /media/:id/:name           asset bytes (no symlinks; SVG served with a locked-down CSP)
```

## Player

State machine in `web/player/engine.ts` (idle → running ⇄ paused → finished, loop wraps).
Null-duration steps wait. With autoplay off, timed steps count down, chime and hold at 0:00.
Audio is WebAudio beeps plus Web Speech; both are unlocked on the Play tap. Wake lock: the API in
secure contexts, otherwise a looping silent video. The position is saved to localStorage, so
reopening the deck offers "Resume at …".

## Not in v1 (candidates)

Offline/PWA caching (service worker), continuous-scroll teleprompter, video/GIF cards,
per-section repeat (warm-up once, circuit ×3), zip import/export, trash browser, workout
history, drag-and-drop reordering, cast to TV.
