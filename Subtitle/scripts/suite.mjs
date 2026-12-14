/**
 * srt 解析器用例与实测脚本
 *
 * 用法:
 *   node scripts/suite.mjs                     # 用 samples/subtitle.srt 做统计 (存在时)
 *   node scripts/suite.mjs path/to/xxx.srt     # 指定样例文件
 *   node scripts/suite.mjs --strict            # 出现非预期行为时以非零码退出 (可接 CI)
 *
 * 要求 Node.js >= 22.6 (直接运行 .ts 需类型擦除; 23.6+ 默认开启)
 */
import {
  parseSrt,
  toSrt,
  toTimeCode,
  tidySubtitles,
  shiftTime,
} from "../src/common/srt.ts";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const cliArgs = process.argv.slice(2);
const STRICT_MODE = cliArgs.includes("--strict");
const sampleArgument = cliArgs.find((argument) => !argument.startsWith("--"));
const SAMPLE_PATH = sampleArgument
  ? path.resolve(sampleArgument)
  : path.join(PROJECT_ROOT, "samples", "subtitle.srt");

// ---------- 用例表 ----------
// expect: ok = 应解析成功; throw = 应抛错; known = 已知缺陷 (只记录, 不计失败)
const testCases = [
  {
    name: "标准 1 块",
    text: "1\n00:00:01,000 --> 00:00:02,000\nhello\n",
    expect: "ok",
    count: 1,
  },
  {
    name: "点号作毫秒分隔",
    text: "1\n00:00:01.500 --> 00:00:02.750\nhi\n",
    expect: "ok",
    count: 1,
  },
  {
    name: "毫秒 1 位/2 位 (补零)",
    text: "1\n00:00:01,5 --> 00:00:02,25\nhi\n",
    expect: "ok",
    count: 1,
  },
  { name: "空文件", text: "", expect: "ok", count: 0 },
  { name: "只有空行", text: "\n\n\n", expect: "ok", count: 0 },
  {
    name: "缺箭头",
    text: "1\n00:00:01,000 00:00:02,000\nhi\n",
    expect: "throw",
  },
  {
    name: "一行两个箭头",
    text: "1\n00:00:01,000 --> 00:00:02,000 --> 00:00:03,000\nhi\n",
    expect: "throw",
  },
  {
    name: "秒只写 1 位",
    text: "1\n00:00:1,000 --> 00:00:02,000\nhi\n",
    expect: "throw",
  },
  {
    name: "小时 3 位 (100 小时)",
    text: "1\n100:00:00,000 --> 100:00:01,000\nlong\n",
    expect: "ok",
    count: 1,
  },
  {
    name: "块内无文本行",
    text: "1\n00:00:01,000 --> 00:00:02,000\n\n",
    expect: "ok",
    count: 1,
  },
  {
    name: "缺序号行",
    text: "00:00:01,000 --> 00:00:02,000\nhi\n",
    expect: "ok",
    count: 0,
  },
  {
    name: "正文是纯数字 (300)",
    text: "1\n00:00:01,000 --> 00:00:02,000\n300\n",
    expect: "known",
    defect: "D1",
  },
  {
    name: "正文含箭头 (a --> b)",
    text: "1\n00:00:01,000 --> 00:00:02,000\na --> b\n",
    expect: "known",
    defect: "D2",
  },
  {
    name: "两块之间无空行",
    text: "1\n00:00:01,000 --> 00:00:02,000\na\n2\n00:00:03,000 --> 00:00:04,000\nb\n",
    expect: "ok",
    count: 2,
  },
  {
    name: "LF 换行",
    text: "1\n00:00:01,000 --> 00:00:02,000\nhi\n",
    expect: "ok",
    count: 1,
  },
  {
    name: "CR 换行",
    text: "1\r00:00:01,000 --> 00:00:02,000\rhi\r",
    expect: "ok",
    count: 1,
  },
  {
    name: "UTF-8 BOM 开头",
    text: "\uFEFF1\n00:00:01,000 --> 00:00:02,000\nhi\n",
    expect: "ok",
    count: 1,
  },
  {
    name: "WEBVTT 头 (非 srt)",
    text: "WEBVTT\n\n1\n00:00:01,000 --> 00:00:02,000\nhi\n",
    expect: "ok",
    count: 1,
  },
  {
    name: "分钟写 99 (越界)",
    text: "1\n00:99:00,000 --> 00:99:01,000\nhi\n",
    expect: "throw",
  },
  {
    name: "中英混排 + 正文含冒号数字",
    text: "1\n00:00:01,000 --> 00:00:02,000\n时间 12:30 开始\n",
    expect: "ok",
    count: 1,
  },
];

