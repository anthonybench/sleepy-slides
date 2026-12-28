import fs from 'node:fs';
import path from 'node:path';
import { writeAtomic } from './store/atomic.js';

/**
 * Copy example decks from seed/ into DATA_DIR. Each example is offered once:
 * `.seeded.json` remembers which ids were handed out, so new examples appear
 * after an upgrade but a deleted one never comes back.
 */
export async function seedExamples(seedDir: string, dataDir: string, enabled: boolean, log: (m: string) => void): Promise<void> {
  if (!enabled || !fs.existsSync(seedDir)) return;
  const ledger = path.join(dataDir, '.seeded.json');
  const trash = path.join(dataDir, '.trash');
  const trashed = fs.existsSync(trash) ? fs.readdirSync(trash) : [];
  let seeded: string[];
  try {
    seeded = JSON.parse(fs.readFileSync(ledger, 'utf8')) as string[];
  } catch {
    seeded = [];
  }
  const before = seeded.length;

  for (const id of fs.readdirSync(seedDir).sort()) {
    if (seeded.includes(id) || !fs.existsSync(path.join(seedDir, id, 'deck.json'))) continue;
    seeded.push(id);
    const dest = path.join(dataDir, id);
    // Already there, or the user deleted it before the ledger existed: leave it alone.
    if (fs.existsSync(dest) || trashed.some((n) => n.startsWith(`${id}-`))) continue;
    fs.cpSync(path.join(seedDir, id), dest, { recursive: true });
    log(`added example deck: ${id}`);
  }
  if (seeded.length !== before) await writeAtomic(ledger, JSON.stringify(seeded, null, 2) + '\n');
}
