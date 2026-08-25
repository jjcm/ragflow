// Precompress text assets in dist/ with Brotli so the web server can serve
// them via brotli_static instead of gzip-compressing on the fly.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST = path.resolve(import.meta.dirname, '../dist');
const EXTS = new Set(['.js', '.css', '.html', '.svg', '.json', '.txt']);
const MIN_BYTES = 1024;

let files = 0;
let saved = 0;

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walk(p);
      continue;
    }
    if (!EXTS.has(path.extname(p))) continue;
    const buf = fs.readFileSync(p);
    if (buf.length < MIN_BYTES) continue;
    const br = zlib.brotliCompressSync(buf, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length,
      },
    });
    if (br.length >= buf.length) continue;
    fs.writeFileSync(p + '.br', br);
    files += 1;
    saved += buf.length - br.length;
  }
}

walk(DIST);
console.log(`brotli: compressed ${files} files, saved ${(saved / 1024 / 1024).toFixed(1)}MB vs raw`);
