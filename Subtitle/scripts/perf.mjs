/**
 * 单函数基准：对 parseSrt / toSrt / shiftTime / tidySubtitles 计时。
 *
 * 用法：
 *   node scripts/perf.mjs                     # 默认读 samples/subtitle.srt
 *   node scripts/perf.mjs path/to/xxx.srt     # 指定样例文件
 */
import { parseSrt, shiftTime, toSrt, tidySubtitles } from '../src/lib/srt.ts';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLE = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(ROOT, 'samples', 'subtitle.srt');

if (!fs.existsSync(SAMPLE)) {
  console.error(`找不到样例文件：${SAMPLE}`);
  console.error('把课程提供的 subtitle.srt 放到 samples/ 下，或用参数指定路径。');
  process.exit(2);
}

const raw = fs.readFileSync(SAMPLE, 'utf8');
const subs = parseSrt(raw);
console.log(`样例：${path.relative(ROOT, SAMPLE)}（${subs.length} 条）\n`);

const bench = (name, fn, n = 100) => {
  fn(0); // 预热，避免首次 JIT 影响
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < n; i++) fn(i);
  const t1 = process.hrtime.bigint();
  console.log(`${name}: ${(Number(t1 - t0) / 1e6 / n).toFixed(3)} ms/次 (n=${n})`);
};

bench('shiftTime', (i) => shiftTime(subs, i * 0.1));
bench('toSrt', () => toSrt(subs));
bench('tidySubtitles', () => tidySubtitles(subs));
bench('parseSrt', () => parseSrt(raw), 20);
