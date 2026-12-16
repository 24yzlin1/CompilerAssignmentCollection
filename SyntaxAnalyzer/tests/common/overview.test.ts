import { describe, expect, it } from "vitest";
import { getOverview } from "../../src/common/overview.js";
import { g1, g2, g3, g4, g5 } from "./fixtures.js";

describe("getOverview", () => {
  it("counts user grammar data and excludes internal augmented entries", () => {
    const { grammar, table } = g1();

    expect(getOverview(grammar, table)).toEqual({
      terminalCount: 3,
      nonterminalCount: 2,
      productionCount: 3,
      stateCount: 6,
      conflictCount: 0,
      epsilonProductions: [],
    });
  });

  it("lists an epsilon production with its original production id", () => {
    const { grammar, table } = g2();

    expect(getOverview(grammar, table)).toEqual({
      terminalCount: 1,
      nonterminalCount: 2,
      productionCount: 2,
      stateCount: 4,
      conflictCount: 0,
      epsilonProductions: [{ id: 1, left: "A", text: "A → ε" }],
    });
  });

  it("counts the zero-terminal epsilon grammar without internal symbols", () => {
    const { grammar, table } = g3();

    expect(getOverview(grammar, table)).toEqual({
      terminalCount: 0,
      nonterminalCount: 1,
      productionCount: 1,
      stateCount: 2,
      conflictCount: 0,
      epsilonProductions: [{ id: 0, left: "S", text: "S → ε" }],
    });
  });

  it("reports the number of conflicted cells from the table", () => {
    const reduceReduce = g4();
    const shiftReduce = g5();

    expect(getOverview(reduceReduce.grammar, reduceReduce.table)).toMatchObject(
      {
        stateCount: 5,
        conflictCount: 2,
      },
    );
    expect(getOverview(shiftReduce.grammar, shiftReduce.table)).toEqual({
      terminalCount: 2,
      nonterminalCount: 2,
      productionCount: 3,
      stateCount: 5,
      conflictCount: 1,
      epsilonProductions: [{ id: 2, left: "A", text: "A → ε" }],
    });
  });
});
