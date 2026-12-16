export const START_SYMBOL = "__start__" as const;
export const END_SYMBOL = "__end__" as const;
export const EPSILON_SYMBOL = "__epsilon__" as const;

export interface RawGrammar {
  terminals: string[];
  nonterminals: string[];
  start: string;
  productions: { left: string; right: string[] }[];
}

export interface Grammar {
  terminals: Set<string>;
  nonterminals: Set<string>;
  start: string;
  productions: Production[];
  items: Item[];
}

export interface Production {
  id: number;
  left: string;
  right: string[];
}

export type Action =
  | { kind: "shift"; state: number }
  | { kind: "reduce"; productionId: number }
  | { kind: "accept" }
  | { kind: "error" };

export interface Item {
  id: number;
  productionId: number;
  dotIndex: number;
}

export interface ItemSet {
  id: number;
  items: Set<number>;
}

export type ConflictKind = "shift-reduce" | "reduce-reduce" | "accept-reduce";

export interface Conflict {
  state: number;
  symbol: string;
  kind: ConflictKind;
  actions: Action[];
}

export interface AnalysisTable {
  states: ItemSet[];
  // Includes the internal __end__ marker.
  terminals: string[];
  // Includes the augmented production with id -1.
  productions: Production[];
  // action[state][symbol]; every conflicting action is kept in the cell.
  action: Record<number, Record<string, Action[]>>;
  // goto[state][nonterminal].
  goto: Record<number, Record<string, number>>;
  conflicts: Conflict[];
}

export interface LR0Transition {
  from: number;
  symbol: string;
  to: number;
}

// Normalized automaton handoff from the canonical-collection owner.
export interface LR0Automaton {
  states: ItemSet[];
  transitions: LR0Transition[];
}

export type ParseErrorKind =
  | "illegal-token"
  | "table-entry"
  | "stack-underflow"
  | "conflict"
  | "step-limit";

export interface ParseStep {
  step: number;
  stateStack: number[];
  symbolStack: string[];
  currentInput: string;
  remainingInput: string[];
  action: Action;
  // Present only when the step action is a reduction.
  productionId?: number;
  accepted: boolean;
}

export interface ParseError {
  kind: ParseErrorKind;
  // Zero-based index into the tokens passed to analyze(). The internally
  // appended __end__ uses index tokens.length.
  position: number;
  token: string;
  expected: string[];
  message: string;
}

export interface ParseResult {
  accepted: boolean;
  steps: ParseStep[];
  error: ParseError | null;
}

export interface EpsilonProduction {
  id: number;
  left: string;
  text: string;
}

export interface GrammarOverview {
  terminalCount: number;
  nonterminalCount: number;
  productionCount: number;
  stateCount: number;
  conflictCount: number;
  epsilonProductions: EpsilonProduction[];
}

export function parseRawGrammar(raw: RawGrammar): Grammar {
  const terminals = new Set([END_SYMBOL, ...raw.terminals]);
  const nonterminals = new Set([START_SYMBOL, ...raw.nonterminals]);
  const rawProductions: Production[] = raw.productions.map(
    (production, id) => ({
      id,
      ...production,
    }),
  );
  const productions: Production[] = [
    {
      id: -1,
      left: START_SYMBOL,
      right: [raw.start],
    },
    ...rawProductions,
  ];
  const items: Item[] = productions
    .map(({ id, right }) =>
      Array(right.length + 1)
        .fill(0)
        .map((_, dotIndex) => ({
          productionId: id,
          dotIndex,
        })),
    )
    .flat()
    .map((item, id) => ({ id, ...item }));

  return {
    terminals,
    nonterminals,
    start: START_SYMBOL,
    productions,
    items,
  };
}
