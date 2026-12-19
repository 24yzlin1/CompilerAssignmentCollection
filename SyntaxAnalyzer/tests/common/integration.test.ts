import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyze } from "../../src/common/analyze.js";
import { buildAutomaton } from "../../src/common/lr.js";
import { getOverview } from "../../src/common/overview.js";
import {
  buildAnalysisTable,
  buildTableFromAutomaton,
} from "../../src/common/table.js";
import {
  END_SYMBOL,
  parseRawGrammar,
  type RawGrammar,
} from "../../src/common/types.js";

const sampleRaw = JSON.parse(
  readFileSync(new URL("../../samples/grammar.json", import.meta.url), "utf-8"),
) as RawGrammar;
const sampleGrammar = parseRawGrammar(sampleRaw);

describe("C integration with the real LR(0) automaton", () => {
  it("buildAnalysisTable(grammar) equals the explicit two-step composition", () => {
    const table = buildAnalysisTable(sampleGrammar);
    const direct = buildTableFromAutomaton(
      sampleGrammar,
      buildAutomaton(sampleGrammar),
    );

    expect(table).toEqual(direct);
    expect(table.states).toHaveLength(12);
  });

  it("summarizes the sample grammar with 12 states and 2 conflicts", () => {
    const table = buildAnalysisTable(sampleGrammar);

    expect(getOverview(sampleGrammar, table)).toEqual({
      terminalCount: 5,
      nonterminalCount: 3,
      productionCount: 6,
      stateCount: 12,
      conflictCount: 2,
      epsilonProductions: [],
    });
  });

  it("keeps both shift/reduce conflicts visible in the sample table", () => {
    const table = buildAnalysisTable(sampleGrammar);

    expect(table.conflicts).toEqual([
      {
        state: 2,
        symbol: "*",
        kind: "shift-reduce",
        actions: [
          { kind: "shift", state: 7 },
          { kind: "reduce", productionId: 1 },
        ],
      },
      {
        state: 9,
        symbol: "*",
        kind: "shift-reduce",
        actions: [
          { kind: "shift", state: 7 },
          { kind: "reduce", productionId: 0 },
        ],
      },
    ]);
    expect(table.action[2]?.["*"]).toEqual([
      { kind: "shift", state: 7 },
      { kind: "reduce", productionId: 1 },
    ]);
    expect(table.action[9]?.["*"]).toEqual([
      { kind: "shift", state: 7 },
      { kind: "reduce", productionId: 0 },
    ]);
    expect(table.action[1]?.[END_SYMBOL]).toEqual([{ kind: "accept" }]);
    expect(table.action[1]?.["+"]).toEqual([{ kind: "shift", state: 6 }]);
  });

  it("accepts sample sentences that do not reach a conflicted cell", () => {
    const table = buildAnalysisTable(sampleGrammar);

    for (const tokens of [
      ["id"],
      ["id", "+", "id"],
      ["(", "id", "+", "id", ")"],
      ["(", "(", "id", ")", ")"],
    ]) {
      const result = analyze(table, tokens);
      expect(result.accepted, tokens.join(" ")).toBe(true);
      expect(result.error, tokens.join(" ")).toBeNull();
      expect(result.steps.at(-1)?.action).toEqual({ kind: "accept" });
      expect(result.steps.some((step) => step.action.kind === "shift")).toBe(
        true,
      );
      expect(result.steps.some((step) => step.action.kind === "reduce")).toBe(
        true,
      );
    }
  });

  it("rejects conflicted sentences at the exact state and lookahead", () => {
    const table = buildAnalysisTable(sampleGrammar);

    const first = analyze(table, ["id", "*", "id"]);
    expect(first.accepted).toBe(false);
    expect(first.error).toMatchObject({
      kind: "conflict",
      position: 1,
      token: "*",
    });
    expect(first.error?.message).toContain("状态 2");
    expect(first.error?.message).toContain("s7, r1");

    const second = analyze(table, ["id", "+", "id", "*", "id"]);
    expect(second.accepted).toBe(false);
    expect(second.error).toMatchObject({
      kind: "conflict",
      position: 3,
      token: "*",
    });
    expect(second.error?.message).toContain("状态 9");
    expect(second.error?.message).toContain("s7, r0");
  });

  it("reports real sample-table errors with position and expected tokens", () => {
    const table = buildAnalysisTable(sampleGrammar);

    expect(analyze(table, ["if"]).error).toMatchObject({
      kind: "illegal-token",
      position: 0,
      token: "if",
      expected: ["id", "("],
    });
    expect(analyze(table, ["id", "+"]).error).toMatchObject({
      kind: "table-entry",
      position: 2,
      token: END_SYMBOL,
      expected: ["id", "("],
    });
    expect(analyze(table, ["(", "id"]).error).toMatchObject({
      kind: "table-entry",
      position: 2,
      token: END_SYMBOL,
      expected: ["+", ")"],
    });
  });

  it("runs an epsilon grammar through automaton, table, overview and analyze", () => {
    const grammar = parseRawGrammar({
      terminals: ["a"],
      nonterminals: ["S", "A"],
      start: "S",
      productions: [
        { left: "S", right: ["a", "A"] },
        { left: "A", right: [] },
      ],
    });
    const table = buildAnalysisTable(grammar);
    const result = analyze(table, ["a"]);

    expect(table.conflicts).toEqual([]);
    expect(getOverview(grammar, table)).toEqual({
      terminalCount: 1,
      nonterminalCount: 2,
      productionCount: 2,
      stateCount: 4,
      conflictCount: 0,
      epsilonProductions: [{ id: 1, left: "A", text: "A → ε" }],
    });
    expect(result.accepted).toBe(true);
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "shift",
      "reduce",
      "reduce",
      "accept",
    ]);
    expect(result.steps[1]?.productionId).toBe(1);
    expect(result.steps[1]?.stateStack).toEqual([0, 2]);
    expect(result.steps[2]?.productionId).toBe(0);
    expect(result.steps[3]?.symbolStack).toEqual(["S"]);
  });

  it("accepts the empty token sequence through a real S -> epsilon automaton", () => {
    const grammar = parseRawGrammar({
      terminals: [],
      nonterminals: ["S"],
      start: "S",
      productions: [{ left: "S", right: [] }],
    });
    const table = buildAnalysisTable(grammar);
    const result = analyze(table, []);

    expect(table.conflicts).toEqual([]);
    expect(result.accepted).toBe(true);
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "reduce",
      "accept",
    ]);
    expect(result.steps[0]?.productionId).toBe(0);
    expect(result.steps[1]?.stateStack).toEqual([0, 1]);
  });
});
