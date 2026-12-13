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

// TODO: Key ACTION/GOTO by state + symbol (for example `${state}#${symbol}`
// or a nested record) once the LR(0) table is built.
export interface AnalysisTable {
  action: Record<number, Action>;
  goto: Record<number, number>;
  states: ItemSet[];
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
