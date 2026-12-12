export interface Subtitle {
  index: number;
  start: number;
  end: number;
  text: string;
}

interface Token {
  type: string;
  text?: string;
}

function tokenize(raw: string): Token[] {
  const output: Token[] = [];

  for (const line of raw
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .split("\n")) {
    if (!line.trim().length) {
      output.push({ type: "NL" });
    } else if (/^\d+$/.test(line.trim())) {
      output.push({ type: "INDEX", text: line.trim() }, { type: "NL" });
    } else if (line.includes("-->")) {
      const timecodeRange = line.split("-->");
      if (timecodeRange.length !== 2) {
        throw new Error(`Malformed timecode line: "${line}"`);
      }
      output.push(
        { type: "TIMECODE", text: timecodeRange[0].trim() },
        { type: "ARROW" },
        { type: "TIMECODE", text: timecodeRange[1].trim() },
        { type: "NL" },
      );
    } else {
      output.push({ type: "TEXT", text: line.trim() }, { type: "NL" });
    }
  }

  return output;
}

function parseTimecode(code: string): number {
  const time = /^(\d+):(\d{2}):(\d{2})[.,](\d{1,3})$/.exec(code.trim());
  if (!time) {
    throw new Error(`Bad timecode: "${code}"`);
  }

  const [hour, minute, second, millis] = time
    .slice(1)
    .map((value, i) =>
      i === 3 ? Number(value.padEnd(3, "0")) : Number(value),
    );

  // 语义合法性检查：分、秒的合法取值是 00–59；毫秒为 1–3 位数字（补零后必在 0–999）
  if (minute > 59) {
    throw new Error(
      `Bad timecode: "${code}" (minute ${minute} out of range 00-59)`,
    );
  }
  if (second > 59) {
    throw new Error(
      `Bad timecode: "${code}" (second ${second} out of range 00-59)`,
    );
  }

  return ((hour * 60 + minute) * 60 + second) * 1000 + millis;
}

function parseTokens(tokens: Token[]): Subtitle[] {
  let index = 0;

  const peek = () => tokens[index];
  const eat = (type: string) => {
    if (tokens[index]?.type !== type) {
      throw new Error(
        `Expected ${type}, got ${tokens[index]?.type} at #${index}`,
      );
    }
    return tokens[index++].text!;
  };

  const subtitles: Subtitle[] = [];

  while (index < tokens.length) {
    if (peek().type !== "INDEX") {
      index++;
      continue;
    }

    const blockIndex = Number(eat("INDEX"));
    while (tokens[index]?.type === "NL") {
      index += 1;
    }

    const start = parseTimecode(eat("TIMECODE"));
    eat("ARROW");
    const end = parseTimecode(eat("TIMECODE"));

    const lines: string[] = [];

    while (index < tokens.length && tokens[index].type !== "INDEX") {
      if (tokens[index].type === "TEXT") {
        lines.push(tokens[index].text!);
      }
      index += 1;
    }

    subtitles.push({ index: blockIndex, start, end, text: lines.join("\n") });
  }

  return subtitles;
}

export function parseSrt(raw: string): Subtitle[] {
  return parseTokens(tokenize(raw));
}

export function toTimeCode(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new Error("ms must be a non-negative finite number");
  }

  const pad = (value: number, length = 2) =>
    String(value).padStart(length, "0");
  const total = Math.floor(ms);
  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(millis, 3)}`;
}

export function toSrt(subtitles: Subtitle[]): string {
  return subtitles
    .map(
      ({ index, start, end, text }) =>
        `${index}\n${toTimeCode(start)} --> ${toTimeCode(end)}\n${text}`,
    )
    .join("\n\n");
}

export function tidySubtitles(subtitles: Subtitle[]): Subtitle[] {
  return [...subtitles]
    .sort((a, b) => a.start - b.start)
    .map((subtitle, i) => ({ ...subtitle, index: i + 1 }));
}

export function shiftTime(subtitles: Subtitle[], seconds: number): Subtitle[] {
  const delta = Math.round(seconds * 1000);

  return subtitles.map((subtitle) => ({
    ...subtitle,
    start: Math.max(0, subtitle.start + delta),
    end: Math.max(0, subtitle.end + delta),
  }));
}
