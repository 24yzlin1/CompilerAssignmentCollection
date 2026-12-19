<script lang="ts">
  import {
    END_SYMBOL,
    type Action,
    type AnalysisTable,
    type ParseStep,
  } from "@/common/types";
  import { Badge } from "$lib/components/ui/badge";
  import * as Table from "$lib/components/ui/table";
  import StackCell from "./StackCell.svelte";

  let {
    table,
    steps,
    current,
  }: {
    table: AnalysisTable;
    steps: ParseStep[];
    current: number;
  } = $props();

  function formatAction(action: Action): string {
    switch (action.kind) {
      case "shift":
        return `s${action.state}`;
      case "reduce":
        return `r${action.productionId}`;
      case "accept":
        return "acc";
      case "error":
        return "error";
    }
  }

  function formatProduction(step: ParseStep): string {
    if (step.productionId === undefined) {
      return "";
    }
    const production = table.productions.find(
      (candidate) => candidate.id === step.productionId,
    );
    if (!production) {
      return `# ${step.productionId}`;
    }
    const right = production.right.join(" ");
    return `${production.left} → ${right || "ε"}`;
  }
</script>

<div class={["overflow-x-scroll", "pb-8"]}>
  <Table.Root class={["mx-6"]}>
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
          class={["h-8", "w-12", "px-2", "py-1", "text-center", "font-medium"]}
        >
          步骤
        </Table.Head>
        <Table.Head class={["h-8", "px-2", "py-1", "text-left", "font-medium"]}>
          状态栈
        </Table.Head>
        <Table.Head class={["h-8", "px-2", "py-1", "text-left", "font-medium"]}>
          符号栈
        </Table.Head>
        <Table.Head class={["h-8", "px-2", "py-1", "text-left", "font-medium"]}>
          剩余输入
        </Table.Head>
        <Table.Head
          class={["h-8", "w-20", "px-2", "py-1", "text-center", "font-medium"]}
        >
          动作
        </Table.Head>
        <Table.Head class={["h-8", "px-2", "py-1", "text-left", "font-medium"]}>
          产生式
        </Table.Head>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {#each steps as step, index (step.step)}
        {@const highlighted = index === current}
        <Table.Row
          class={[
            "border-t",
            "border-border/70",
            "transition-colors",
            "duration-300",
            "ease-out",
            "motion-reduce:transition-none",
            highlighted ? "bg-primary/10" : "",
          ]}
        >
          <Table.Cell
            class={[
              "px-2",
              "py-1",
              "text-center",
              "font-mono",
              "text-xs",
              "tabular-nums",
            ]}
          >
            {step.step}
          </Table.Cell>
          <Table.Cell class={["px-2", "py-1"]}>
            <div class={["flex", "flex-nowrap", "gap-1"]}>
              {#each step.stateStack as state, position (position)}
                <StackCell label={String(state)} size="sm" />
              {/each}
            </div>
          </Table.Cell>
          <Table.Cell class={["px-2", "py-1"]}>
            <div class={["flex", "flex-nowrap", "gap-1"]}>
              {#if step.symbolStack.length > 0}
                {#each step.symbolStack as symbol, position (position)}
                  <StackCell
                    label={symbol === END_SYMBOL ? "#" : symbol}
                    size="sm"
                  />
                {/each}
              {:else}
                <span class={["text-xs", "text-muted-foreground"]}>—</span>
              {/if}
            </div>
          </Table.Cell>
          <Table.Cell class={["px-2", "py-1"]}>
            <div class={["flex", "flex-nowrap", "gap-1"]}>
              {#each step.remainingInput as token, position (position)}
                <StackCell
                  label={token === END_SYMBOL ? "#" : token}
                  tone={position === 0 ? "top" : "normal"}
                  size="sm"
                />
              {/each}
            </div>
          </Table.Cell>
          <Table.Cell class={["px-2", "py-1", "text-center"]}>
            {#if step.action.kind === "error"}
              <Badge variant="destructive" class={["font-mono", "text-xs"]}>
                {formatAction(step.action)}
              </Badge>
            {:else}
              <Badge variant="outline" class={["font-mono", "text-xs"]}>
                {formatAction(step.action)}
              </Badge>
            {/if}
          </Table.Cell>
          <Table.Cell class={["px-2", "py-1", "font-mono", "text-xs"]}>
            {formatProduction(step)}
          </Table.Cell>
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
</div>
