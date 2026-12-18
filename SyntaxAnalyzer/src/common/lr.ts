import {
  START_SYMBOL,
  type Grammar,
  type Item,
  type ItemSet,
  type LR0Automaton,
  type LR0Transition,
  type Production,
} from "./types.js";

/**
 * Lookup tables shared by every closure / goto computation.
 * `processLut()` builds them once per grammar so that BFS over the canonical
 * collection does not rescan the production list for every item.
 */
export interface GrammarLutCollection {
  productionById: Record<number, Production>;
  itemById: Record<number, Item>;
  itemByKey: Record<string, Item>;
  productionIdsByLeft: Record<string, number[]>;
}

const itemKey = (productionId: number, dotIndex: number = 0) =>
  `${productionId}#${dotIndex}`;

/**
 * Distinct symbols after the dot of an item set, in the order they first
 * appear while scanning the items (closure insertion order). This keeps
 * state ids stable and matches the textbook presentation: successors of a
 * state are discovered in the order the dotted symbols occur in its items.
 */
const symbolsAfterDots = (
  lut: GrammarLutCollection,
  items: Set<number>,
): string[] => {
  const seen = new Set<string>();
  const symbols: string[] = [];
  for (const itemId of items) {
    const item = lut.itemById[itemId]!;
    const production = lut.productionById[item.productionId]!;
    const symbol = production.right[item.dotIndex];
    if (symbol && !seen.has(symbol)) {
      seen.add(symbol);
      symbols.push(symbol);
    }
  }
  return symbols;
};

/**
 * Index the grammar by the keys the algorithm needs:
 * productions by id, items by id and by (production, dot) position,
 * and production ids grouped by their left-hand side.
 */
export function processLut(grammar: Grammar): GrammarLutCollection {
  const { productions, items } = grammar;
  const productionById = Object.fromEntries(
    productions.map((production) => [production.id, production]),
  );
  const itemById = Object.fromEntries(items.map((item) => [item.id, item]));
  const itemByKey = Object.fromEntries(
    items.map((item) => [itemKey(item.productionId, item.dotIndex), item]),
  );

  const productionIdsByLeft: Record<string, number[]> = {};
  for (const { id, left } of productions) {
    if (!productionIdsByLeft[left]) {
      productionIdsByLeft[left] = [];
    }
    productionIdsByLeft[left].push(id);
  }

  return { productionById, itemById, itemByKey, productionIdsByLeft };
}

/**
 * LR(0) closure. Starting from the seed items, whenever the symbol after the
 * dot is a nonterminal, add the dot-0 item of every production of that
 * nonterminal.
 *
 * Epsilon invariants (epsilon is `right: []` by project convention):
 * - An epsilon production contributes exactly one item (dotIndex 0), which is
 *   already complete; `right[0]` is undefined for it, so the loop below never
 *   expands anything through it.
 * - Inside `computeGoto` the membership test `right[dotIndex] === symbol` is
 *   never true for that item, so epsilon items produce no DFA edge.
 * - The table layer (see `table.ts`) only sees a complete item and fills a
 *   reduce action on every terminal, i.e. epsilon reduces immediately.
 */
export function computeClosure(
  grammar: Grammar,
  lut: GrammarLutCollection,
  seedItemIds: number[],
): Set<number> {
  const { nonterminals } = grammar;
  const { productionById, itemById, itemByKey, productionIdsByLeft } = lut;
  const itemSet = new Set(seedItemIds);

  const queue = [...seedItemIds];
  let left = 0;

  while (left < queue.length) {
    const itemId = queue[left]!;
    left += 1;

    const item = itemById[itemId]!;
    const production = productionById[item.productionId]!;
    const symbolAfterDot = production.right[item.dotIndex];
    if (!symbolAfterDot || !nonterminals.has(symbolAfterDot)) {
      continue;
    }

    for (const productionId of productionIdsByLeft[symbolAfterDot] ?? []) {
      const nextItem = itemByKey[itemKey(productionById[productionId]!.id, 0)]!;
      // Guard the queue so one item is never processed twice.
      if (!itemSet.has(nextItem.id)) {
        itemSet.add(nextItem.id);
        queue.push(nextItem.id);
      }
    }
  }

  return itemSet;
}

