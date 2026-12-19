import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildAutomaton,
  buildStates,
  buildTransitions,
  processLut,
} from "../../src/common/lr.js";
import { buildTableFromAutomaton } from "../../src/common/table.js";
import {
  END_SYMBOL,
  START_SYMBOL,
  type Grammar,
  type RawGrammar,
  parseRawGrammar,
} from "../../src/common/types.js";

const sampleRaw = JSON.parse(
  readFileSync(new URL("../../samples/grammar.json", import.meta.url), "utf-8"),
) as RawGrammar;

const sampleGrammar = parseRawGrammar(sampleRaw);

function itemIdOf(
  grammar: Grammar,
  productionId: number,
  dotIndex: number,
): number {
  const item = grammar.items.find(
    (candidate) =>
      candidate.productionId === productionId &&
      candidate.dotIndex === dotIndex,
  );
  if (!item) {
    throw new Error(`Item ${productionId}#${dotIndex} not found`);
  }
  return item.id;
}

function stateItemsAsTuples(
  grammar: Grammar,
  state: Set<number>,
): [number, number][] {
  const lut = processLut(grammar);
  return [...state]
    .map((id) => lut.itemById[id]!)
    .map((item) => [item.productionId, item.dotIndex] as [number, number])
    .sort((left, right) =>
      left[0] !== right[0] ? left[0] - right[0] : left[1] - right[1],
    );
}

function transitionsOf(grammar: Grammar): Map<string, string> {
  const lut = processLut(grammar);
  const map = new Map<string, string>();
  for (const { from, symbol, to } of buildTransitions(grammar, lut)) {
    map.set(`${from}|${symbol}`, `${to}`);
  }
  return map;
}

