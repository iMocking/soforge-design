// 台账 §6.1 与 §7.6 的 token 计数复算器：`node scripts/token-census.mjs`。
// README 的 token 表述、`src/preset-tokens.test.ts` 的每皮肤键数下限、`scripts/check-package.mjs`
// 的契约数字都以这里的读数为口径；增删 token 或改色后先跑它，再改文档与断言。
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';

const DEFINED = 'src/styles/tokens.css';
const GENERATED = 'src/preset-tokens.ts';
const SKIP = /node_modules|dist|\.git/;
const SOURCE = /\.(tsx?|css)$/;
// 定义处与生成表本身不算消费者；测试是断言，不是运行时消费。
const NOT_A_CONSUMER = /\.test\.|preset-tokens\.ts|tokens\.css/;

function collect(dir, out) {
  for (const entry of readdirSync(dir)) {
    const full = `${dir}/${entry}`;
    if (SKIP.test(full)) continue;
    if (statSync(full).isDirectory()) collect(full, out);
    else if (SOURCE.test(entry) && !NOT_A_CONSUMER.test(full)) out.push(full);
  }
  return out;
}

const tokensCss = readFileSync(DEFINED, 'utf8');
const defined = [...new Set([...tokensCss.matchAll(/^\s*(--so-[a-z0-9-]+)\s*:/gm)].map((m) => m[1]))];

// 分两个口径：随包发布的库代码（src/），与仅开发用的 playground 外壳。
// 库内 0 消费者、playground 有消费者的 token，README 要按「无组件消费」披露，不能算作有消费者。
const library = collect('src', []);
const harness = existsSync('playground') ? collect('playground', []) : [];
const corpus = (files) => files.map((file) => readFileSync(file, 'utf8')).join('\n');
const libraryText = corpus(library);
const allText = libraryText + corpus(harness);

// 前缀匹配：`var(--so-x)` 与 `var(--so-x, fallback)` 都算消费。
const deadInLibrary = defined.filter((name) => !libraryText.includes(`var(${name}`));
const deadAnywhere = defined.filter((name) => !allText.includes(`var(${name}`));

// 生成表里每个皮肤键数：按 `'skin:mode': {` 起块，数 `'--so-` 出现次数。
const generated = readFileSync(GENERATED, 'utf8');
const keysPerSkin = {};
const blockRe = /'([a-z]+:(?:dark|light))':\s*\{([\s\S]*?)\n {2}\}/g;
let block;
while ((block = blockRe.exec(generated)) !== null) {
  keysPerSkin[block[1]] = (block[2].match(/'--so-[a-z0-9-]+':/g) ?? []).length;
}

console.log(`tokens.css unique --so-* definitions = ${defined.length}`);
console.log(`scanned files = ${library.length} in src/, ${harness.length} in playground/`);
console.log(`no var() consumer inside the shipped library = ${deadInLibrary.length}${deadInLibrary.length ? `: ${deadInLibrary.join(', ')}` : ''}`);
console.log(`no var() consumer anywhere incl. playground = ${deadAnywhere.length}${deadAnywhere.length ? `: ${deadAnywhere.join(', ')}` : ''}`);
// P0-2：tokens.css 的 :root 块只允许出现自定义属性（color-scheme 属于主题块，不属于 :root）。
const rootBlock = /:root\s*\{([\s\S]*?)\}/.exec(tokensCss)?.[1] ?? '';
console.log(`:root block --so-* declarations = ${(rootBlock.match(/^\s*--so-[a-z0-9-]+\s*:/gm) ?? []).length}, non-token declarations = ${(rootBlock.match(/^\s*[a-zA-Z]+\s*:/gm) ?? []).length}`);
console.log(`preset-tokens.ts key counts = ${JSON.stringify(keysPerSkin)}`);
