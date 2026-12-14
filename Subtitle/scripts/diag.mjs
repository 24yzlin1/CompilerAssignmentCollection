/**
 * 样例字幕的诊断脚本：逐行分类统计、异常条目定位、块结构检查。
 *
 * 用法：
 *   node scripts/diag.mjs                     # 默认读 samples/subtitle.srt
 *   node scripts/diag.mjs path/to/xxx.srt     # 指定样例文件
 */
import { parseSrt, toTimeCode } from '../src/lib/srt.ts';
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

console.log(`样例：${path.relative(ROOT, SAMPLE)}（${Buffer.byteLength(raw, 'utf8')} B，解析 ${subs.length} 条）`);

console.log('\n=== 异常条目 end <= start ===');
let abnormal = 0;
subs.forEach((s, i) => {
  if (s.end <= s.start) {
    abnormal += 1;
    console.log('条目#', i, JSON.stringify(s));
    console.log(
      '  前后:',
      JSON.stringify(
        subs.slice(Math.max(0, i - 2), i + 2).map((x) => [x.index, toTimeCode(x.start), toTimeCode(x.end), x.text.slice(0, 30)]),
      ),
    );
  }
});
if (!abnormal) console.log('（无）');

console.log('\n=== 原始文件行分类统计（复刻 tokenize 规则）===');
const lines = raw.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');
let nIndex = 0;
let nTimecode = 0;
let nText = 0;
let nEmpty = 0;
const odd = [];
lines.forEach((line, ln) => {
  const t = line.trim();
  if (!t.length) nEmpty += 1;
  else if (/^\d+$/.test(t)) nIndex += 1;
  else if (line.includes('-->')) nTimecode += 1;
  else {
    nText += 1;
    if (/^\d/.test(t) || /->|-->/.test(t)) odd.push([ln + 1, line]);
  }
});
console.log({ nIndex, nTimecode, nText, nEmpty, total: lines.length });
console.log('文本行以数字开头/含箭头的可疑行:', JSON.stringify(odd.slice(0, 20)));

console.log('\n=== 每个字幕块的时间码行数分布 ===');
const blocks = raw.replaceAll('\r\n', '\n').split('\n\n').filter((b) => b.trim().length);
const dist = {};
for (const b of blocks) {
  const tc = b.split('\n').filter((l) => l.includes('-->')).length;
  dist[tc] = (dist[tc] || 0) + 1;
}
console.log('块数:', blocks.length, '每块时间码行数分布:', dist);

console.log('\n=== 时间码文本样例（唯一格式）===');
const formats = new Set();
for (const l of lines) {
  if (l.includes('-->')) formats.add(l.split('-->')[0].trim().replace(/\d/g, 'D'));
}
console.log([...formats].slice(0, 10));

console.log('\n=== 索引跳变 / 重复 ===');
let jump = 0;
subs.forEach((s, i) => {
  if (i > 0 && s.index !== subs[i - 1].index + 1) {
    jump += 1;
    console.log('索引不连续 @', i, subs[i - 1].index, '->', s.index);
  }
});
if (!jump) console.log('（无）');

console.log('\n=== 首 3 块与末 1 块原文 ===');
console.log(blocks.slice(0, 3).join('\n---\n'));
console.log('---');
console.log(blocks[blocks.length - 1]);

console.log('\n=== 最长/最短文本 ===');
const sorted = [...subs].sort((a, b) => b.text.length - a.text.length);
if (sorted.length) {
  console.log('最长:', JSON.stringify(sorted[0]));
  if (sorted.length > 1) console.log('次长:', JSON.stringify(sorted[1]));
  console.log('最短:', JSON.stringify(sorted[sorted.length - 1]));
}
