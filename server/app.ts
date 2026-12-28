import fs from 'node:fs';
import path from 'node:path';
import fastifyMultipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import { DeckCreate } from '../shared/schema.js';
import { DeckStore } from './store/decks.js';
import { HttpError } from './store/paths.js';

const MAX_UPLOAD = 10 * 1024 * 1024;

export interface AppOptions {
  dataDir: string;
  /** Built SPA to serve, if present. */
  webDir?: string;
  logLevel?: string;
}

export async function buildApp(opts: AppOptions): Promise<{ app: FastifyInstance; store: DeckStore }> {
  const store = new DeckStore(opts.dataDir);
  await store.init();

  const app = Fastify({ logger: opts.logLevel ? { level: opts.logLevel } : false, bodyLimit: 5 * 1024 * 1024 });
  await app.register(fastifyMultipart, { limits: { fileSize: MAX_UPLOAD, files: 1 } });

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof HttpError) {
      return reply.status(err.status).send({ error: { code: err.code, message: err.message, details: err.details } });
    }
    const e = err as { statusCode?: number; code?: string; message: string };
    if (e.statusCode && e.statusCode < 500) {
      return reply.status(e.statusCode).send({ error: { code: e.code ?? 'bad_request', message: e.message } });
    }
    app.log.error(err);
    return reply.status(500).send({ error: { code: 'internal', message: 'Internal error' } });
  });

  type IdParams = { Params: { id: string } };

  app.get('/api/health', async () => ({ ok: true }));
  app.get('/api/decks', async () => store.list());

  app.get<IdParams>('/api/decks/:id', async (req, reply) => {
    const deck = await store.get(req.params.id);
    reply.header('ETag', `"${deck.modifiedAt}"`).header('Cache-Control', 'no-store');
    return deck;
  });

  app.post('/api/decks', async (req, reply) => {
    const body = DeckCreate.safeParse(req.body);
    if (!body.success) throw new HttpError(400, 'validation', 'title is required');
    return reply.status(201).send(await store.create(body.data));
  });

  app.put<IdParams & { Querystring: { force?: string } }>('/api/decks/:id', async (req, reply) => {
    const ifMatch = req.headers['if-match']?.replace(/^W\//, '').replace(/^"|"$/g, '');
    const deck = await store.put(req.params.id, req.body, ifMatch, req.query.force === '1');
    reply.header('ETag', `"${deck.modifiedAt}"`);
    return deck;
  });

  app.delete<IdParams>('/api/decks/:id', async (req, reply) => {
    await store.remove(req.params.id);
    return reply.status(204).send();
  });

  app.post<IdParams>('/api/decks/:id/duplicate', async (req, reply) => {
    return reply.status(201).send(await store.duplicate(req.params.id));
  });

  app.get<IdParams>('/api/decks/:id/assets', async (req) => store.listAssets(req.params.id));

  app.post<IdParams>('/api/decks/:id/assets', async (req, reply) => {
    const file = await req.file();
    if (!file) throw new HttpError(400, 'no_file', 'Send one file as multipart/form-data');
    const buf = await file.toBuffer(); // throws 413 past the size limit
    const src = await store.saveAsset(req.params.id, file.filename, buf);
    return reply.status(201).send({ src });
  });

  app.delete<{ Params: { id: string; name: string } }>('/api/decks/:id/assets/:name', async (req, reply) => {
    await store.deleteAsset(req.params.id, req.params.name);
    return reply.status(204).send();
  });

  // Assets live outside /api with long cache headers; uploads get unique names so they never change.
  app.get<{ Params: { id: string; name: string } }>('/media/:id/:name', async (req, reply) => {
    const full = await store.assetFile(req.params.id, req.params.name);
    const type = MIME[path.extname(full).toLowerCase()] ?? 'application/octet-stream';
    reply
      .header('Content-Type', type)
      .header('Cache-Control', 'public, max-age=86400')
      .header('X-Content-Type-Options', 'nosniff');
    if (type === 'image/svg+xml') reply.header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
    return reply.send(fs.createReadStream(full));
  });

  if (opts.webDir && fs.existsSync(path.join(opts.webDir, 'index.html'))) {
    await app.register(fastifyStatic, { root: opts.webDir });
    // SPA fallback: unknown non-API GETs get index.html so deep links work.
    app.setNotFoundHandler((req, reply) => {
      const pathname = req.url.split('?')[0]!;
      const isFile = /\.[a-z0-9]+$/i.test(pathname); // a missing /assets/x.js must 404, not get HTML
      if ((req.method === 'GET' || req.method === 'HEAD') && !isFile && !pathname.startsWith('/api/') && !pathname.startsWith('/media/')) {
        return reply.type('text/html').sendFile('index.html');
      }
      return reply.status(404).send({ error: { code: 'not_found', message: 'Not found' } });
    });
  }

  return { app, store };
}

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};
