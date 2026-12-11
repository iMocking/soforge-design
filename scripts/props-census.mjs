// 台账 §6.1/§6.2「P1-2 Props 封闭度」的复算器（`node scripts/props-census.mjs`）。
// 分桶是启发式：只看声明头（interface 取到首个 `{`，type 取到首个 `;`），
// 所以「omit」= 头部出现 Omit<，「closed」= 既不继承也不交叉。
// 桶名一旦改动，§6 引用的读数要一起重算，别只改脚本。
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const files = [];
for (const dir of ['src/components', 'src']) {
  for (const entry of readdirSync(resolve(dir))) {
    if (/\.tsx?$/.test(entry) && !entry.includes('.test.')) files.push(`${dir}/${entry}`);
  }
}

const buckets = { omit: [], pick: [], bareExtends: [], aliasIntersection: [], closed: [] };
const seen = new Map();

for (const file of files) {
  const src = readFileSync(resolve(file), 'utf8');
  const re = /^export\s+(interface|type)\s+([A-Za-z0-9_]*Props)\b/gm;
  let m;
  while ((m = re.exec(src)) !== null) {
    const kind = m[1];
    const name = m[2];
    if (seen.has(name)) continue;

    let header;
    if (kind === 'interface') {
      const brace = src.indexOf('{', re.lastIndex);
      header = src.slice(m.index, brace === -1 ? m.index + 400 : brace);
    } else {
      const semi = src.indexOf(';', re.lastIndex);
      header = src.slice(m.index, semi === -1 ? m.index + 400 : semi);
    }
    header = header.replace(/\s+/g, ' ').trim();
    seen.set(name, file);

    if (kind === 'type' && !/extends|Omit<|Pick</.test(header) && header.includes('=')) {
      buckets.aliasIntersection.push(`${name}: ${header.slice(0, 120)}`);
    } else if (header.includes('Omit<')) {
      buckets.omit.push(`${name} (${file})`);
    } else if (header.includes('Pick<')) {
      buckets.pick.push(`${name} (${file})`);
    } else if (header.includes('extends')) {
      buckets.bareExtends.push(`${name} (${file})`);
    } else {
      buckets.closed.push(`${name} (${file})`);
    }
  }
}

for (const [kind, list] of Object.entries(buckets)) {
  console.log(`\n${kind} = ${list.length}`);
  for (const item of list) console.log(`  ${item}`);
}
console.log(`\nexported *Props symbols = ${seen.size}`);