describe("lr.ts canonical collection (B)", () => {
  it("builds the 12-state canonical collection for the sample grammar", () => {
    const lut = processLut(sampleGrammar);
    const states = buildStates(sampleGrammar, lut);

    expect(states).toHaveLength(12);
    expect(states.map((state) => state.id)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);

    // I0: closure of [__start__ -> . E] holds all 7 dot-0 items.
    const i0 = new Set([
      itemIdOf(sampleGrammar, -1, 0),
      itemIdOf(sampleGrammar, 0, 0),
      itemIdOf(sampleGrammar, 1, 0),
      itemIdOf(sampleGrammar, 2, 0),
      itemIdOf(sampleGrammar, 3, 0),
      itemIdOf(sampleGrammar, 4, 0),
      itemIdOf(sampleGrammar, 5, 0),
    ]);
    expect([...states[0]!.items].sort()).toEqual([...i0].sort());

    // I1: __start__ -> E . (complete, accept) and E -> E . + T.
    expect(stateItemsAsTuples(sampleGrammar, states[1]!.items)).toEqual([
      [-1, 1],
      [0, 1],
    ]);

    // I2: E -> T . (complete) and T -> T . * F - later a shift/reduce conflict.
    expect(stateItemsAsTuples(sampleGrammar, states[2]!.items)).toEqual([
      [1, 1],
      [2, 1],
    ]);

    // I9: E -> E + T . (complete) and T -> T . * F.
    expect(stateItemsAsTuples(sampleGrammar, states[9]!.items)).toEqual([
      [0, 3],
      [2, 1],
    ]);
  });

  it("records the 22 transitions of the canonical automaton", () => {
    const map = transitionsOf(sampleGrammar);
    expect(map.size).toBe(22);

    expect(map.get("0|E")).toBe("1");
    expect(map.get("0|T")).toBe("2");
    expect(map.get("0|F")).toBe("3");
    expect(map.get("0|(")).toBe("4");
    expect(map.get("0|id")).toBe("5");
    expect(map.get("1|+")).toBe("6");
    expect(map.get("2|*")).toBe("7");
    expect(map.get("4|E")).toBe("8");
    expect(map.get("4|T")).toBe("2");
    expect(map.get("4|F")).toBe("3");
    expect(map.get("4|(")).toBe("4");
    expect(map.get("4|id")).toBe("5");
    expect(map.get("6|T")).toBe("9");
    expect(map.get("6|F")).toBe("3");
    expect(map.get("6|(")).toBe("4");
    expect(map.get("6|id")).toBe("5");
    expect(map.get("7|F")).toBe("10");
    expect(map.get("7|(")).toBe("4");
    expect(map.get("7|id")).toBe("5");
    expect(map.get("8|+")).toBe("6");
    expect(map.get("8|)")).toBe("11");
    expect(map.get("9|*")).toBe("7");
  });

  it("treats epsilon (right: []) as a completed item with no expansion", () => {
    const grammar = parseRawGrammar({
      terminals: ["a"],
      nonterminals: ["S", "A"],
      start: "S",
      productions: [
        { left: "S", right: ["a", "A"] },
        { left: "A", right: [] },
      ],
    });
    const lut = processLut(grammar);
    const states = buildStates(grammar, lut);
    const map = transitionsOf(grammar);

    // I0={[__start__.S], [S.aA]}, I1={[__start__.S.]}, I2={[S.a.A],[A.]},
    // I3={[S.aA.]}: epsilon A is never expanded in the closure, and the
    // completed epsilon item emits no outgoing edge.
    expect(states).toHaveLength(4);
    expect(stateItemsAsTuples(grammar, states[1]!.items)).toEqual([[-1, 1]]);
    expect(stateItemsAsTuples(grammar, states[2]!.items)).toEqual([
      [0, 1],
      [1, 0],
    ]);
    expect(stateItemsAsTuples(grammar, states[3]!.items)).toEqual([[0, 2]]);
    // 3 edges total; the epsilon item itself must not create one.
    expect(map.size).toBe(3);
    expect(map.get("0|S")).toBe("1");
    expect(map.get("0|a")).toBe("2");
    expect(map.get("2|A")).toBe("3");
    expect(map.has("2|a")).toBe(false);
  });

  it("feeds C's table builder: accept only on __end__, conflicts kept", () => {
    const table = buildTableFromAutomaton(
      sampleGrammar,
      buildAutomaton(sampleGrammar),
    );

    expect(table.states).toHaveLength(12);
    expect(table.action[1]?.[END_SYMBOL]).toEqual([{ kind: "accept" }]);
    // The accept of the augmented production must not leak to other columns.
    expect(table.action[1]?.["+"]).toEqual([{ kind: "shift", state: 6 }]);

    // Exactly the two textbook shift/reduce conflicts on "*".
    expect(table.conflicts).toHaveLength(2);
    expect(
      table.conflicts.map((c) => `${c.state}|${c.symbol}|${c.kind}`),
    ).toEqual(["2|*|shift-reduce", "9|*|shift-reduce"]);
    expect(table.action[2]?.["*"]).toEqual([
      { kind: "shift", state: 7 },
      { kind: "reduce", productionId: 1 },
    ]);
    expect(table.action[9]?.["*"]).toEqual([
      { kind: "shift", state: 7 },
      { kind: "reduce", productionId: 0 },
    ]);
  });

  it("SELF-CHECK dump: prints the canonical collection for screenshots", () => {
    const lut = processLut(sampleGrammar);
    const states = buildStates(sampleGrammar, lut);
    const transitions = buildTransitions(sampleGrammar, lut);

    const formatItem = (itemId: number): string => {
      const item = lut.itemById[itemId]!;
      const production = lut.productionById[item.productionId]!;
      const right = production.right;
      if (right.length === 0) {
        return `${production.left} → ε·`;
      }
      const before = right.slice(0, item.dotIndex).join(" ");
      const after = right.slice(item.dotIndex).join(" ");
      return `${production.left} → ${before}·${after}`;
    };

    const lines: string[] = [];
    lines.push("=== LR(0) 自查 (samples/grammar.json, 表达式文法) ===");
    lines.push(`状态数: ${states.length}, 转移数: ${transitions.length}`);
    lines.push(`增广产生式: ${START_SYMBOL} → E (产生式编号 -1)`);
    lines.push("");
    for (const state of states) {
      const items = [...state.items]
        .map((id) => lut.itemById[id]!)
        .sort(
          (left, right) =>
            left.productionId - right.productionId ||
            left.dotIndex - right.dotIndex,
        )
        .map((item) => formatItem(item.id));
      lines.push(`I${state.id} (${items.length} 项):`);
      for (const text of items) {
        lines.push(`    ${text}`);
      }
    }
    lines.push("");
    lines.push("转移表 (state --symbol--> state):");
    for (const { from, symbol, to } of transitions) {
      lines.push(`    I${from} --${symbol}--> I${to}`);
    }
    console.log(lines.join("\n"));

    expect(states).toHaveLength(12);
    expect(transitions).toHaveLength(22);
  });
});