// ---------- 执行用例 ----------
console.log("=== 单元用例 (20 组) ===");
let passedCount = 0;
let failedCount = 0;
const knownDefects = [];

testCases.forEach((testCase, caseIndex) => {
  const caseNumber = String(caseIndex + 1).padStart(2, "0");
  let parsedSubtitles = null;
  let parseError = null;
  try {
    parsedSubtitles = parseSrt(testCase.text);
  } catch (caughtError) {
    parseError = caughtError;
  }

  if (testCase.expect === "throw") {
    if (parseError) {
      passedCount += 1;
      console.log(
        `  [${caseNumber}] PASS   ${testCase.name} → 抛出: ${parseError.message}`,
      );
    } else {
      failedCount += 1;
      console.log(
        `  [${caseNumber}] FAIL   ${testCase.name} → 期望报错, 实际解析出 ${parsedSubtitles.length} 条`,
      );
    }
    return;
  }

  if (testCase.expect === "known") {
    const actualResult = parseError
      ? `抛出: ${parseError.message}`
      : `${parsedSubtitles.length} 条${parsedSubtitles.length === 1 ? `, 正文"${parsedSubtitles[0].text}"` : ""}`;
    knownDefects.push(testCase.defect);
    console.log(
      `  [${caseNumber}] KNOWN  ${testCase.name} → ${actualResult}  已知缺陷 ${testCase.defect}`,
    );
    return;
  }

  // expect === 'ok'
  if (parseError) {
    failedCount += 1;
    console.log(
      `  [${caseNumber}] FAIL   ${testCase.name} → 期望解析成功, 实际抛出: ${parseError.message}`,
    );
    return;
  }
  if (parsedSubtitles.length !== testCase.count) {
    failedCount += 1;
    console.log(
      `  [${caseNumber}] FAIL   ${testCase.name} → 期望 ${testCase.count} 条, 实际 ${parsedSubtitles.length} 条`,
    );
    return;
  }
  passedCount += 1;
  console.log(
    `  [${caseNumber}] PASS   ${testCase.name} → ${parsedSubtitles.length} 条`,
  );
});

console.log(
  `\n合计: 通过 ${passedCount} / ${testCases.length}, 已知缺陷 ${knownDefects.length}${
    knownDefects.length ? ` (${knownDefects.join(", ")})` : ""
  }, 失败 ${failedCount}`,
);

