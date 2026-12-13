/**
 * srt 解析器用例与实测脚本。
 *
 * 用法：
 *   node scripts/suite.mjs                     # 用 samples/subtitle.srt 做统计（存在时）
 *   node scripts/suite.mjs path/to/xxx.srt     # 指定样例文件
 *   node scripts/suite.mjs --strict            # 出现非预期行为时以非零码退出（可接 CI）
 *
 * 要求 Node.js >= 22.6（直接运行 .ts 需类型擦除；23.6+ 默认开启）。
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

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const STRICT = args.includes("--strict");
const sampleArg = args.find((a) => !a.startsWith("--"));
const SAMPLE = sampleArg
  ? path.resolve(sampleArg)
  : path.join(ROOT, "samples", "subtitle.srt");

// ---------- 用例表 ----------
// expect: ok = 应解析成功；throw = 应抛错；known = 已知缺陷（只记录，不计失败）
const cases = [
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
    name: "毫秒 1 位/2 位（补零）",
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
    name: "小时 3 位（100 小时）",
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
    name: "正文是纯数字（300）",
    text: "1\n00:00:01,000 --> 00:00:02,000\n300\n",
    expect: "known",
    defect: "D1",
  },
  {
    name: "正文含箭头（a --> b）",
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
    name: "WEBVTT 头（非 srt）",
    text: "WEBVTT\n\n1\n00:00:01,000 --> 00:00:02,000\nhi\n",
    expect: "ok",
    count: 1,
  },
  {
    name: "分钟写 99（越界）",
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
console.log("=== 单元用例（20 组）===");
let pass = 0;
let fail = 0;
const knowns = [];

cases.forEach((c, i) => {
  const no = String(i + 1).padStart(2, "0");
  let parsed = null;
  let error = null;
  try {
    parsed = parseSrt(c.text);
  } catch (e) {
    error = e;
  }

  if (c.expect === "throw") {
    if (error) {
      pass += 1;
      console.log(`  [${no}] PASS   ${c.name} → 抛出：${error.message}`);
    } else {
      fail += 1;
      console.log(
        `  [${no}] FAIL   ${c.name} → 期望报错，实际解析出 ${parsed.length} 条`,
      );
    }
    return;
  }

  if (c.expect === "known") {
    const actual = error
      ? `抛出：${error.message}`
      : `${parsed.length} 条${parsed.length === 1 ? `，正文「${parsed[0].text}」` : ""}`;
    knowns.push(c.defect);
    console.log(`  [${no}] KNOWN  ${c.name} → ${actual}　已知缺陷 ${c.defect}`);
    return;
  }

  // expect === 'ok'
  if (error) {
    fail += 1;
    console.log(
      `  [${no}] FAIL   ${c.name} → 期望解析成功，实际抛出：${error.message}`,
    );
    return;
  }
  if (parsed.length !== c.count) {
    fail += 1;
    console.log(
      `  [${no}] FAIL   ${c.name} → 期望 ${c.count} 条，实际 ${parsed.length} 条`,
    );
    return;
  }
  pass += 1;
  console.log(`  [${no}] PASS   ${c.name} → ${parsed.length} 条`);
});

console.log(
  `\n合计：通过 ${pass} / ${cases.length}，已知缺陷 ${knowns.length}` +
    (knowns.length ? `（${knowns.join("、")}）` : "") +
    `，失败 ${fail}`,
);

// ---------- 真实样例（存在才跑） ----------
const hasSample = fs.existsSync(SAMPLE);
if (!hasSample) {
  console.log(
    `\n（未找到样例文件 ${path.relative(ROOT, SAMPLE) || SAMPLE}，跳过样例统计；可用参数指定路径）`,
  );
} else {
  const raw = fs.readFileSync(SAMPLE, "utf8");
  const bytes = fs.statSync(SAMPLE).size;
  const lines = raw.split(/\r\n|\r|\n/);

  console.log("\n=== 样例文件统计 ===");
  console.log(
    `文件：${path.relative(ROOT, SAMPLE)}（${bytes} B，${lines.length} 行，CRLF ${(raw.match(/\r\n/g) || []).length} 行）`,
  );

  const t0 = process.hrtime.bigint();
  const subs = parseSrt(raw);
  const t1 = process.hrtime.bigint();
  console.log(
    `解析条目数：${subs.length}；耗时 ${(Number(t1 - t0) / 1e6).toFixed(1)} ms`,
  );
  if (subs.length) {
    console.log(`首个条目：${JSON.stringify(subs[0])}`);
    console.log(`末个条目：${JSON.stringify(subs[subs.length - 1])}`);
    console.log(
      `多行文本条目：${subs.filter((s) => s.text.includes("\n")).length}`,
    );
    console.log(
      `总文本行数：${subs.reduce((n, s) => n + s.text.split("\n").length, 0)}`,
    );
    const durs = subs.map((s) => s.end - s.start);
    console.log(
      `条目时长 min/avg/max（ms）：${Math.min(...durs)} / ${(durs.reduce((a, b) => a + b, 0) / durs.length).toFixed(2)} / ${Math.max(...durs)}`,
    );
    console.log(
      `时长≤0 的条目：${subs.filter((s) => s.end <= s.start).length}`,
    );
    console.log(`索引从 0 连续递增：${subs.every((s, i) => s.index === i)}`);
  }

  if (subs.length) {
    console.log("\n=== 往返一致性（解析 → 序列化 → 再解析）===");
    const rerendered = toSrt(subs);
    const again = parseSrt(rerendered);
    let same = again.length === subs.length;
    for (let i = 0; same && i < subs.length; i++) {
      const a = subs[i];
      const b = again[i];
      if (
        a.index !== b.index ||
        a.start !== b.start ||
        a.end !== b.end ||
        a.text !== b.text
      )
        same = false;
    }
    console.log(
      `条目数 ${subs.length} → ${again.length}；字段完全一致：${same}`,
    );
    console.log(
      `导出使用 LF 行尾：${!rerendered.includes("\r")}；导出 ${Buffer.byteLength(rerendered, "utf8")} B`,
    );

    console.log("\n=== 变换：平移与整理 ===");
    const plus2 = shiftTime(subs, 2);
    console.log(
      `+2 s 首条：${toTimeCode(plus2[0].start)} --> ${toTimeCode(plus2[0].end)}（原 ${toTimeCode(subs[0].start)}）`,
    );
    const minus30 = shiftTime(subs, -30);
    console.log(
      `-30 s 首条：${toTimeCode(minus30[0].start)} --> ${toTimeCode(minus30[0].end)}（下界裁剪）`,
    );
    const shuffled = [subs[2], subs[0], subs[1]].filter(Boolean);
    const tidied = tidySubtitles(shuffled);
    console.log(
      `整理后编号：${tidied.map((s) => s.index).join(",")}；重编号为 1..n：${tidied.every((s, i) => s.index === i + 1)}`,
    );

    console.log("\n=== 大文件性能（样例 × 20 拼接）===");
    const bigRaw = Array.from({ length: 20 }, (_, k) =>
      subs
        .map(
          (s) =>
            `${s.index + k * subs.length + 1}\n${toTimeCode(s.start + k * 7000000)} --> ${toTimeCode(s.end + k * 7000000)}\n${s.text}`,
        )
        .join("\n\n"),
    ).join("\n\n");
    const tb0 = process.hrtime.bigint();
    const big = parseSrt(bigRaw);
    const tb1 = process.hrtime.bigint();
    console.log(
      `规模 ${Buffer.byteLength(bigRaw, "utf8")} B / ${big.length} 条；解析 ${(Number(tb1 - tb0) / 1e6).toFixed(1)} ms`,
    );
  }
}

// ---------- toTimeCode 边界 ----------
console.log("\n=== toTimeCode 边界 ===");
for (const ms of [
  0, 1, 999, 1000, 59999, 3599999, 3600000, 6844900, 360000000,
]) {
  console.log(`  ${ms} → ${toTimeCode(ms)}`);
}
for (const bad of [-1, -0.5, NaN, Infinity]) {
  try {
    toTimeCode(bad);
    console.log(`  ${bad} → 未抛异常（应抛）`);
    fail += 1;
  } catch (e) {
    console.log(`  ${bad} → 抛出：${e.message}`);
  }
}

// ---------- 退出码 ----------
if (STRICT && (fail > 0 || knowns.length > 0)) {
  console.error(
    `\n--strict：存在 ${fail} 个失败、${knowns.length} 个已知缺陷，退出码 1`,
  );
  process.exit(1);
}
