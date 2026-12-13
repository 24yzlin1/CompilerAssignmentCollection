import type { Grammar, Item, ItemSet, Production } from "./types.js";

interface GrammarLutCollection {
  productionById: Record<number, Production>;
  itemById: Record<number, Item>;
  itemByKey: Record<string, Item>;
  productionIdsByLeft: Record<string, number[]>;
}

const itemKey = (productionId: number, dotIndex: number = 0) =>
  `${productionId}#${dotIndex}`;

function processLut(grammar: Grammar): GrammarLutCollection {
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

function computeClosure(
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
      itemSet.add(nextItem.id);
      queue.push(nextItem.id);
    }
  }

  return itemSet;
}

function computeGoto(
  grammar: Grammar,
  lut: GrammarLutCollection,
  itemSet: Set<number>,
  symbol: string,
) {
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

// PLACEHOLDER(begin): stub for the canonical LR(0) collection.
// TODO: Close the initial item [__start__ -> . S], follow GOTO transitions,
// and deduplicate item sets by their ids.
function buildStates(grammar: Grammar, lut: GrammarLutCollection): ItemSet[] {
  const states: Set<number>[] = [];
  return states.map((items, id) => ({ id, items }));
}
// PLACEHOLDER(end): delete this stub when buildStates() returns real item sets
// (initial closure, GOTO transitions, item-set deduplication).

// TODO: Build the ACTION/GOTO table from the canonical collection, add the
// LR(0) shift/reduce parser that records each step (state stack, symbol stack,
// remaining input, action), and export the pure API for the frontend panels.
