import {
  parseRawGrammar,
  type Grammar,
  type ItemSet,
  type LR0Automaton,
  type LR0Transition,
  type RawGrammar,
} from "../../src/common/types.js";
import { buildTableFromAutomaton } from "../../src/common/table.js";

type ItemPosition = [productionId: number, dotIndex: number];

function itemId(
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
    throw new Error(`fixture item ${productionId}#${dotIndex} not found`);
  }
  return item.id;
}

function makeState(
  grammar: Grammar,
  id: number,
  positions: ItemPosition[],
): ItemSet {
  return {
    id,
    items: new Set(
      positions.map(([productionId, dotIndex]) =>
        itemId(grammar, productionId, dotIndex),
      ),
    ),
  };
}

function makeTransition(
  from: number,
  symbol: string,
  to: number,
): LR0Transition {
  return { from, symbol, to };
}

function assemble(
  raw: RawGrammar,
  statePositions: ItemPosition[][],
  transitions: LR0Transition[],
) {
  const grammar = parseRawGrammar(raw);
  const automaton: LR0Automaton = {
    states: statePositions.map((positions, id) =>
      makeState(grammar, id, positions),
    ),
    transitions,
  };
  return {
    grammar,
    automaton,
    table: buildTableFromAutomaton(grammar, automaton),
  };
}

// S -> A a | b, A -> c. Conflict-free; exercises shift, reduce and GOTO.
export function g1() {
  const raw: RawGrammar = {
    terminals: ["a", "b", "c"],
    nonterminals: ["S", "A"],
    start: "S",
    productions: [
      { left: "S", right: ["A", "a"] },
      { left: "S", right: ["b"] },
      { left: "A", right: ["c"] },
    ],
  };
  return assemble(
    raw,
    [
      [
        [-1, 0],
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      [[-1, 1]],
      [[0, 1]],
      [[1, 1]],
      [[2, 1]],
      [[0, 2]],
    ],
    [
      makeTransition(0, "S", 1),
      makeTransition(0, "A", 2),
      makeTransition(0, "b", 3),
      makeTransition(0, "c", 4),
      makeTransition(2, "a", 5),
    ],
  );
}

// S -> a A, A -> epsilon. The only epsilon production is grammar id 1.
export function g2() {
  const raw: RawGrammar = {
    terminals: ["a"],
    nonterminals: ["S", "A"],
    start: "S",
    productions: [
      { left: "S", right: ["a", "A"] },
      { left: "A", right: [] },
    ],
  };
  return assemble(
    raw,
    [
      [
        [-1, 0],
        [0, 0],
      ],
      [[-1, 1]],
      [
        [0, 1],
        [1, 0],
      ],
      [[0, 2]],
    ],
    [
      makeTransition(0, "S", 1),
      makeTransition(0, "a", 2),
      makeTransition(2, "A", 3),
    ],
  );
}

// S -> epsilon. Accepts the empty token sequence after one epsilon reduction.
export function g3() {
  const raw: RawGrammar = {
    terminals: [],
    nonterminals: ["S"],
    start: "S",
    productions: [{ left: "S", right: [] }],
  };
  return assemble(
    raw,
    [
      [
        [-1, 0],
        [0, 0],
      ],
      [[-1, 1]],
    ],
    [makeTransition(0, "S", 1)],
  );
}

// S -> A | B, A -> a, B -> a. State 4 has a reduce/reduce conflict.
export function g4() {
  const raw: RawGrammar = {
    terminals: ["a"],
    nonterminals: ["S", "A", "B"],
    start: "S",
    productions: [
      { left: "S", right: ["A"] },
      { left: "S", right: ["B"] },
      { left: "A", right: ["a"] },
      { left: "B", right: ["a"] },
    ],
  };
  return assemble(
    raw,
    [
      [
        [-1, 0],
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
      ],
      [[-1, 1]],
      [[0, 1]],
      [[1, 1]],
      [
        [2, 1],
        [3, 1],
      ],
    ],
    [
      makeTransition(0, "S", 1),
      makeTransition(0, "A", 2),
      makeTransition(0, "B", 3),
      makeTransition(0, "a", 4),
    ],
  );
}

// S -> a A, A -> b | epsilon. State 2 has a shift/reduce conflict on b
// between shifting b and reducing A -> epsilon (grammar id 2).
export function g5() {
  const raw: RawGrammar = {
    terminals: ["a", "b"],
    nonterminals: ["S", "A"],
    start: "S",
    productions: [
      { left: "S", right: ["a", "A"] },
      { left: "A", right: ["b"] },
      { left: "A", right: [] },
    ],
  };
  return assemble(
    raw,
    [
      [
        [-1, 0],
        [0, 0],
      ],
      [[-1, 1]],
      [
        [0, 1],
        [1, 0],
        [2, 0],
      ],
      [[0, 2]],
      [[1, 1]],
    ],
    [
      makeTransition(0, "S", 1),
      makeTransition(0, "a", 2),
      makeTransition(2, "A", 3),
      makeTransition(2, "b", 4),
    ],
  );
}

// S -> A | epsilon, A -> S. State 1 has accept on __end__ together with
// reducing A -> S (grammar id 1), producing an accept/reduce conflict.
export function g6() {
  const raw: RawGrammar = {
    terminals: ["a"],
    nonterminals: ["S", "A"],
    start: "S",
    productions: [
      { left: "S", right: ["A"] },
      { left: "A", right: ["S"] },
      { left: "S", right: [] },
    ],
  };
  return assemble(
    raw,
    [
      [
        [-1, 0],
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      [
        [-1, 1],
        [1, 1],
      ],
      [[0, 1]],
    ],
    [makeTransition(0, "S", 1), makeTransition(0, "A", 2)],
  );
}
