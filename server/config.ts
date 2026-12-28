import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';

const Env = z.object({
  DATA_DIR: z.string().min(1).default(path.join(os.homedir(), 'sleepy-slides', 'data')),
  PORT: z.coerce.number().int().min(1).max(65535).default(7171),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  /** Copy example decks from seed/ into DATA_DIR (each one once; see server/seed.ts). */
  SEED: z.enum(['true', 'false']).default('true'),
});

const parsed = Env.safeParse(process.env);
if (!parsed.success) {
  console.error('Bad environment:\n' + parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n'));
  process.exit(1);
}

export const config = { ...parsed.data, DATA_DIR: path.resolve(parsed.data.DATA_DIR.replace(/^~(?=$|\/)/, os.homedir())) };
