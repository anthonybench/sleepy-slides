import fs from 'node:fs/promises';
import path from 'node:path';
import type { z } from 'zod';
import { cardImage, Deck, DeckSettings, type Category, type DeckSummary } from '../../shared/schema.js';
import { totals } from '../../shared/timeline.js';
import { writeAtomic } from './atomic.js';
import { assetPath, deckDir, HttpError, sanitizeAssetName, slugify } from './paths.js';

/**
 * The filesystem is the database: $DATA_DIR/<id>/deck.json + assets/.
 * No cache: every read hits the disk, so hand edits show up on the next load.
 */
export class DeckStore {
  constructor(private dataDir: string) {}

  async init(): Promise<void> {
    await fs.mkdir(this.dataDir, { recursive: true });
  }

  async isEmpty(): Promise<boolean> {
    const entries = await fs.readdir(this.dataDir, { withFileTypes: true });
    return !entries.some((e) => e.isDirectory() && !e.name.startsWith('.'));
  }

  async list(): Promise<DeckSummary[]> {
    const entries = await fs.readdir(this.dataDir, { withFileTypes: true });
    const out: DeckSummary[] = [];
    for (const e of entries) {
      if (!e.isDirectory() || e.name.startsWith('.')) continue;
      const res = await this.readRaw(e.name).catch(() => null);
      if (!res) continue; // directory without a deck.json: not a deck
      if (res.ok) {
        const d = res.deck;
        out.push({
          id: d.id,
          title: d.title,
          description: d.description,
          category: d.category,
          cover: d.cover ?? d.cards.map(cardImage).find((x) => x) ?? null,
          modifiedAt: d.modifiedAt,
          cardCount: d.cards.length,
          loop: d.settings.loop,
          ...totals(d),
        });
      } else {
        out.push({
          id: e.name,
          title: res.title ?? e.name,
          description: '',
          category: 'exercise',
          cover: null,
          modifiedAt: res.modifiedAt ?? '',
          cardCount: 0,
          loop: false,
          totalSeconds: 0,
          manualStops: 0,
          invalid: { errors: res.errors },
        });
      }
    }
    return out.sort((a, b) => a.title.localeCompare(b.title));
  }

  async get(id: string): Promise<Deck> {
    const res = await this.readRaw(id).catch((e: NodeJS.ErrnoException) => {
      throw e.code === 'ENOENT' ? notFound(id) : e;
    });
    if (!res.ok) throw new HttpError(422, 'invalid_deck', `deck.json for "${id}" failed validation`, res.errors);
    return res.deck;
  }

  async create(input: { title: string; description?: string; category?: Category }): Promise<Deck> {
    const base = slugify(input.title);
    let id = base;
    for (let n = 2; await exists(deckDir(this.dataDir, id)); n++) id = `${base}-${n}`;
    const now = new Date().toISOString();
    const deck = Deck.parse({
      id,
      title: input.title,
      description: input.description ?? '',
      category: input.category ?? 'exercise',
      createdAt: now,
      modifiedAt: now,
      settings: DeckSettings.parse({}),
      cards: [],
    });
    const dir = deckDir(this.dataDir, id);
    await fs.mkdir(path.join(dir, 'assets'), { recursive: true });
    await this.write(deck);
    return deck;
  }

  /** Full replace. `ifMatch` must equal the on-disk modifiedAt (optimistic concurrency). */
  async put(id: string, body: unknown, ifMatch: string | undefined, force = false): Promise<Deck> {
    if (!force && !ifMatch) throw new HttpError(428, 'precondition_required', 'If-Match header required');
    const current = await this.get(id);
    if (!force && ifMatch !== current.modifiedAt) {
      throw new HttpError(412, 'conflict', 'This deck changed somewhere else since you opened it.');
    }
    const parsed = Deck.safeParse({
      ...(body as object),
      id,
      createdAt: current.createdAt,
      modifiedAt: new Date().toISOString(),
    });
    if (!parsed.success) throw new HttpError(400, 'validation', 'Deck failed validation', formatIssues(parsed.error));
    await this.write(parsed.data);
    return parsed.data;
  }

