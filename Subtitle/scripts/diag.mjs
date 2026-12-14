/**
 * 样例字幕的诊断脚本: 逐行分类统计, 异常条目定位, 块结构检查
 *
 * 用法:
 *   node scripts/diag.mjs                     # 默认读 samples/subtitle.srt
 *   node scripts/diag.mjs path/to/xxx.srt     # 指定样例文件
 */
import { parseSrt, toTimeCode } from "../src/common/srt.ts";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const SAMPLE_PATH = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(PROJECT_ROOT, "samples", "subtitle.srt");

if (!fs.existsSync(SAMPLE_PATH)) {
  console.error(`找不到样例文件: ${SAMPLE_PATH}`);
  console.error("把课程提供的 subtitle.srt 放到 samples/ 下, 或用参数指定路径");
  process.exit(2);
}

const rawText = fs.readFileSync(SAMPLE_PATH, "utf8");
const subtitles = parseSrt(rawText);

console.log(
  "样例:",
  `${path.relative(PROJECT_ROOT, SAMPLE_PATH)} (${Buffer.byteLength(rawText, "utf8")} B, 解析 ${subtitles.length} 条)`,
);

console.log("\n=== 异常条目 end <= start ===");
let abnormalCount = 0;
subtitles.forEach((subtitle, subtitleIndex) => {
  if (subtitle.end <= subtitle.start) {
    abnormalCount += 1;
    console.log("条目#", subtitleIndex, JSON.stringify(subtitle));
    console.log(
      "  前后:",
      JSON.stringify(
        subtitles
          .slice(Math.max(0, subtitleIndex - 2), subtitleIndex + 2)
          .map((neighbor) => [
            neighbor.index,
            toTimeCode(neighbor.start),
            toTimeCode(neighbor.end),
            neighbor.text.slice(0, 30),
          ]),
      ),
    );
  }
});
if (!abnormalCount) {
  console.log("(无)");
}

console.log("\n=== 原始文件行分类统计 (复刻 tokenize 规则) ===");
const lines = rawText
  .replaceAll("\r\n", "\n")
  .replaceAll("\r", "\n")
  .split("\n");
let indexCount = 0;
let timecodeCount = 0;
let textCount = 0;
let emptyCount = 0;
const suspiciousLines = [];
lines.forEach((line, lineIndex) => {
  const trimmedLine = line.trim();
  if (!trimmedLine.length) {
    emptyCount += 1;
  } else if (/^\d+$/.test(trimmedLine)) {
    indexCount += 1;
  } else if (line.includes("-->")) {
    timecodeCount += 1;
  } else {
    textCount += 1;
    if (/^\d/.test(trimmedLine) || /->|-->/.test(trimmedLine)) {
      suspiciousLines.push([lineIndex + 1, line]);
    }
  }
});
console.log({
  indexCount,
  timecodeCount,
  textCount,
  emptyCount,
  total: lines.length,
});
console.log(
  "文本行以数字开头/含箭头的可疑行:",
  JSON.stringify(suspiciousLines.slice(0, 20)),
);

console.log("\n=== 每个字幕块的时间码行数分布 ===");
const blocks = rawText
  .replaceAll("\r\n", "\n")
  .split("\n\n")
  .filter((block) => block.trim().length);
const timecodeLineDistribution = {};
for (const block of blocks) {
  const timecodeLineCount = block
    .split("\n")
    .filter((line) => line.includes("-->")).length;
  timecodeLineDistribution[timecodeLineCount] =
    (timecodeLineDistribution[timecodeLineCount] || 0) + 1;
}
console.log(
  "块数:",
  blocks.length,
  "每块时间码行数分布:",
  timecodeLineDistribution,
);

console.log("\n=== 时间码文本样例 (唯一格式) ===");
const timecodeFormats = new Set();
for (const line of lines) {
  if (line.includes("-->")) {
    timecodeFormats.add(line.split("-->")[0].trim().replace(/\d/g, "D"));
  }
}
console.log([...timecodeFormats].slice(0, 10));

console.log("\n=== 索引跳变 / 重复 ===");
let jumpCount = 0;
subtitles.forEach((subtitle, subtitleIndex) => {
  if (
    subtitleIndex > 0 &&
    subtitle.index !== subtitles[subtitleIndex - 1].index + 1
  ) {
    jumpCount += 1;
    console.log(
      "索引不连续 @",
      subtitleIndex,
      subtitles[subtitleIndex - 1].index,
      "->",
      subtitle.index,
    );
  }
});
if (!jumpCount) {
  console.log("(无)");
}

console.log("\n=== 首 3 块与末 1 块原文 ===");
console.log(blocks.slice(0, 3).join("\n---\n"));
console.log("---");
console.log(blocks[blocks.length - 1]);

console.log("\n=== 最长 / 最短文本 ===");
const sortedByTextLength = [...subtitles].sort(
  (first, second) => second.text.length - first.text.length,
);
if (sortedByTextLength.length) {
  console.log("最长:", JSON.stringify(sortedByTextLength[0]));
  if (sortedByTextLength.length > 1) {
    console.log("次长:", JSON.stringify(sortedByTextLength[1]));
  }
  console.log(
    "最短:",
    JSON.stringify(sortedByTextLength[sortedByTextLength.length - 1]),
  );
}