/**
 * GOTO(I, X): move the dot over X in every item of I whose dot precedes X,
 * then close the moved items. Returns an empty set when no item matches,
 * which is how the canonical BFS decides that no DFA edge exists.
 * For epsilon items the membership test is never true, so they never move.
 */
export function computeGoto(
  grammar: Grammar,
  lut: GrammarLutCollection,
  itemSet: Set<number>,
  symbol: string,
): Set<number> {
  const { productionById, itemById, itemByKey } = lut;

  const movedIds: number[] = [];
  for (const itemId of itemSet) {
    const item = itemById[itemId]!;
    const production = productionById[item.productionId]!;
    if (production.right[item.dotIndex] === symbol) {
      const movedItem =
        itemByKey[itemKey(item.productionId, item.dotIndex + 1)]!;
      movedIds.push(movedItem.id);
    }
  }

  return computeClosure(grammar, lut, movedIds);
}

const signatureOf = (items: Set<number>) =>
  [...items].sort((left, right) => left - right).join("#");

/**
 * Canonical LR(0) collection via breadth-first search over item sets.
 *
 * - The initial state is CLOSURE({[__start__ -> . S]}).
 * - For every state, each symbol X that follows a dot in one of its items is
 *   tried in first-appearance order; GOTO(I, X) empty means no edge. A
 *   non-empty result is deduplicated by the state signature (sorted item
 *   ids joined with "#"), so two states share an id only when they hold
 *   exactly the same items.
 * - State ids follow discovery order (BFS), and iteration over the growing
 *   `states` array realises the worklist: new states are appended while the
 *   loop index catches up with them.
 */
export function buildStates(
  grammar: Grammar,
  lut: GrammarLutCollection,
): ItemSet[] {
  const { itemByKey, productionIdsByLeft } = lut;

  // Seed with the dot-0 item of the augmented production [__start__ -> . S].
  const startProductionId = productionIdsByLeft[START_SYMBOL]?.[0];
  const startItem =
    startProductionId !== undefined
      ? itemByKey[itemKey(startProductionId, 0)]
      : undefined;
  if (!startItem) {
    throw new Error(
      "Initial item [__start__ → · S] not found: grammar is missing the augmented production",
    );
  }

  const states: ItemSet[] = [];
  const idBySignature = new Map<string, number>();
  const register = (items: Set<number>): ItemSet => {
    const signature = signatureOf(items);
    const known = idBySignature.get(signature);
    if (known !== undefined) {
      return states[known]!;
    }
    const state: ItemSet = { id: states.length, items };
    states.push(state);
    idBySignature.set(signature, state.id);
    return state;
  };

  register(computeClosure(grammar, lut, [startItem.id]));
  for (let index = 0; index < states.length; index += 1) {
    const state = states[index]!;
    for (const symbol of symbolsAfterDots(lut, state.items)) {
      const targetItems = computeGoto(grammar, lut, state.items, symbol);
      if (targetItems.size === 0) {
        continue;
      }
      register(targetItems);
    }
  }

  return states;
}

/**
 * Every (state, symbol) -> state edge of the canonical collection, in
 * discovery order (state id ascending, then first-appearance symbol order
 * inside each state). The ids and item sets are guaranteed to match
 * `buildStates()` because both derive from the same deterministic search.
 */
export function buildTransitions(
  grammar: Grammar,
  lut: GrammarLutCollection,
): LR0Transition[] {
  const states = buildStates(grammar, lut);
  const idBySignature = new Map(
    states.map((state) => [signatureOf(state.items), state.id] as const),
  );

  const transitions: LR0Transition[] = [];
  for (const state of states) {
    for (const symbol of symbolsAfterDots(lut, state.items)) {
      const targetItems = computeGoto(grammar, lut, state.items, symbol);
      if (targetItems.size === 0) {
        continue;
      }
      transitions.push({
        from: state.id,
        symbol,
        to: idBySignature.get(signatureOf(targetItems))!,
      });
    }
  }

  return transitions;
}

/**
 * Build the canonical LR(0) automaton of a grammar: the item-set collection
 * plus its transitions. This is the handoff consumed by
 * `buildTableFromAutomaton()` in `table.ts`.
 */
export function buildAutomaton(grammar: Grammar): LR0Automaton {
  const lut = processLut(grammar);
  return {
    states: buildStates(grammar, lut),
    transitions: buildTransitions(grammar, lut),
  };
}
