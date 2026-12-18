import { describe, expect, it } from "vitest";
import { buildTableFromAutomaton } from "../../src/common/table.js";
import { END_SYMBOL, type Grammar } from "../../src/common/types.js";
import { g1, g2, g3, g4, g5, g6 } from "./fixtures.js";

describe("buildTableFromAutomaton", () => {
  it("builds shift, reduce, accept and GOTO entries for a conflict-free grammar", () => {
    const { grammar, automaton } = g1();
    const table = buildTableFromAutomaton(grammar, automaton);

    expect(table.states).toHaveLength(6);
    expect(table.conflicts).toEqual([]);
    expect(table.terminals).toEqual([END_SYMBOL, "a", "b", "c"]);
    expect(table.productions.map((production) => production.id)).toEqual([
      -1, 0, 1, 2,
    ]);

    expect(table.action[0]?.b).toEqual([{ kind: "shift", state: 3 }]);
    expect(table.action[0]?.c).toEqual([{ kind: "shift", state: 4 }]);
    expect(table.action[0]?.a).toBeUndefined();
    expect(table.action[0]?.[END_SYMBOL]).toBeUndefined();
    expect(table.action[1]?.[END_SYMBOL]).toEqual([{ kind: "accept" }]);
    expect(table.action[2]?.a).toEqual([{ kind: "shift", state: 5 }]);
    expect(table.action[3]?.a).toEqual([{ kind: "reduce", productionId: 1 }]);
    expect(table.action[3]?.b).toEqual([{ kind: "reduce", productionId: 1 }]);
    expect(table.action[3]?.c).toEqual([{ kind: "reduce", productionId: 1 }]);
    expect(table.action[3]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 1 },
    ]);
    expect(table.action[4]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 2 },
    ]);
    expect(table.action[5]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 0 },
    ]);
    expect(table.goto[0]?.S).toBe(1);
    expect(table.goto[0]?.A).toBe(2);
    expect(table.goto[0]?.b).toBeUndefined();
    expect(table.goto[2]?.a).toBeUndefined();
  });

  it("reduces an epsilon production on every terminal without creating a transition", () => {
    const { grammar, automaton } = g2();
    const table = buildTableFromAutomaton(grammar, automaton);

    expect(table.states).toHaveLength(4);
    expect(table.conflicts).toEqual([]);
    expect(table.goto[2]?.A).toBe(3);
    expect(table.action[2]?.a).toEqual([{ kind: "reduce", productionId: 1 }]);
    expect(table.action[2]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 1 },
    ]);
    expect(table.action[2]?.A).toBeUndefined();
    expect(table.action[3]?.a).toEqual([{ kind: "reduce", productionId: 0 }]);
    expect(table.action[3]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 0 },
    ]);
    expect(table.action[3]?.b).toBeUndefined();
  });

  it("fills reduce and accept for S -> epsilon", () => {
    const { table } = g3();

    expect(table.states).toHaveLength(2);
    expect(table.conflicts).toEqual([]);
    expect(table.action[0]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 0 },
    ]);
    expect(table.action[1]?.[END_SYMBOL]).toEqual([{ kind: "accept" }]);
    expect(table.goto[0]?.S).toBe(1);
  });

  it("records reduce/reduce conflicts and keeps every action in the cell", () => {
    const { table } = g4();

    expect(table.states).toHaveLength(5);
    expect(table.conflicts).toEqual([
      {
        state: 4,
        symbol: END_SYMBOL,
        kind: "reduce-reduce",
        actions: [
          { kind: "reduce", productionId: 2 },
          { kind: "reduce", productionId: 3 },
        ],
      },
      {
        state: 4,
        symbol: "a",
        kind: "reduce-reduce",
        actions: [
          { kind: "reduce", productionId: 2 },
          { kind: "reduce", productionId: 3 },
        ],
      },
    ]);
    expect(table.action[4]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 2 },
      { kind: "reduce", productionId: 3 },
    ]);
    expect(table.action[4]?.a).toEqual([
      { kind: "reduce", productionId: 2 },
      { kind: "reduce", productionId: 3 },
    ]);
  });

  it("records a shift/reduce conflict against an epsilon reduction", () => {
    const { table } = g5();

    expect(table.states).toHaveLength(5);
    expect(table.conflicts).toEqual([
      {
        state: 2,
        symbol: "b",
        kind: "shift-reduce",
        actions: [
          { kind: "shift", state: 4 },
          { kind: "reduce", productionId: 2 },
        ],
      },
    ]);
    expect(table.action[2]?.b).toEqual([
      { kind: "shift", state: 4 },
      { kind: "reduce", productionId: 2 },
    ]);
    expect(table.action[2]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 2 },
    ]);
  });

  it("rejects transitions whose symbol is not declared by the grammar", () => {
    const { grammar, automaton } = g1();

    expect(() =>
      buildTableFromAutomaton(grammar, {
        states: automaton.states,
        transitions: [
          ...automaton.transitions,
          { from: 0, symbol: "?", to: 1 },
        ],
      }),
    ).toThrow(
      /Transition symbol "\?" from state 0 is not declared in the grammar/,
    );
  });

  it("rejects two different targets for the same state and symbol", () => {
    const { grammar, automaton } = g1();

    expect(() =>
      buildTableFromAutomaton(grammar, {
        states: automaton.states,
        transitions: [
          ...automaton.transitions,
          { from: 0, symbol: "b", to: 4 },
        ],
      }),
    ).toThrow(/State 0 has multiple transition targets on symbol "b"/);
  });

  it("deduplicates an identical transition repeated in the input", () => {
    const { grammar, automaton } = g1();
    const table = buildTableFromAutomaton(grammar, {
      states: automaton.states,
      transitions: [...automaton.transitions, { from: 0, symbol: "b", to: 3 }],
    });

    expect(table.action[0]?.b).toEqual([{ kind: "shift", state: 3 }]);
    expect(table.conflicts).toEqual([]);
  });

  it("classifies accept together with reduce as an accept/reduce conflict", () => {
    const { table } = g6();

    expect(table.states).toHaveLength(3);
    expect(table.conflicts).toEqual([
      {
        state: 1,
        symbol: END_SYMBOL,
        kind: "accept-reduce",
        actions: [{ kind: "reduce", productionId: 1 }, { kind: "accept" }],
      },
    ]);
    expect(table.action[1]?.[END_SYMBOL]).toEqual([
      { kind: "reduce", productionId: 1 },
      { kind: "accept" },
    ]);
    expect(table.action[1]?.a).toEqual([{ kind: "reduce", productionId: 1 }]);
  });

  it("rejects duplicate state ids", () => {
    const { grammar, automaton } = g1();

    expect(() =>
      buildTableFromAutomaton(grammar, {
        states: [...automaton.states, { id: 0, items: new Set<number>() }],
        transitions: automaton.transitions,
      }),
    ).toThrow(/Duplicate state id 0/);
  });

  it("rejects an item id missing from the grammar", () => {
    const { grammar } = g1();

    expect(() =>
      buildTableFromAutomaton(grammar, {
        states: [{ id: 0, items: new Set([9999]) }],
        transitions: [],
      }),
    ).toThrow(/State 0 references nonexistent item 9999/);
  });

  it("rejects an item that references a missing production", () => {
    const base = g1().grammar;
    const missingItemId = 999;
    const grammar: Grammar = {
      ...base,
      items: [
        ...base.items,
        { id: missingItemId, productionId: 99, dotIndex: 0 },
      ],
    };

    expect(() =>
      buildTableFromAutomaton(grammar, {
        states: [{ id: 0, items: new Set([missingItemId]) }],
        transitions: [],
      }),
    ).toThrow(/Item 999 references nonexistent production 99/);
  });

  it("rejects an item whose dot position is past the production right side", () => {
    const base = g1().grammar;
    const badItemId = 998;
    const grammar: Grammar = {
      ...base,
      items: [...base.items, { id: badItemId, productionId: 0, dotIndex: 3 }],
    };

    expect(() =>
      buildTableFromAutomaton(grammar, {
        states: [{ id: 0, items: new Set([badItemId]) }],
        transitions: [],
      }),
    ).toThrow(
      /Dot position 3 of item 998 exceeds the right-hand side length of production 0/,
    );
  });
});
