import { END_SYMBOL } from "./types.js";
import { buildAutomaton } from "./lr.js";
import type {
  Action,
  AnalysisTable,
  Conflict,
  ConflictKind,
  Grammar,
  ItemSet,
  LR0Automaton,
} from "./types.js";

function createRow<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}

function actionKey(action: Action): string {
  switch (action.kind) {
    case "shift":
      return `s:${action.state}`;
    case "reduce":
      return `r:${action.productionId}`;
    case "accept":
      return "acc";
    default:
      return "error";
  }
}

function actionRank(action: Action): number {
  switch (action.kind) {
    case "shift":
      return 0;
    case "reduce":
      return 1;
    case "accept":
      return 2;
    default:
      return 3;
  }
}

function compareActions(left: Action, right: Action): number {
  const rankDiff = actionRank(left) - actionRank(right);
  if (rankDiff !== 0) {
    return rankDiff;
  }
  if (left.kind === "shift" && right.kind === "shift") {
    return left.state - right.state;
  }
  if (left.kind === "reduce" && right.kind === "reduce") {
    return left.productionId - right.productionId;
  }
  return 0;
}

function addAction(
  row: Record<string, Action[]>,
  symbol: string,
  action: Action,
): void {
  let actions = row[symbol];
  if (!actions) {
    actions = [];
    row[symbol] = actions;
  }
  const key = actionKey(action);
  if (!actions.some((existing) => actionKey(existing) === key)) {
    actions.push(action);
  }
}

function classifyConflict(actions: Action[]): ConflictKind {
  const hasShift = actions.some((action) => action.kind === "shift");
  const reduceCount = actions.filter(
    (action) => action.kind === "reduce",
  ).length;
  if (hasShift && reduceCount > 0) {
    return "shift-reduce";
  }
  if (reduceCount > 1) {
    return "reduce-reduce";
  }
  return "accept-reduce";
}

/**
 * Build the canonical LR(0) collection and its ACTION/GOTO table through one
 * pure entry point. The canonical collection stays owned by lr.ts.
 */
export function buildAnalysisTable(grammar: Grammar): AnalysisTable {
  return buildTableFromAutomaton(grammar, buildAutomaton(grammar));
}

/**
 * Fill the LR(0) ACTION/GOTO table from a canonical item-set collection.
 * The collection and its transitions come from B; this function only turns
 * them into table cells and keeps every conflicting action visible.
 */
export function buildTableFromAutomaton(
  grammar: Grammar,
  automaton: LR0Automaton,
): AnalysisTable {
  const action: AnalysisTable["action"] = {};
  const goto: AnalysisTable["goto"] = {};
  const itemById = new Map(grammar.items.map((item) => [item.id, item]));
  const productionById = new Map(
    grammar.productions.map((production) => [production.id, production]),
  );
  const statesById = new Map<number, ItemSet>();

  for (const state of automaton.states) {
    if (statesById.has(state.id)) {
      throw new Error(`Duplicate state id ${state.id}`);
    }
    statesById.set(state.id, state);
  }

  const transitionTargets = new Map<number, Map<string, number>>();
  for (const transition of automaton.transitions) {
    const { from, symbol, to } = transition;
    if (!statesById.has(from)) {
      throw new Error(
        `Transition source state ${from} is not in the canonical collection`,
      );
    }
    if (!statesById.has(to)) {
      throw new Error(
        `Transition target ${to} from state ${from} on symbol "${symbol}" is not in the canonical collection`,
      );
    }

    let targets = transitionTargets.get(from);
    if (!targets) {
      targets = new Map<string, number>();
      transitionTargets.set(from, targets);
    }
    const previous = targets.get(symbol);
    if (previous !== undefined && previous !== to) {
      throw new Error(
        `State ${from} has multiple transition targets on symbol "${symbol}" (${previous}, ${to})`,
      );
    }
    targets.set(symbol, to);

    let row = action[from];
    if (!row) {
      row = createRow<Action[]>();
      action[from] = row;
    }

    if (grammar.terminals.has(symbol)) {
      addAction(row, symbol, { kind: "shift", state: to });
      continue;
    }
    if (grammar.nonterminals.has(symbol)) {
      let gotoRow = goto[from];
      if (!gotoRow) {
        gotoRow = createRow<number>();
        goto[from] = gotoRow;
      }
      gotoRow[symbol] = to;
      continue;
    }
    throw new Error(
      `Transition symbol "${symbol}" from state ${from} is not declared in the grammar`,
    );
  }

  for (const state of automaton.states) {
    for (const itemId of state.items) {
      const item = itemById.get(itemId);
      if (!item) {
        throw new Error(
          `State ${state.id} references nonexistent item ${itemId}`,
        );
      }
      const production = productionById.get(item.productionId);
      if (!production) {
        throw new Error(
          `Item ${itemId} references nonexistent production ${item.productionId}`,
        );
      }
      if (item.dotIndex > production.right.length) {
        throw new Error(
          `Dot position ${item.dotIndex} of item ${itemId} exceeds the right-hand side length of production ${production.id}`,
        );
      }
      if (item.dotIndex !== production.right.length) {
        continue;
      }

      let row = action[state.id];
      if (!row) {
        row = createRow<Action[]>();
        action[state.id] = row;
      }

      if (production.id === -1) {
        addAction(row, END_SYMBOL, { kind: "accept" });
        continue;
      }

      // Epsilon is right: []; its single item is already complete, so it
      // reduces on every lookahead without expanding the empty right side.
      for (const terminal of grammar.terminals) {
        addAction(row, terminal, {
          kind: "reduce",
          productionId: production.id,
        });
      }
    }
  }

  const conflicts: Conflict[] = [];
  for (const [stateKey, row] of Object.entries(action)) {
    const state = Number(stateKey);
    for (const [symbol, actions] of Object.entries(row)) {
      actions.sort(compareActions);
      if (actions.length > 1) {
        conflicts.push({
          state,
          symbol,
          kind: classifyConflict(actions),
          actions: [...actions],
        });
      }
    }
  }
  conflicts.sort(
    (left, right) =>
      left.state - right.state || left.symbol.localeCompare(right.symbol),
  );

  return {
    states: automaton.states,
    terminals: [...grammar.terminals],
    productions: [...grammar.productions],
    action,
    goto,
    conflicts,
  };
}
