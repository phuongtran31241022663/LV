// Cập nhật mục lục giữa <!-- toc --> và <!-- /toc --> trong các file .md.
// Dùng: node scripts/build-toc.mjs   (chạy ở thư mục gốc dự án)
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SKIP = new Set(['node_modules', '.git', '_archive', '_pack', 'dist']);
const slugify = (h) => h.trim().toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, '').replace(/\s/g, '-');

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (name.endsWith('.md')) yield p;
  }
}

function buildToc(text) {
  const lines = text.split('\n');
  let i = 0;
  if (lines[0] === '---') { i = lines.indexOf('---', 1) + 1; } // bỏ YAML đầu file
  let fence = false;
  const seen = new Map();
  const out = [];
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; continue; }
    if (fence) continue;
    const m = /^## (.+?)\s*$/.exec(l);
    if (!m) continue;
    let slug = slugify(m[1]);
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    if (n > 0) slug += `-${n}`;
    out.push(`- [${m[1]}](#${slug})`);
  }
  return out.join('\n');
}

let changed = 0;
for (const file of walk('.')) {
  const text = readFileSync(file, 'utf8');
  const a = text.indexOf('<!-- toc -->');
  const b = text.indexOf('<!-- /toc -->');
  if (a < 0 || b < a) continue;
  const next = text.slice(0, a) + '<!-- toc -->\n' + buildToc(text) + '\n' + text.slice(b);
  if (next !== text) { writeFileSync(file, next); changed++; console.log('cập nhật', file); }
}
console.log(changed ? `Đã cập nhật ${changed} file.` : 'Mục lục đã đúng.');
