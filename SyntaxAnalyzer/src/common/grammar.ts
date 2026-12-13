import {
  END_SYMBOL,
  EPSILON_SYMBOL,
  START_SYMBOL,
  type RawGrammar,
} from "@/common/types";

interface RawProduction {
  left: string;
  right: string[];
}

const RESERVED_SYMBOLS = new Set<string>([
  START_SYMBOL,
  END_SYMBOL,
  EPSILON_SYMBOL,
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readSymbolArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value)) {
    throw new Error(`字段 "${field}" 必须是字符串数组`);
  }

  const symbols: string[] = [];
  const seen = new Set<string>();
  for (const [index, symbol] of value.entries()) {
    if (typeof symbol !== "string" || symbol.length === 0) {
      throw new Error(`字段 "${field}" 的第 ${index + 1} 项必须是非空字符串`);
    }
    if (RESERVED_SYMBOLS.has(symbol)) {
      throw new Error(`符号 "${symbol}" 是保留符号，不能出现在 "${field}" 中`);
    }
    if (seen.has(symbol)) {
      throw new Error(`字段 "${field}" 中的符号 "${symbol}" 重复出现`);
    }
    seen.add(symbol);
    symbols.push(symbol);
  }

  return symbols;
}

function readProduction(value: unknown, index: number): RawProduction {
  if (!isRecord(value)) {
    throw new Error(`第 ${index + 1} 条产生式必须是对象`);
  }
  if (typeof value.left !== "string" || value.left.length === 0) {
    throw new Error(`第 ${index + 1} 条产生式的 "left" 必须是非空字符串`);
  }
  if (!Array.isArray(value.right)) {
    throw new Error(`第 ${index + 1} 条产生式的 "right" 必须是字符串数组`);
  }

  const right: string[] = [];
  for (const [symbolIndex, symbol] of value.right.entries()) {
    if (typeof symbol !== "string" || symbol.length === 0) {
      throw new Error(
        `第 ${index + 1} 条产生式的 "right" 第 ${symbolIndex + 1} 项必须是非空字符串`,
      );
    }
    right.push(symbol);
  }

  return { left: value.left, right };
}

export function parseGrammarJson(text: string): RawGrammar {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`JSON 解析失败：${detail}`, { cause: error });
  }

  if (!isRecord(data)) {
    throw new Error("语法文件必须是一个 JSON 对象");
  }

  const terminals = readSymbolArray(data.terminals, "terminals");
  const nonterminals = readSymbolArray(data.nonterminals, "nonterminals");

  const terminalSet = new Set(terminals);
  for (const nonterminal of nonterminals) {
    if (terminalSet.has(nonterminal)) {
      throw new Error(`符号 "${nonterminal}" 不能同时是终结符和非终结符`);
    }
  }

  if (typeof data.start !== "string" || data.start.length === 0) {
    throw new Error('字段 "start" 必须是非空字符串');
  }
  const start = data.start;
  if (!nonterminals.includes(start)) {
    throw new Error(`起始符号 "${start}" 不在非终结符列表中`);
  }

  if (!Array.isArray(data.productions)) {
    throw new Error('字段 "productions" 必须是数组');
  }
  if (data.productions.length === 0) {
    throw new Error("至少需要一条产生式");
  }

  const nonterminalSet = new Set(nonterminals);
  const declaredSymbols = new Set([...terminals, ...nonterminals]);

  const productions = data.productions.map((production, index) => {
    const parsed = readProduction(production, index);
    if (!nonterminalSet.has(parsed.left)) {
      throw new Error(
        `第 ${index + 1} 条产生式的左部 "${parsed.left}" 不是已声明的非终结符`,
      );
    }
    for (const symbol of parsed.right) {
      if (!declaredSymbols.has(symbol)) {
        throw new Error(
          `第 ${index + 1} 条产生式的右部符号 "${symbol}" 未在终结符或非终结符中声明`,
        );
      }
    }
    return parsed;
  });

  return { terminals, nonterminals, start, productions };
}
