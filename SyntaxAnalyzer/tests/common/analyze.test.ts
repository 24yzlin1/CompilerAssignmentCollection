import { describe, expect, it } from "vitest";
import { analyze } from "../../src/common/analyze.js";
import { END_SYMBOL, type AnalysisTable } from "../../src/common/types.js";
import { g1, g2, g3, g4, g5, g6 } from "./fixtures.js";

function tableWith(overrides: Partial<AnalysisTable>): AnalysisTable {
  return {
    states: [{ id: 0, items: new Set<number>() }],
    terminals: [END_SYMBOL],
    productions: [],
    action: {},
    goto: {},
    conflicts: [],
    ...overrides,
  };
}

describe("analyze", () => {
  it("accepts c a and records every stack snapshot and action", () => {
    const { table } = g1();
    const result = analyze(table, ["c", "a"]);

    expect(result.accepted).toBe(true);
    expect(result.error).toBeNull();
    expect(result.steps).toEqual([
      {
        step: 1,
        stateStack: [0],
        symbolStack: [],
        currentInput: "c",
        remainingInput: ["c", "a", END_SYMBOL],
        action: { kind: "shift", state: 4 },
        accepted: false,
      },
      {
        step: 2,
        stateStack: [0, 4],
        symbolStack: ["c"],
        currentInput: "a",
        remainingInput: ["a", END_SYMBOL],
        action: { kind: "reduce", productionId: 2 },
        productionId: 2,
        accepted: false,
      },
      {
        step: 3,
        stateStack: [0, 2],
        symbolStack: ["A"],
        currentInput: "a",
        remainingInput: ["a", END_SYMBOL],
        action: { kind: "shift", state: 5 },
        accepted: false,
      },
      {
        step: 4,
        stateStack: [0, 2, 5],
        symbolStack: ["A", "a"],
        currentInput: END_SYMBOL,
        remainingInput: [END_SYMBOL],
        action: { kind: "reduce", productionId: 0 },
        productionId: 0,
        accepted: false,
      },
      {
        step: 5,
        stateStack: [0, 1],
        symbolStack: ["S"],
        currentInput: END_SYMBOL,
        remainingInput: [END_SYMBOL],
        action: { kind: "accept" },
        accepted: true,
      },
    ]);
  });

  it("accepts b through a single-token reduction and GOTO", () => {
    const result = analyze(g1().table, ["b"]);

    expect(result.accepted).toBe(true);
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "shift",
      "reduce",
      "accept",
    ]);
    expect(result.steps[1]?.productionId).toBe(1);
    expect(result.steps[2]?.stateStack).toEqual([0, 1]);
    expect(result.steps[2]?.symbolStack).toEqual(["S"]);
  });

  it("rejects an unexpected terminal with its position and expected tokens", () => {
    const result = analyze(g1().table, ["a"]);

    expect(result.accepted).toBe(false);
    expect(result.error).toEqual({
      kind: "table-entry",
      position: 0,
      token: "a",
      expected: ["b", "c"],
      message: '分析表在状态 0 读到符号 "a" 时没有可用动作',
    });
    expect(result.steps).toHaveLength(1);
    expect(result.steps[0]).toMatchObject({
      step: 1,
      stateStack: [0],
      symbolStack: [],
      currentInput: "a",
      remainingInput: ["a", END_SYMBOL],
      action: { kind: "error" },
      accepted: false,
    });
  });

  it("rejects a token outside the terminal set as illegal-token", () => {
    const result = analyze(g1().table, ["x"]);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "illegal-token",
      position: 0,
      token: "x",
      expected: ["b", "c"],
    });
    expect(result.error?.message).toContain('第 1 个输入符号 "x"');
    expect(result.steps[0]?.action).toEqual({ kind: "error" });
  });

  it("rejects a caller-supplied __end__ token", () => {
    const result = analyze(g1().table, ["c", END_SYMBOL]);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "illegal-token",
      position: 1,
      token: END_SYMBOL,
    });
    expect(result.error?.message).toContain("分析器会自动补全");
  });

  it("reduces epsilon without popping symbols and then accepts a", () => {
    const result = analyze(g2().table, ["a"]);

    expect(result.accepted).toBe(true);
    expect(result.error).toBeNull();
    expect(result.steps).toHaveLength(4);
    expect(
      result.steps.map((step) => ({
        stateStack: step.stateStack,
        symbolStack: step.symbolStack,
        currentInput: step.currentInput,
        action: step.action,
        productionId: step.productionId,
        accepted: step.accepted,
      })),
    ).toEqual([
      {
        stateStack: [0],
        symbolStack: [],
        currentInput: "a",
        action: { kind: "shift", state: 2 },
        productionId: undefined,
        accepted: false,
      },
      {
        stateStack: [0, 2],
        symbolStack: ["a"],
        currentInput: END_SYMBOL,
        action: { kind: "reduce", productionId: 1 },
        productionId: 1,
        accepted: false,
      },
      {
        stateStack: [0, 2, 3],
        symbolStack: ["a", "A"],
        currentInput: END_SYMBOL,
        action: { kind: "reduce", productionId: 0 },
        productionId: 0,
        accepted: false,
      },
      {
        stateStack: [0, 1],
        symbolStack: ["S"],
        currentInput: END_SYMBOL,
        action: { kind: "accept" },
        productionId: undefined,
        accepted: true,
      },
    ]);
  });

  it("rejects the empty token sequence when the grammar requires a", () => {
    const result = analyze(g2().table, []);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "table-entry",
      position: 0,
      token: END_SYMBOL,
      expected: ["a"],
    });
  });

  it("rejects a trailing token after a completed sentence", () => {
    const result = analyze(g2().table, ["a", "a"]);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "table-entry",
      position: 1,
      token: "a",
      expected: [END_SYMBOL],
    });
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "shift",
      "reduce",
      "reduce",
      "error",
    ]);
  });

  it("accepts the empty token sequence through S -> epsilon", () => {
    const result = analyze(g3().table, []);

    expect(result.accepted).toBe(true);
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "reduce",
      "accept",
    ]);
    expect(result.steps[0]?.productionId).toBe(0);
    expect(result.steps[0]?.stateStack).toEqual([0]);
    expect(result.steps[1]?.stateStack).toEqual([0, 1]);
    expect(result.steps[1]?.symbolStack).toEqual(["S"]);
  });

  it("rejects a reduce/reduce cell as a conflict instead of picking an action", () => {
    const result = analyze(g4().table, ["a"]);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "conflict",
      position: 1,
      token: END_SYMBOL,
      expected: [END_SYMBOL, "a"],
    });
    expect(result.error?.message).toContain("状态 4");
    expect(result.error?.message).toContain("r2, r3");
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "shift",
      "error",
    ]);
  });

  it("rejects a shift/reduce cell as a conflict instead of shifting by default", () => {
    const result = analyze(g5().table, ["a", "b"]);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "conflict",
      position: 1,
      token: "b",
    });
    expect(result.error?.message).toContain("s4, r2");
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "shift",
      "error",
    ]);
  });

  it("rejects an accept/reduce cell as a conflict", () => {
    const result = analyze(g6().table, []);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "conflict",
      position: 0,
      token: END_SYMBOL,
      expected: [END_SYMBOL, "a"],
    });
    expect(result.error?.message).toContain("状态 1");
    expect(result.error?.message).toContain("r1, acc");
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "reduce",
      "error",
    ]);
    expect(result.steps[0]?.productionId).toBe(2);
  });

  it("deduplicates identical actions in one cell before deciding acceptance", () => {
    const table = tableWith({
      states: [
        { id: 0, items: new Set<number>() },
        { id: 1, items: new Set<number>() },
      ],
      productions: [{ id: 0, left: "S", right: [] }],
      action: {
        0: {
          [END_SYMBOL]: [
            { kind: "reduce", productionId: 0 },
            { kind: "reduce", productionId: 0 },
          ],
        },
        1: {
          [END_SYMBOL]: [{ kind: "accept" }, { kind: "accept" }],
        },
      },
      goto: { 0: { S: 1 } },
    });
    const result = analyze(table, []);

    expect(result.accepted).toBe(true);
    expect(result.steps.map((step) => step.action.kind)).toEqual([
      "reduce",
      "accept",
    ]);
  });

  it("treats an explicit error cell as a table-entry failure", () => {
    const table = tableWith({
      states: [
        { id: 0, items: new Set<number>() },
        { id: 1, items: new Set<number>() },
      ],
      terminals: [END_SYMBOL, "a", "b"],
      action: {
        0: {
          a: [{ kind: "error" }],
          b: [{ kind: "shift", state: 1 }],
        },
      },
    });
    const result = analyze(table, ["a"]);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "table-entry",
      position: 0,
      token: "a",
      expected: ["b"],
    });
    expect(result.error?.message).toContain("为错误项");
  });

  it("reports stack underflow with the production id", () => {
    const table = tableWith({
      productions: [{ id: 0, left: "A", right: ["a", "b"] }],
      action: {
        0: { [END_SYMBOL]: [{ kind: "reduce", productionId: 0 }] },
      },
      goto: { 0: { A: 0 } },
    });
    const result = analyze(table, []);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "stack-underflow",
      position: 0,
      token: END_SYMBOL,
      expected: [END_SYMBOL],
    });
    expect(result.error?.message).toContain("产生式 0");
    expect(result.error?.message).toContain("状态栈深度为 0");
    expect(result.steps).toHaveLength(1);
    expect(result.steps[0]?.action).toEqual({ kind: "error" });
  });

  it("reports a missing GOTO entry as a table-entry failure", () => {
    const table = tableWith({
      productions: [{ id: 0, left: "A", right: [] }],
      action: {
        0: { [END_SYMBOL]: [{ kind: "reduce", productionId: 0 }] },
      },
    });
    const result = analyze(table, []);

    expect(result.error).toMatchObject({
      kind: "table-entry",
      position: 0,
      token: END_SYMBOL,
    });
    expect(result.error?.message).toContain("缺少 GOTO 表项");
    expect(result.error?.message).toContain("产生式 0");
  });

  it("reports a missing production as a table-entry failure", () => {
    const table = tableWith({
      action: {
        0: { [END_SYMBOL]: [{ kind: "reduce", productionId: 7 }] },
      },
    });
    const result = analyze(table, []);

    expect(result.error).toMatchObject({
      kind: "table-entry",
      position: 0,
      token: END_SYMBOL,
    });
    expect(result.error?.message).toContain("不存在的产生式 7");
  });

  it("stops a cyclic epsilon reduction with step-limit", () => {
    const table = tableWith({
      productions: [{ id: 0, left: "A", right: [] }],
      action: {
        0: { [END_SYMBOL]: [{ kind: "reduce", productionId: 0 }] },
      },
      goto: { 0: { A: 0 } },
    });
    const result = analyze(table, []);

    expect(result.accepted).toBe(false);
    expect(result.error).toMatchObject({
      kind: "step-limit",
      position: 0,
      token: END_SYMBOL,
    });
    expect(result.error?.message).toContain("循环归约");
    expect(result.steps.length).toBeGreaterThan(1000);
    expect(result.steps[result.steps.length - 1]?.action).toEqual({
      kind: "error",
    });
  });
});
