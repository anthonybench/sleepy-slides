import { z } from 'zod';

/**
 * Single source of truth for the data model. The server validates with these,
 * the editor validates with these, and TS types are inferred from them.
 */

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

const seconds = z.number().int().min(1).max(86_400);
const text = (max: number) => z.string().max(max);

/** Relative path inside the deck's assets/ folder. Resolved + re-checked server side. */
export const assetSrc = z
  .string()
  .min(1)
  .max(200)
  .refine((s) => !s.startsWith('/') && !s.split(/[\\/]/).includes('..'), 'must be a relative path inside assets/');

const cardBase = {
  id: z.string().min(1).max(64),
  /** Seconds; null = wait for the user to advance. */
  duration: seconds.nullable(),
  /** Speaker / coach notes. Shown in the editor and, optionally, small in the player. */
  notes: text(5000).default(''),
};

/** Big readable text. Teleprompter-style: speeches, toasts, readings. */
export const TextCard = z.object({
  ...cardBase,
  layout: z.literal('text'),
  title: text(200).default(''),
  body: text(10_000).default(''),
  size: z.enum(['md', 'lg', 'xl']).default('lg'),
  align: z.enum(['start', 'center']).default('start'),
});

/** A big heading and an optional subtitle. Intros, section breaks, "you're done". */
export const TitleCard = z.object({
  ...cardBase,
  layout: z.literal('title'),
  title: text(200),
  subtitle: text(500).default(''),
});

/** Exercise / stretch: image, name, form cues, big timer. */
export const ExerciseCard = z.object({
  ...cardBase,
  layout: z.literal('exercise'),
  title: text(200),
  image: assetSrc.nullable().default(null),
  cues: z.array(text(200).min(1)).max(8).default([]),
  /** Done once per side: the card plays twice ("Left side" / "Right side"). */
  sides: z.boolean().default(false),
  /** Optional rep target shown instead of / alongside the timer, e.g. "10 reps". */
  reps: text(40).default(''),
});

/** A photo or diagram that fills the card, with a caption. Procedures, references. */
export const ImageCard = z.object({
  ...cardBase,
  layout: z.literal('image'),
  title: text(200).default(''),
  image: assetSrc.nullable().default(null),
  caption: text(1000).default(''),
});

export const Card = z.discriminatedUnion('layout', [TextCard, TitleCard, ExerciseCard, ImageCard]);
export const LAYOUTS = ['exercise', 'text', 'title', 'image'] as const;
export type Layout = (typeof LAYOUTS)[number];

export const Transition = z.enum(['none', 'fade', 'slide', 'zoom']);

/** Every deck is in exactly one category; the gallery filters by it. */
export const CATEGORIES = ['exercise', 'how-to', 'speech'] as const;
export const Category = z.enum(CATEGORIES);
export const CATEGORY_LABEL: Record<Category, string> = { exercise: 'Exercise', 'how-to': 'How-to', speech: 'Speech' };

export const DeckSettings = z.object({
  /** Advance automatically when a card's timer runs out. */
  autoplay: z.boolean().default(true),
  /** After the last card of the last round, start over. */
  loop: z.boolean().default(false),
  transition: Transition.default('fade'),
  /** Play the whole deck this many times (circuit rounds). */
  rounds: z.number().int().min(1).max(20).default(1),
  /** Automatic rest card between timed cards, with a "next up" preview. 0 = none. */
  restSeconds: z.number().int().min(0).max(600).default(0),
  /** Rest between rounds. 0 = none. */
  roundRestSeconds: z.number().int().min(0).max(1800).default(0),
  /** Pause between the two sides of a `sides` exercise. 0 = none. */
  switchSeconds: z.number().int().min(0).max(60).default(5),
  /** "Get ready" countdown before the first card. 0 = none. */
  leadInSeconds: z.number().int().min(0).max(60).default(0),
  /** Default duration for new cards in the editor. */
  defaultDuration: seconds.nullable().default(30),
  /** Beep at 3-2-1. */
  beeps: z.boolean().default(true),
  /** Speak "next: …" and card titles with the Web Speech API. */
  speak: z.boolean().default(false),
  /** Show card notes small at the bottom while playing. */
  showNotes: z.boolean().default(false),
});

export const Deck = z.object({
  id: z.string().regex(SLUG_RE),
  title: z.string().trim().min(1).max(200),
  description: text(2000).default(''),
  /** Gallery cover: an asset path, else the first image found in the cards. */
  cover: assetSrc.nullable().default(null),
  category: Category.default('exercise'),
  createdAt: z.string(),
  modifiedAt: z.string(),
  settings: DeckSettings.default(DeckSettings.parse({})),
  cards: z
    .array(Card)
    .max(500)
    .default([])
    .refine((cs) => new Set(cs.map((c) => c.id)).size === cs.length, 'card ids must be unique'),
});

/** What a client may send on create. */
export const DeckCreate = z.object({
  title: z.string().trim().min(1).max(200),
  description: text(2000).optional(),
  category: Category.optional(),
});

export type Card = z.infer<typeof Card>;
export type TextCard = z.infer<typeof TextCard>;
export type TitleCard = z.infer<typeof TitleCard>;
export type ExerciseCard = z.infer<typeof ExerciseCard>;
export type ImageCard = z.infer<typeof ImageCard>;
export type DeckSettings = z.infer<typeof DeckSettings>;
export type Deck = z.infer<typeof Deck>;
export type Transition = z.infer<typeof Transition>;
export type Category = z.infer<typeof Category>;

export interface DeckSummary {
  id: string;
  title: string;
  description: string;
  category: Category;
  cover: string | null;
  modifiedAt: string;
  cardCount: number;
  loop: boolean;
  totalSeconds: number;
  manualStops: number;
  invalid?: { errors: string[] };
}

export const ASSET_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'] as const;

export function cardImage(c: Card): string | null {
  return c.layout === 'exercise' || c.layout === 'image' ? c.image : null;
}

export function cardTitle(c: Card): string {
  return c.title || (c.layout === 'text' ? c.body.split('\n')[0]?.slice(0, 60) ?? '' : '');
}

let counter = 0;
export function newId(): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  return g.crypto?.randomUUID?.() ?? `c${Date.now().toString(36)}${(counter++).toString(36)}`;
}

export function blankCard(layout: Layout, duration: number | null): Card {
  const base = { id: newId(), duration, notes: '' };
  switch (layout) {
    case 'text':
      return { ...base, layout, title: '', body: '', size: 'lg', align: 'start' };
    case 'title':
      return { ...base, layout, title: 'Title', subtitle: '' };
    case 'exercise':
      return { ...base, layout, title: 'New exercise', image: null, cues: [], sides: false, reps: '' };
    case 'image':
      return { ...base, layout, title: '', image: null, caption: '' };
  }
}
