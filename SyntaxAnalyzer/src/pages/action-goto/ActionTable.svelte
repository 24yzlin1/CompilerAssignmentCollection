<script lang="ts">
  import { END_SYMBOL, type Action, type AnalysisTable } from "@/common/types";
  import { Badge } from "$lib/components/ui/badge";
  import * as Table from "$lib/components/ui/table";

  let { table }: { table: AnalysisTable } = $props();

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
</script>

<div class={["flex", "flex-col", "gap-2", "py-8"]}>
  <div class={["px-6"]}>
    <p class={["truncate", "text-sm", "font-semibold"]}>ACTION</p>
    <p class={["pt-1", "text-sm", "text-muted-foreground"]}>
      行是状态，列是终结符（含内部结束符）；单元格为 s 状态、r 产生式或 acc。
    </p>
  </div>
  {#if stateIds.length > 0}
    <div class={["overflow-x-scroll"]}>
      <Table.Root class={["mx-6"]}>
        <Table.Caption class={["sr-only"]}>
          LR(0) ACTION
          表：每行一个状态，每列一个终结符，冲突单元格带有冲突标记。
        </Table.Caption>
        <Table.Header
          class={[
            "sticky",
            "top-0",
            "z-10",
            "bg-muted",
            "text-xs",
            "text-muted-foreground",
          ]}
        >
          <Table.Row class={["hover:bg-muted"]}>
            <Table.Head
              scope="col"
              class={[
                "sticky",
                "left-0",
                "z-10",
                "h-8",
                "min-w-16",
                "bg-muted",
                "px-2",
                "py-1",
                "text-left",
                "font-medium",
              ]}
            >
              状态
            </Table.Head>
            {#each actionColumns as symbol (symbol)}
              <Table.Head
                scope="col"
                class={[
                  "h-8",
                  "min-w-14",
                  "px-2",
                  "py-1",
                  "text-left",
                  "font-mono",
                  "font-medium",
                ]}
              >
                {symbol === END_SYMBOL ? "#" : symbol}
              </Table.Head>
            {/each}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {#each stateIds as state (state)}
            <Table.Row
              class={[
                "border-t",
                "border-border/70",
                "transition-colors",
                "duration-300",
                "ease-out",
                "hover:bg-muted/50",
                "motion-reduce:transition-none",
              ]}
            >
              <Table.Head
                scope="row"
                class={[
                  "sticky",
                  "left-0",
                  "z-10",
                  "h-auto",
                  "min-w-16",
                  "bg-background",
                  "px-2",
                  "py-2",
                  "text-left",
                  "align-top",
                  "font-mono",
                  "text-xs",
                  "font-medium",
                ]}
              >
                {state}
              </Table.Head>
              {#each actionColumns as symbol (symbol)}
                {@const actions = table.action[state]?.[symbol] ?? []}
                <Table.Cell
                  class={[
                    "px-2",
                    "py-2",
                    "align-top",
                    "font-mono",
                    "text-xs",
                    "tabular-nums",
                  ]}
                >
                  <span class={actions.length > 1 ? "text-destructive" : ""}>
                    {cellLabel(actions)}
                  </span>
                  {#if actions.length > 1}
                    <div class={["pt-1"]}>
                      <Badge
                        variant="destructive"
                        class={["px-1.5", "py-0", "text-[11px]"]}
                      >
                        冲突
                      </Badge>
                    </div>
                  {/if}
                </Table.Cell>
              {/each}
            </Table.Row>
          {/each}
        </Table.Body>
      </Table.Root>
    </div>
  {:else}
    <div class={["px-6"]}>
      <p class={["text-sm", "text-muted-foreground"]}>暂无分析表数据</p>
    </div>
  {/if}
</div>