// ---------- 真实样例 (存在才跑) ----------
const hasSampleFile = fs.existsSync(SAMPLE_PATH);
if (!hasSampleFile) {
  console.log(
    `\n(未找到样例文件 ${path.relative(PROJECT_ROOT, SAMPLE_PATH) || SAMPLE_PATH}, 跳过样例统计; 可用参数指定路径)`,
  );
} else {
  const rawText = fs.readFileSync(SAMPLE_PATH, "utf8");
  const fileSize = fs.statSync(SAMPLE_PATH).size;
  const lines = rawText.split(/\r\n|\r|\n/);

  console.log("\n=== 样例文件统计 ===");
  console.log(
    `文件: ${path.relative(PROJECT_ROOT, SAMPLE_PATH)} (${fileSize} B, ${lines.length} 行, CRLF ${(rawText.match(/\r\n/g) || []).length} 行)`,
  );

  const parseStartTime = process.hrtime.bigint();
  const subtitles = parseSrt(rawText);
  const parseEndTime = process.hrtime.bigint();
  console.log(
    `解析条目数: ${subtitles.length}; 耗时 ${(Number(parseEndTime - parseStartTime) / 1e6).toFixed(1)} ms`,
  );
  if (subtitles.length) {
    console.log(`首个条目: ${JSON.stringify(subtitles[0])}`);
    console.log(`末个条目: ${JSON.stringify(subtitles[subtitles.length - 1])}`);
    console.log(
      `多行文本条目: ${subtitles.filter((subtitle) => subtitle.text.includes("\n")).length}`,
    );
    console.log(
      `总文本行数: ${subtitles.reduce((totalLines, subtitle) => totalLines + subtitle.text.split("\n").length, 0)}`,
    );
    const durations = subtitles.map(
      (subtitle) => subtitle.end - subtitle.start,
    );
    console.log(
      `条目时长 min/avg/max (ms): ${Math.min(...durations)} / ${(durations.reduce((sum, duration) => sum + duration, 0) / durations.length).toFixed(2)} / ${Math.max(...durations)}`,
    );
    console.log(
      `时长≤0 的条目: ${subtitles.filter((subtitle) => subtitle.end <= subtitle.start).length}`,
    );
    console.log(
      `索引从 0 连续递增: ${subtitles.every((subtitle, subtitleIndex) => subtitle.index === subtitleIndex)}`,
    );
  }

  if (subtitles.length) {
    console.log("\n=== 往返一致性 (解析 → 序列化 → 再解析) ===");
    const serializedSrt = toSrt(subtitles);
    const reparsedSubtitles = parseSrt(serializedSrt);
    let isIdentical = reparsedSubtitles.length === subtitles.length;
    for (
      let subtitleIndex = 0;
      isIdentical && subtitleIndex < subtitles.length;
      subtitleIndex += 1
    ) {
      const originalSubtitle = subtitles[subtitleIndex];
      const reparsedSubtitle = reparsedSubtitles[subtitleIndex];
      if (
        originalSubtitle.index !== reparsedSubtitle.index ||
        originalSubtitle.start !== reparsedSubtitle.start ||
        originalSubtitle.end !== reparsedSubtitle.end ||
        originalSubtitle.text !== reparsedSubtitle.text
      ) {
        isIdentical = false;
      }
    }
    console.log(
      `条目数 ${subtitles.length} → ${reparsedSubtitles.length}; 字段完全一致: ${isIdentical}`,
    );
    console.log(
      `导出使用 LF 行尾: ${!serializedSrt.includes("\r")}; 导出 ${Buffer.byteLength(serializedSrt, "utf8")} B`,
    );

    console.log("\n=== 变换平移与整理 ===");
    const shiftedPlusTwoSeconds = shiftTime(subtitles, 2);
    console.log(
      `+2 s 首条: ${toTimeCode(shiftedPlusTwoSeconds[0].start)} --> ${toTimeCode(shiftedPlusTwoSeconds[0].end)} (原 ${toTimeCode(subtitles[0].start)})`,
    );
    const shiftedMinusThirtySeconds = shiftTime(subtitles, -30);
    console.log(
      `-30 s 首条: ${toTimeCode(shiftedMinusThirtySeconds[0].start)} --> ${toTimeCode(shiftedMinusThirtySeconds[0].end)} (下界裁剪)`,
    );
    const shuffledSubtitles = [subtitles[2], subtitles[0], subtitles[1]].filter(
      Boolean,
    );
    const tidiedSubtitles = tidySubtitles(shuffledSubtitles);
    console.log(
      `整理后编号: ${tidiedSubtitles.map((subtitle) => subtitle.index).join(",")}; 重编号为 1..n: ${tidiedSubtitles.every((subtitle, subtitleIndex) => subtitle.index === subtitleIndex + 1)}`,
    );

    console.log("\n=== 大文件性能 (样例 x 20 拼接) ===");
    const largeRawText = Array.from({ length: 20 }, (_, repeatIndex) =>
      subtitles
        .map(
          (subtitle) =>
            `${subtitle.index + repeatIndex * subtitles.length + 1}\n${toTimeCode(subtitle.start + repeatIndex * 7000000)} --> ${toTimeCode(subtitle.end + repeatIndex * 7000000)}\n${subtitle.text}`,
        )
        .join("\n\n"),
    ).join("\n\n");
    const largeParseStartTime = process.hrtime.bigint();
    const largeSubtitles = parseSrt(largeRawText);
    const largeParseEndTime = process.hrtime.bigint();
    console.log(
      `规模 ${Buffer.byteLength(largeRawText, "utf8")} B / ${largeSubtitles.length} 条; 解析 ${(Number(largeParseEndTime - largeParseStartTime) / 1e6).toFixed(1)} ms`,
    );
  }
}

// ---------- toTimeCode 边界 ----------
console.log("\n=== toTimeCode 边界 ===");
for (const milliseconds of [
  0, 1, 999, 1000, 59999, 3599999, 3600000, 6844900, 360000000,
]) {
  console.log(`  ${milliseconds} → ${toTimeCode(milliseconds)}`);
}
for (const invalidMilliseconds of [-1, -0.5, NaN, Infinity]) {
  try {
    toTimeCode(invalidMilliseconds);
    console.log(`  ${invalidMilliseconds} → 未抛异常 (应抛)`);
    failedCount += 1;
  } catch (caughtError) {
    console.log(`  ${invalidMilliseconds} → 抛出: ${caughtError.message}`);
  }
}

// ---------- 退出码 ----------
if (STRICT_MODE && (failedCount > 0 || knownDefects.length > 0)) {
  console.error(
    `\n--strict: 存在 ${failedCount} 个失败, ${knownDefects.length} 个已知缺陷, 退出码 1`,
  );
  process.exit(1);
}
