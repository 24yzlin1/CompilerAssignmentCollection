/**
 * 单函数基准: 对 parseSrt / toSrt / shiftTime / tidySubtitles 计时
 *
 * 用法:
 *   node scripts/perf.mjs                     # 默认读 samples/subtitle.srt
 *   node scripts/perf.mjs path/to/xxx.srt     # 指定样例文件
 */
import {
  parseSrt,
  shiftTime,
  toSrt,
  tidySubtitles,
} from "../src/common/srt.ts";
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
  `样例: ${path.relative(PROJECT_ROOT, SAMPLE_PATH)} (${subtitles.length} 条)\n`,
);

const benchmark = (label, operation, iterations = 100) => {
  operation(0); // 预热, 避免首次 JIT 影响
  const startTime = process.hrtime.bigint();
  for (let iteration = 0; iteration < iterations; iteration++) {
    operation(iteration);
  }
  const endTime = process.hrtime.bigint();
  console.log(
    `${label}: ${(Number(endTime - startTime) / 1e6 / iterations).toFixed(3)} ms/次 (n=${iterations})`,
  );
};

benchmark("shiftTime", (iteration) => shiftTime(subtitles, iteration * 0.1));
benchmark("toSrt", () => toSrt(subtitles));
benchmark("tidySubtitles", () => tidySubtitles(subtitles));
benchmark("parseSrt", () => parseSrt(rawText), 20);
