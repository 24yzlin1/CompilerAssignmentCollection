import { END_SYMBOL, START_SYMBOL } from "./types.js";
import type { AnalysisTable, Grammar, GrammarOverview } from "./types.js";

/**
 * Summarize user-facing grammar statistics. Internal data (__start__, __end__
 * and augmented production -1) is excluded from the counts and epsilon list.
 */
export function getOverview(
  grammar: Grammar,
  table: AnalysisTable,
): GrammarOverview {
  const terminalCount =
    grammar.terminals.size - (grammar.terminals.has(END_SYMBOL) ? 1 : 0);
  const nonterminalCount =
    grammar.nonterminals.size -
    (grammar.nonterminals.has(START_SYMBOL) ? 1 : 0);
  const userProductions = grammar.productions.filter(
    (production) => production.id !== -1,
  );

  return {
    terminalCount,
    nonterminalCount,
    productionCount: userProductions.length,
    stateCount: table.states.length,
    conflictCount: table.conflicts.length,
    epsilonProductions: userProductions
      .filter((production) => production.right.length === 0)
      .map((production) => ({
        id: production.id,
        left: production.left,
        text: `${production.left} → ε`,
      })),
  };
}
