import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from './app.js';
import { config } from './config.js';
import { seedExamples } from './seed.js';

/** Project root = nearest folder with a package.json (works from src and from dist/). */
function findRoot(): string {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  while (!fs.existsSync(path.join(dir, 'package.json'))) {
    const up = path.dirname(dir);
    if (up === dir) throw new Error('package.json not found');
    dir = up;
  }
  return dir;
}

const root = findRoot();
const { app, store } = await buildApp({
  dataDir: config.DATA_DIR,
  webDir: path.join(root, 'dist', 'web'),
  logLevel: config.LOG_LEVEL,
});

await seedExamples(path.join(root, 'seed'), config.DATA_DIR, config.SEED === 'true', (m) => app.log.info(m));

await app.listen({ port: config.PORT, host: config.HOST });
app.log.info(`decks in ${config.DATA_DIR}`);
