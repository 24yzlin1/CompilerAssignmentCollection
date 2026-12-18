<script lang="ts">
  import type { Action, AnalysisTable } from "@/common/types";

  let {
    table,
    nonterminals,
  }: {
    table: AnalysisTable;
    nonterminals: string[];
  } = $props();

  const actionColumns = $derived(table.terminals);
  const stateIds = $derived(table.states.map((state) => state.id));
  function actionLabel(action: Action): string {
    switch (action.kind) {
      case "shift":
        return `s${action.state}`;
      case "reduce":
        return `r${action.productionId}`;
      case "accept":
        return "acc";
      case "error":
        return "";
    }
  }

  function cellLabel(actions: Action[] | undefined): string {
    if (!actions) {
      return "";
    }
    return actions.map(actionLabel).filter(Boolean).join(" / ");
  }

  function gotoValue(state: number, symbol: string): string {
    const next = table.goto[state]?.[symbol];
    return next === undefined ? "" : String(next);
  }
</script>

<div class={["mx-auto", "max-w-5xl", "p-6", "space-y-8"]}>
  <section class={["space-y-2"]}>
    <div class={["flex", "items-baseline", "justify-between", "gap-4"]}>
      <h2 class={["text-sm", "font-semibold"]}>ACTION</h2>
      {#if table.conflicts.length > 0}
        <p class={["text-xs", "text-destructive"]}>
          {table.conflicts.length} 个冲突
        </p>
      {/if}
    </div>
    {#if stateIds.length > 0}
      <div class={["overflow-auto", "rounded-lg", "border"]}>
        <table class={["w-full", "border-collapse", "text-sm"]}>
          <thead>
            <tr class={["bg-muted/60"]}>
              <th
                class={[
                  "sticky",
                  "left-0",
                  "bg-muted/60",
                  "px-3",
                  "py-2",
                  "text-left",
                  "font-medium",
                ]}
              >
                状态
              </th>
              {#each actionColumns as symbol (symbol)}
                <th
                  class={[
                    "px-3",
                    "py-2",
                    "text-left",
                    "font-mono",
                    "font-medium",
                  ]}
                >
                  {symbol}
                </th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each stateIds as state (state)}
              <tr class={["border-t"]}>
                <th
                  scope="row"
                  class={[
                    "sticky",
                    "left-0",
                    "bg-background",
                    "px-3",
                    "py-2",
                    "text-left",
                    "font-mono",
                    "font-medium",
                  ]}
                >
                  {state}
                </th>
                {#each actionColumns as symbol (symbol)}
                  {@const actions = table.action[state]?.[symbol] ?? []}
                  <td
                    class={[
                      "px-3",
                      "py-2",
                      "font-mono",
                      actions.length > 1
                        ? "bg-destructive/10 text-destructive"
                        : "",
                    ]}
                    title={actions.length > 1 ? "LR(0) 冲突" : undefined}
                  >
                    {cellLabel(actions)}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p
        class={[
          "rounded-lg",
          "border",
          "px-4",
          "py-3",
          "text-sm",
          "text-muted-foreground",
        ]}
      >
        暂无分析表数据
      </p>
    {/if}
  </section>

  <section class={["space-y-2"]}>
    <h2 class={["text-sm", "font-semibold"]}>GOTO</h2>
    {#if stateIds.length > 0}
      <div class={["overflow-auto", "rounded-lg", "border"]}>
        <table class={["w-full", "border-collapse", "text-sm"]}>
          <thead>
            <tr class={["bg-muted/60"]}>
              <th
                class={[
                  "sticky",
                  "left-0",
                  "bg-muted/60",
                  "px-3",
                  "py-2",
                  "text-left",
                  "font-medium",
                ]}
              >
                状态
              </th>
              {#each nonterminals as symbol (symbol)}
                <th
                  class={[
                    "px-3",
                    "py-2",
                    "text-left",
                    "font-mono",
                    "font-medium",
                  ]}
                >
                  {symbol}
                </th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each stateIds as state (state)}
              <tr class={["border-t"]}>
                <th
                  scope="row"
                  class={[
                    "sticky",
                    "left-0",
                    "bg-background",
                    "px-3",
                    "py-2",
                    "text-left",
                    "font-mono",
                    "font-medium",
                  ]}
                >
                  {state}
                </th>
                {#each nonterminals as symbol (symbol)}
                  <td class={["px-3", "py-2", "font-mono"]}>
                    {gotoValue(state, symbol)}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p
        class={[
          "rounded-lg",
          "border",
          "px-4",
          "py-3",
          "text-sm",
          "text-muted-foreground",
        ]}
      >
        暂无分析表数据
      </p>
    {/if}
  </section>
</div>
