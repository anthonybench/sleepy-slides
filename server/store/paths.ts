import path from 'node:path';
import { ASSET_EXTS, SLUG_RE } from '../../shared/schema.js';

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

/** Validate a deck id from a request BEFORE it touches a path. */
export function deckDir(dataDir: string, id: string): string {
  if (!SLUG_RE.test(id)) throw new HttpError(400, 'bad_id', `Invalid deck id: ${id}`);
  return path.join(dataDir, id);
}

/** Resolve an asset path and prove it stays inside the deck's assets/ folder. */
export function assetPath(dataDir: string, id: string, rel: string): string {
  const root = path.join(deckDir(dataDir, id), 'assets');
  const full = path.resolve(root, rel);
  if (!full.startsWith(root + path.sep)) throw new HttpError(400, 'bad_path', 'Asset path escapes the deck');
  return full;
}

export function slugify(s: string): string {
  const slug = s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56)
    .replace(/-+$/, '');
  return slug || 'deck';
}

/** "My Photo (2).JPG" → "my-photo-2.jpg", or null if the extension isn't allowed. */
export function sanitizeAssetName(name: string): string | null {
  const ext = path.extname(name).toLowerCase();
  if (!(ASSET_EXTS as readonly string[]).includes(ext)) return null;
  return `${slugify(path.basename(name, path.extname(name)))}${ext}`;
}
