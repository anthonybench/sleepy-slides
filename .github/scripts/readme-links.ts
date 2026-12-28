// Check README.md's relative links, and render a copy for Docker Hub.
//
// GitHub resolves relative links in a README; Docker Hub does not. The README keeps relative
// links, and this script rewrites them to absolute GitHub URLs (images to
// raw.githubusercontent.com, everything else to the blob view) for the Docker Hub copy.
//
//   node --experimental-strip-types .github/scripts/readme-links.ts check
//   node --experimental-strip-types .github/scripts/readme-links.ts render <owner/repo> <branch> <out.md>

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const README = 'README.md';
const IMAGE = /\.(png|gif|svg|jpe?g|webp)$/i;
const ABSOLUTE = /^(https?:|mailto:|#|\/)/;

// Every place a URL can appear in the README: HTML attributes, inline links/images, reference links.
const PATTERNS = [/((?:src|href)=")([^"]+)(")/g, /(\]\()([^)\s]+)(\))/g, /^(\[[^\]]+\]:\s+)(\S+)()/gm];

const isRelative = (url: string): boolean => !ABSOLUTE.test(url);
const pathOf = (url: string): string => url.split('#', 1)[0];

function rewrite(text: string, fn: (url: string) => string): string {
  for (const re of PATTERNS) text = text.replace(re, (_m, a: string, url: string, b: string) => a + fn(url) + b);
  return text;
}

function check(): number {
  const missing: string[] = [];
  rewrite(readFileSync(README, 'utf8'), (url) => {
    if (isRelative(url) && pathOf(url) && !existsSync(pathOf(url))) missing.push(url);
    return url;
  });
  for (const url of missing) console.error(`README.md links to a missing file: ${url}`);
  if (!missing.length) console.log('README.md: every relative link resolves.');
  return missing.length ? 1 : 0;
}

function render(repo: string, branch: string, out: string): number {
  const raw = `https://raw.githubusercontent.com/${repo}/${branch}/`;
  const blob = `https://github.com/${repo}/blob/${branch}/`;
  const text = rewrite(readFileSync(README, 'utf8'), (url) =>
    isRelative(url) ? (IMAGE.test(pathOf(url)) ? raw : blob) + url : url,
  );
  writeFileSync(out, text);
  console.log(`Wrote ${out} with links absolute to ${repo}@${branch}.`);
  return 0;
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'check' && rest.length === 0) process.exit(check());
else if (cmd === 'render' && rest.length === 3) process.exit(render(rest[0], rest[1], rest[2]));
else {
  console.error('usage: readme-links.ts check | render <owner/repo> <branch> <out.md>');
  process.exit(2);
}
