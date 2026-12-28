import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../server/app';
import { assetPath, sanitizeAssetName, slugify } from '../server/store/paths';

let dir: string;
let app: Awaited<ReturnType<typeof buildApp>>['app'];

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ss-test-'));
  ({ app } = await buildApp({ dataDir: dir }));
});
afterAll(async () => {
  await app.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('paths', () => {
  it('slugifies', () => {
    expect(slugify('  Morning Mobility! ')).toBe('morning-mobility');
    expect(slugify('Café Crème')).toBe('cafe-creme');
    expect(slugify('!!!')).toBe('deck');
  });
  it('rejects traversal', () => {
    expect(() => assetPath(dir, 'x', '../../etc/passwd')).toThrow();
    expect(() => assetPath(dir, '../x', 'a.png')).toThrow();
    expect(assetPath(dir, 'x', 'a.png')).toBe(path.join(dir, 'x', 'assets', 'a.png'));
  });
  it('sanitizes upload names', () => {
    expect(sanitizeAssetName('My Photo (2).JPG')).toBe('my-photo-2.jpg');
    expect(sanitizeAssetName('evil.html')).toBeNull();
  });
});

describe('API', () => {
  it('creates, reads, updates with If-Match, and trashes a deck', async () => {
    const created = await app.inject({ method: 'POST', url: '/api/decks', payload: { title: 'Leg Day' } });
    expect(created.statusCode).toBe(201);
    const deck = created.json();
    expect(deck.id).toBe('leg-day');

    const dup = await app.inject({ method: 'POST', url: '/api/decks', payload: { title: 'Leg Day' } });
    expect(dup.json().id).toBe('leg-day-2');

    const noMatch = await app.inject({ method: 'PUT', url: '/api/decks/leg-day', payload: deck });
    expect(noMatch.statusCode).toBe(428);

    const card = { id: 'c1', layout: 'exercise', title: 'Squat', duration: 30 };
    const ok = await app.inject({
      method: 'PUT',
      url: '/api/decks/leg-day',
      headers: { 'if-match': `"${deck.modifiedAt}"` },
      payload: { ...deck, cards: [card] },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().cards[0].cues).toEqual([]); // defaults filled in

    const stale = await app.inject({
      method: 'PUT',
      url: '/api/decks/leg-day',
      headers: { 'if-match': `"${deck.modifiedAt}"` },
      payload: deck,
    });
    expect(stale.statusCode).toBe(412);

    const list = (await app.inject({ method: 'GET', url: '/api/decks' })).json();
    expect(list.find((d: { id: string }) => d.id === 'leg-day').totalSeconds).toBe(30);

    expect((await app.inject({ method: 'DELETE', url: '/api/decks/leg-day' })).statusCode).toBe(204);
    expect((await app.inject({ method: 'GET', url: '/api/decks/leg-day' })).statusCode).toBe(404);
    expect(fs.readdirSync(path.join(dir, '.trash')).some((n) => n.startsWith('leg-day-'))).toBe(true);
  });

  it('flags a hand-broken deck instead of hiding it', async () => {
    fs.mkdirSync(path.join(dir, 'broken'));
    fs.writeFileSync(path.join(dir, 'broken', 'deck.json'), '{"title": "Broken", "cards": "nope"}');
    const list = (await app.inject({ method: 'GET', url: '/api/decks' })).json();
    const b = list.find((d: { id: string }) => d.id === 'broken');
    expect(b.invalid.errors.length).toBeGreaterThan(0);
    expect((await app.inject({ method: 'GET', url: '/api/decks/broken' })).statusCode).toBe(422);
  });

  it('rejects bad ids and traversal in media URLs', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/decks/..%2f..' })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/media/broken/..%2fdeck.json' })).statusCode).toBe(400);
  });
});

describe('categories and seeding', () => {
  it('maps old tags to a category', async () => {
    fs.mkdirSync(path.join(dir, 'old-toast'));
    fs.writeFileSync(
      path.join(dir, 'old-toast', 'deck.json'),
      JSON.stringify({ title: 'Old toast', tags: ['speech', 'example'], createdAt: 'x', modifiedAt: 'x' }),
    );
    expect((await app.inject({ method: 'GET', url: '/api/decks/old-toast' })).json().category).toBe('speech');
  });

  it('offers each example once and never revives a deleted one', async () => {
    const { seedExamples } = await import('../server/seed');
    const seed = fs.mkdtempSync(path.join(os.tmpdir(), 'ss-seed-'));
    const data = fs.mkdtempSync(path.join(os.tmpdir(), 'ss-data-'));
    const mk = (id: string) => {
      fs.mkdirSync(path.join(seed, id));
      fs.writeFileSync(path.join(seed, id, 'deck.json'), '{}');
    };
    mk('a');
    await seedExamples(seed, data, true, () => {});
    expect(fs.existsSync(path.join(data, 'a'))).toBe(true);
    fs.rmSync(path.join(data, 'a'), { recursive: true });
    mk('b');
    await seedExamples(seed, data, true, () => {});
    expect(fs.existsSync(path.join(data, 'a'))).toBe(false);
    expect(fs.existsSync(path.join(data, 'b'))).toBe(true);
    fs.rmSync(seed, { recursive: true });
    fs.rmSync(data, { recursive: true });
  });
});
