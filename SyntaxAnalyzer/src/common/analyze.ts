import { END_SYMBOL } from "./types.js";
import type {
  Action,
  AnalysisTable,
  ParseErrorKind,
  ParseResult,
  ParseStep,
  Production,
} from "./types.js";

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

function uniqueActions(actions: readonly Action[]): Action[] {
  const seen = new Set<string>();
  const result: Action[] = [];
  for (const action of actions) {
    const key = actionKey(action);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(action);
    }
  }
  return result;
}

function formatProduction(production: Production): string {
  const right =
    production.right.length === 0 ? "ε" : production.right.join(" ");
  return `${production.left} → ${right}`;
}

function describeAction(action: Action): string {
  switch (action.kind) {
    case "shift":
      return `s${action.state}`;
    case "reduce":
      return `r${action.productionId}`;
    case "accept":
      return "acc";
    default:
      return "error";
  }
}

/**
 * Run the deterministic LR(0) driver over a prepared table.
 * `tokens` excludes END_SYMBOL; the driver appends it internally.
 */
export function analyze(table: AnalysisTable, tokens: string[]): ParseResult {
  const input = [...tokens, END_SYMBOL];
  const terminalSet = new Set(table.terminals);
  const productionById = new Map(
    table.productions.map((production) => [production.id, production]),
  );
  const stateStack: number[] = [0];
  const symbolStack: string[] = [];
  const steps: ParseStep[] = [];
  let cursor = 0;
  const stepLimit =
    1000 +
    (tokens.length + 1) *
      (table.states.length + table.productions.length + 1) *
      10;

  const makeStep = (action: Action, accepted: boolean): ParseStep => {
    const step: ParseStep = {
      step: steps.length + 1,
      stateStack: [...stateStack],
      symbolStack: [...symbolStack],
      currentInput: input[cursor] ?? END_SYMBOL,
      remainingInput: input.slice(cursor),
      action,
      accepted,
    };
    if (action.kind === "reduce") {
      step.productionId = action.productionId;
    }
    return step;
  };

  const expectedAt = (state: number): string[] => {
    const row = table.action[state];
    if (!row) {
      return [];
    }
    return table.terminals.filter((symbol) => {
      const actions = row[symbol];
      return Boolean(actions?.some((action) => action.kind !== "error"));
    });
  };

  const fail = (
    kind: ParseErrorKind,
    message: string,
    position: number,
    token: string,
    expected: string[],
  ): ParseResult => {
    steps.push(makeStep({ kind: "error" }, false));
    return {
      accepted: false,
      steps,
      error: { kind, position, token, expected, message },
    };
  };

  while (true) {
    const topState = stateStack[stateStack.length - 1]!;
    const token = input[cursor];
    const expected = expectedAt(topState);

    if (steps.length >= stepLimit) {
      return fail(
        "step-limit",
        `分析步数超过上限 ${stepLimit}，可能存在循环归约`,
        cursor,
        token ?? END_SYMBOL,
        expected,
      );
    }

    if (token === undefined) {
      return fail(
        "table-entry",
        "输入已越过结束符，分析表在结束符上的动作有误",
        cursor,
        END_SYMBOL,
        expected,
      );
    }

    if (token === END_SYMBOL && cursor < tokens.length) {
      return fail(
        "illegal-token",
        `输入符号串无需包含结束符 "${END_SYMBOL}"，分析器会自动补全`,
        cursor,
        token,
        expected,
      );
    }

    if (!terminalSet.has(token)) {
      return fail(
        "illegal-token",
        `第 ${cursor + 1} 个输入符号 "${token}" 不在文法的终结符集合中`,
        cursor,
        token,
        expected,
      );
    }

    const cell = table.action[topState]?.[token] ?? [];
    if (cell.length === 0) {
      return fail(
        "table-entry",
        `分析表在状态 ${topState} 读到符号 "${token}" 时没有可用动作`,
        cursor,
        token,
        expected,
      );
    }

    const actions = uniqueActions(cell);
    if (actions.length > 1) {
      const detail = actions.map(describeAction).join(", ");
      return fail(
        "conflict",
        `分析表在状态 ${topState} 读到符号 "${token}" 时存在冲突：${detail}`,
        cursor,
        token,
        expected,
      );
    }

    const action = actions[0]!;
    if (action.kind === "error") {
      return fail(
        "table-entry",
        `分析表在状态 ${topState} 读到符号 "${token}" 时为错误项`,
        cursor,
        token,
        expected,
      );
    }

    if (action.kind === "shift") {
      steps.push(makeStep(action, false));
      stateStack.push(action.state);
      symbolStack.push(token);
      cursor += 1;
      continue;
    }

    if (action.kind === "reduce") {
      const production = productionById.get(action.productionId);
      if (!production) {
        return fail(
          "table-entry",
          `分析表引用了不存在的产生式 ${action.productionId}`,
          cursor,
          token,
          expected,
        );
      }

      const popCount = production.right.length;
      if (popCount > stateStack.length - 1 || popCount > symbolStack.length) {
        return fail(
          "stack-underflow",
          `归约产生式 ${production.id}（${formatProduction(production)}）需要弹出 ${popCount} 个符号，但当前状态栈深度为 ${stateStack.length - 1}、符号栈深度为 ${symbolStack.length}`,
          cursor,
          token,
          expected,
        );
      }

      const baseState = stateStack[stateStack.length - 1 - popCount]!;
      const gotoState = table.goto[baseState]?.[production.left];
      if (gotoState === undefined) {
        return fail(
          "table-entry",
          `状态 ${baseState} 对非终结符 "${production.left}" 缺少 GOTO 表项（归约产生式 ${production.id} 后）`,
          cursor,
          token,
          expected,
        );
      }

      steps.push(makeStep(action, false));
      for (let index = 0; index < popCount; index += 1) {
        stateStack.pop();
        symbolStack.pop();
      }
      stateStack.push(gotoState);
      symbolStack.push(production.left);
      continue;
    }

    steps.push(makeStep(action, true));
    return { accepted: true, steps, error: null };
  }
}
