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
    throw new Error(`Field "${field}" must be an array of strings`);
  }

  const symbols: string[] = [];
  const seen = new Set<string>();
  for (const [index, symbol] of value.entries()) {
    if (typeof symbol !== "string" || symbol.length === 0) {
      throw new Error(
        `Item ${index + 1} of field "${field}" must be a non-empty string`,
      );
    }
    if (RESERVED_SYMBOLS.has(symbol)) {
      throw new Error(
        `Symbol "${symbol}" is reserved and cannot appear in field "${field}"`,
      );
    }
    if (seen.has(symbol)) {
      throw new Error(
        `Symbol "${symbol}" appears more than once in field "${field}"`,
      );
    }
    seen.add(symbol);
    symbols.push(symbol);
  }

  return symbols;
}

function readProduction(value: unknown, index: number): RawProduction {
  if (!isRecord(value)) {
    throw new Error(`Production ${index + 1} must be an object`);
  }
  if (typeof value.left !== "string" || value.left.length === 0) {
    throw new Error(
      `Production ${index + 1} must have a non-empty string "left"`,
    );
  }
  if (!Array.isArray(value.right)) {
    throw new Error(`Production ${index + 1} must have a "right" string array`);
  }

  const right: string[] = [];
  for (const [symbolIndex, symbol] of value.right.entries()) {
    if (typeof symbol !== "string" || symbol.length === 0) {
      throw new Error(
        `Item ${symbolIndex + 1} of "right" in production ${index + 1} must be a non-empty string`,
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
    throw new Error(`JSON parse failed: ${detail}`, { cause: error });
  }

  if (!isRecord(data)) {
    throw new Error("The grammar file must be a JSON object");
  }

  const terminals = readSymbolArray(data.terminals, "terminals");
  const nonterminals = readSymbolArray(data.nonterminals, "nonterminals");

  const terminalSet = new Set(terminals);
  for (const nonterminal of nonterminals) {
    if (terminalSet.has(nonterminal)) {
      throw new Error(
        `Symbol "${nonterminal}" cannot be both a terminal and a nonterminal`,
      );
    }
  }

  if (typeof data.start !== "string" || data.start.length === 0) {
    throw new Error('Field "start" must be a non-empty string');
  }
  const start = data.start;
  if (!nonterminals.includes(start)) {
    throw new Error(`Start symbol "${start}" is not in the nonterminals list`);
  }

  if (!Array.isArray(data.productions)) {
    throw new Error('Field "productions" must be an array');
  }
  if (data.productions.length === 0) {
    throw new Error("At least one production is required");
  }

  const nonterminalSet = new Set(nonterminals);
  const declaredSymbols = new Set([...terminals, ...nonterminals]);

  const productions = data.productions.map((production, index) => {
    const parsed = readProduction(production, index);
    if (!nonterminalSet.has(parsed.left)) {
      throw new Error(
        `Left side "${parsed.left}" of production ${index + 1} is not a declared nonterminal`,
      );
    }
    for (const symbol of parsed.right) {
      if (!declaredSymbols.has(symbol)) {
        throw new Error(
          `Symbol "${symbol}" on the right side of production ${index + 1} is not declared as a terminal or nonterminal`,
        );
      }
    }
    return parsed;
  });

  return { terminals, nonterminals, start, productions };
}
