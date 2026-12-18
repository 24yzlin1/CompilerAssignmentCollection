<script lang="ts">
  import {
    RiArrowLeftSLine,
    RiArrowRightSLine,
    RiPlayLine,
  } from "remixicon-svelte";
  import { analyze } from "@/common/analyze";
  import type {
    Action,
    AnalysisTable,
    ParseResult,
    ParseStep,
  } from "@/common/types";
  import { Button } from "$lib/components/ui/button";
  import * as Empty from "$lib/components/ui/empty";

  let { table }: { table: AnalysisTable } = $props();

  let input = $state("");
  let result = $state<ParseResult | null>(null);
  let current = $state(0);

  function run() {
    const tokens = input.trim() ? input.trim().split(/\s+/) : [];
    result = analyze(table, tokens);
    current = 0;
  }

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

  const steps = $derived(result?.steps ?? []);
  const stepCount = $derived(steps.length);
  const accepted = $derived(result?.accepted ?? false);
  const error = $derived(result?.error ?? null);
</script>

<div class={["mx-auto", "max-w-5xl", "p-6", "space-y-6"]}>
  <div class={["flex", "flex-col", "gap-2", "sm:flex-row"]}>
    <input
      bind:value={input}
      type="text"
      placeholder="id + id * id"
      aria-label="符号串"
      class={[
        "h-9",
        "min-w-0",
        "flex-1",
        "rounded-lg",
        "border",
        "bg-background",
        "px-3",
        "text-sm",
        "outline-none",
        "focus:ring-2",
        "focus:ring-ring/40",
      ]}
      onkeydown={(event) => {
        if (event.key === "Enter") {
          run();
        }
      }}
    />
    <Button class={["shrink-0"]} onclick={run}>
      <RiPlayLine />
      开始分析
    </Button>
  </div>

  {#if result === null}
    <Empty.Root class={["h-[42vh]"]}>
      <Empty.Header>
        <Empty.Media variant="icon">
          <RiPlayLine />
        </Empty.Media>
        <Empty.Title>等待分析</Empty.Title>
        <Empty.Description>
          输入以空格分隔的符号串，点击开始分析查看逐步过程。
        </Empty.Description>
      </Empty.Header>
    </Empty.Root>
  {:else}
    <div
      class={[
        "rounded-lg",
        "border",
        "px-4",
        "py-3",
        "text-sm",
        accepted
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-destructive/30 bg-destructive/5 text-destructive",
      ]}
    >
      {#if accepted}
        分析结果：接受
      {:else if error}
        <p>分析结果：拒绝</p>
        <p class={["mt-1"]}>{error.message}</p>
        <dl class={["mt-2", "space-y-1", "text-xs"]}>
          <div class={["flex", "gap-2"]}>
            <dt>失败位置：</dt>
            <dd>{error.position}</dd>
          </div>
          <div class={["flex", "gap-2"]}>
            <dt>当前 token：</dt>
            <dd class={["font-mono"]}>{error.token || "无"}</dd>
          </div>
          <div class={["flex", "gap-2"]}>
            <dt>期望 token：</dt>
            <dd class={["font-mono"]}>
              {error.expected.join("  ") || "无"}
            </dd>
          </div>
        </dl>
      {:else}
        分析结果：处理中
      {/if}
    </div>

    <div class={["flex", "items-center", "justify-between", "gap-4"]}>
      <Button
        variant="outline"
        size="icon"
        aria-label="上一步"
        disabled={current === 0}
        onclick={() => {
          current = Math.max(0, current - 1);
        }}
      >
        <RiArrowLeftSLine />
      </Button>
      <span class={["text-sm", "text-muted-foreground"]}>
        {current + 1} / {stepCount}
      </span>
      <Button
        variant="outline"
        size="icon"
        aria-label="下一步"
        disabled={current === stepCount - 1}
        onclick={() => {
          current = Math.min(stepCount - 1, current + 1);
        }}
      >
        <RiArrowRightSLine />
      </Button>
    </div>

    <div class={["overflow-auto", "rounded-lg", "border"]}>
      <table class={["w-full", "border-collapse", "text-sm"]}>
        <thead>
          <tr class={["bg-muted/60"]}>
            <th class={["px-3", "py-2", "text-left", "font-medium"]}>步骤</th>
            <th class={["px-3", "py-2", "text-left", "font-medium"]}>状态栈</th>
            <th class={["px-3", "py-2", "text-left", "font-medium"]}>符号栈</th>
            <th class={["px-3", "py-2", "text-left", "font-medium"]}>
              剩余输入
            </th>
            <th class={["px-3", "py-2", "text-left", "font-medium"]}>动作</th>
            <th class={["px-3", "py-2", "text-left", "font-medium"]}>产生式</th>
          </tr>
        </thead>
        <tbody>
          {#each steps as step, index (step.step)}
            <tr
              class={[
                "border-t",
                index === current ? "bg-muted" : "",
              ]}
            >
              <td class={["px-3", "py-2", "font-mono"]}>{step.step}</td>
              <td class={["px-3", "py-2", "font-mono"]}>
                {step.stateStack.join(" ")}
              </td>
              <td class={["px-3", "py-2", "font-mono"]}>
                {step.symbolStack.join(" ")}
              </td>
              <td class={["px-3", "py-2", "font-mono"]}>
                {step.remainingInput.join(" ")}
              </td>
              <td class={["px-3", "py-2", "font-mono"]}>
                {formatAction(step.action)}
              </td>
              <td class={["px-3", "py-2", "font-mono"]}>
                {formatProduction(step)}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
