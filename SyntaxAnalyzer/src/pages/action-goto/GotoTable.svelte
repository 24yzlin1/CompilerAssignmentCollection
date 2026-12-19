<script lang="ts">
  import { END_SYMBOL, type AnalysisTable } from "@/common/types";
  import * as Table from "$lib/components/ui/table";

  let {
    table,
    nonterminals,
  }: {
    table: AnalysisTable;
    nonterminals: string[];
  } = $props();

  const stateIds = $derived(table.states.map((state) => state.id));

  function gotoValue(state: number, symbol: string): string {
    const next = table.goto[state]?.[symbol];
    return next === undefined ? "" : String(next);
  }
</script>

<div class={["flex", "flex-col", "gap-2", "py-8"]}>
  <div class={["px-6"]}>
    <p class={["truncate", "text-sm", "font-semibold"]}>GOTO</p>
    <p class={["pt-1", "text-sm", "text-muted-foreground"]}>
      行是状态，列是非终结符；单元格为归约后转移到的状态。
    </p>
  </div>
  {#if stateIds.length > 0}
    <div class={["overflow-x-scroll"]}>
      <Table.Root class={["mx-6"]}>
        <Table.Caption class={["sr-only"]}>
          LR(0) GOTO 表：每行一个状态，每列一个非终结符。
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
            {#each nonterminals as symbol (symbol)}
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
                  "font-mono",
                  "text-xs",
                  "font-medium",
                ]}
              >
                {state}
              </Table.Head>
              {#each nonterminals as symbol (symbol)}
                <Table.Cell
                  class={[
                    "px-2",
                    "py-2",
                    "font-mono",
                    "text-xs",
                    "tabular-nums",
                  ]}
                >
                  {gotoValue(state, symbol)}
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