  /** Never unlinks user content: moves the folder into .trash/. */
  async remove(id: string): Promise<void> {
    const dir = deckDir(this.dataDir, id);
    if (!(await exists(dir))) throw notFound(id);
    const trash = path.join(this.dataDir, '.trash');
    await fs.mkdir(trash, { recursive: true });
    await fs.rename(dir, path.join(trash, `${id}-${Math.floor(Date.now() / 1000)}`));
  }

  async duplicate(id: string): Promise<Deck> {
    const src = await this.get(id);
    const copy = await this.create({ title: `${src.title} (copy)`, description: src.description, category: src.category });
    await fs.cp(path.join(deckDir(this.dataDir, id), 'assets'), path.join(deckDir(this.dataDir, copy.id), 'assets'), {
      recursive: true,
      force: true,
    }).catch(() => undefined);
    return this.put(copy.id, { ...src, title: copy.title }, undefined, true);
  }

  async listAssets(id: string): Promise<string[]> {
    const dir = path.join(deckDir(this.dataDir, id), 'assets');
    const files = await fs.readdir(dir).catch(() => [] as string[]);
    return files.filter((f) => !f.startsWith('.') && sanitizeAssetName(f) !== null).sort();
  }

  async saveAsset(id: string, filename: string, data: Buffer): Promise<string> {
    await this.get(id);
    const clean = sanitizeAssetName(filename);
    if (!clean) throw new HttpError(400, 'bad_type', 'Only jpg, png, webp, gif and svg images are allowed');
    const dir = path.join(deckDir(this.dataDir, id), 'assets');
    await fs.mkdir(dir, { recursive: true });
    const ext = path.extname(clean);
    const stem = clean.slice(0, -ext.length);
    let name = clean;
    for (let n = 2; await exists(path.join(dir, name)); n++) name = `${stem}-${n}${ext}`;
    await writeAtomic(assetPath(this.dataDir, id, name), data);
    return name;
  }

  async deleteAsset(id: string, name: string): Promise<void> {
    await fs.rm(assetPath(this.dataDir, id, name)).catch((e: NodeJS.ErrnoException) => {
      if (e.code !== 'ENOENT') throw e;
    });
  }

  /** Real path of an asset to serve, refusing symlinks. */
  async assetFile(id: string, name: string): Promise<string> {
    const full = assetPath(this.dataDir, id, name);
    const st = await fs.lstat(full).catch(() => null);
    if (!st || !st.isFile()) throw new HttpError(404, 'not_found', 'No such asset');
    return full;
  }

  private async write(deck: Deck): Promise<void> {
    await writeAtomic(path.join(deckDir(this.dataDir, deck.id), 'deck.json'), JSON.stringify(deck, null, 2) + '\n');
  }

  private async readRaw(
    id: string,
  ): Promise<{ ok: true; deck: Deck } | { ok: false; errors: string[]; title?: string; modifiedAt?: string }> {
    const file = path.join(deckDir(this.dataDir, id), 'deck.json');
    const text = await fs.readFile(file, 'utf8');
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch (e) {
      return { ok: false, errors: [`deck.json is not valid JSON: ${(e as Error).message}`] };
    }
    // The directory name is authoritative, so a hand-copied folder keeps working.
    const parsed = Deck.safeParse({ ...migrate(raw), id });
    if (parsed.success) return { ok: true, deck: parsed.data };
    const r = raw as { title?: unknown; modifiedAt?: unknown };
    return {
      ok: false,
      errors: formatIssues(parsed.error),
      title: typeof r.title === 'string' ? r.title : undefined,
      modifiedAt: typeof r.modifiedAt === 'string' ? r.modifiedAt : undefined,
    };
  }
}

/** Decks written before categories had free-form `tags`; pick a category from them. */
function migrate(raw: unknown): object {
  const r = (raw ?? {}) as { category?: unknown; tags?: unknown };
  if (r.category !== undefined || !Array.isArray(r.tags)) return r;
  const tags = r.tags.map(String);
  const category: Category = tags.includes('speech') ? 'speech' : tags.includes('procedure') || tags.includes('how-to') ? 'how-to' : 'exercise';
  return { ...r, category };
}

function formatIssues(err: z.ZodError): string[] {
  return err.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`);
}

function notFound(id: string): HttpError {
  return new HttpError(404, 'not_found', `No deck "${id}"`);
}

async function exists(p: string): Promise<boolean> {
  return fs.access(p).then(
    () => true,
    () => false,
  );
}
