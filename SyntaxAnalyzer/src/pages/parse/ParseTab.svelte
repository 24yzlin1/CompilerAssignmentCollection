<script lang="ts">
  import { onDestroy } from "svelte";
  import {
    RiArrowLeftSLine,
    RiArrowRightSLine,
    RiPauseLine,
    RiPlayLine,
    RiRestartLine,
    RiSettings3Line,
  } from "remixicon-svelte";
  import { analyze } from "@/common/analyze";
  import {
    END_SYMBOL,
    type Action,
    type AnalysisTable,
    type ParseResult,
    type ParseStep,
    type Production,
  } from "@/common/types";
  import { Button } from "$lib/components/ui/button";
  import * as Drawer from "$lib/components/ui/drawer";
  import * as Empty from "$lib/components/ui/empty";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import ParseResultCard from "./ParseResultCard.svelte";
  import ParseStepsTable from "./ParseStepsTable.svelte";
  import StackCell from "./StackCell.svelte";

  const PLAY_INTERVAL_MS = 600;

  let { table }: { table: AnalysisTable } = $props();

  let input = $state("");
  let result = $state<ParseResult | null>(null);
  let current = $state(0);
  let playing = $state(false);
  let settingsOpen = $state(false);

  const steps = $derived(result?.steps ?? []);
  const stepCount = $derived(steps.length);
  const currentStep = $derived(steps[current] ?? null);
  const isAtLastStep = $derived(current >= stepCount - 1);

  function run() {
    const tokens = input.trim() ? input.trim().split(/\s+/) : [];
    result = analyze(table, tokens);
    current = 0;
    playing = false;
  }

  function handleSave() {
    run();
    settingsOpen = false;
  }

  function resetPlayback() {
    playing = false;
    current = 0;
  }

  function goToPreviousStep() {
    playing = false;
    current = Math.max(0, current - 1);
  }

  function goToNextStep() {
    playing = false;
    current = Math.min(stepCount - 1, current + 1);
  }

  function togglePlayback() {
    if (isAtLastStep) {
      return;
    }
    playing = !playing;
  }

  function restartPlayback() {
    if (stepCount <= 1) {
      return;
    }
    current = 0;
    playing = true;
  }

  function describeAction(step: ParseStep): string {
    const action: Action = step.action;
    switch (action.kind) {
      case "shift":
        return `移进状态 ${action.state}`;
      case "reduce": {
        const production: Production | undefined = table.productions.find(
          (candidate) => candidate.id === action.productionId,
        );
        if (!production) {
          return `按产生式 ${action.productionId} 归约`;
        }
        const right =
          production.right.length === 0 ? "ε" : production.right.join(" ");
        return `按产生式 ${action.productionId} 归约（${production.left} → ${right}）`;
      }
      case "accept":
        return "接受";
      case "error":
        return "错误";
    }
  }

  $effect(() => {
    if (!playing) {
      return;
    }
    const timer = window.setInterval(() => {
      if (current >= stepCount - 1) {
        playing = false;
        return;
      }
      current += 1;
    }, PLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  });

  onDestroy(() => {
    playing = false;
  });
</script>

<div class={["flex", "flex-col"]} style:min-height="calc(100dvh - 7rem)">
  {#if result === null}
    <div class={["px-6", "py-8"]}>
      <Empty.Root class={["h-[67vh]"]}>
        <Empty.Header>
          <Empty.Media variant="icon">
            <RiPlayLine />
          </Empty.Media>
          <Empty.Title>等待分析</Empty.Title>
          <Empty.Description>
            打开左下角设置输入符号串后开始分析。
          </Empty.Description>
        </Empty.Header>
      </Empty.Root>
    </div>
  {:else}
    <ParseResultCard {result} />

    {#if currentStep}
      <div class={["flex", "flex-col", "gap-1", "px-6", "py-8"]}>
        <div class={["flex", "flex-col", "gap-1", "pb-2"]}>
          <p class={["truncate", "text-sm", "font-semibold"]}>状态</p>
          <p
            class={[
              "truncate",
              "text-sm",
              "tabular-nums",
              "text-muted-foreground",
            ]}
          >
            第 {current + 1} / {stepCount} 步
          </p>
        </div>

        <div>
          <div class={["flex", "flex-col", "gap-2", "overflow-x-scroll"]}>
            <div class={["flex", "items-center", "gap-2"]}>
              <p
                class={["w-16", "shrink-0", "text-xs", "text-muted-foreground"]}
              >
                状态栈
              </p>
              <div
                class={[
                  "flex",
                  "min-h-14",
                  "flex-1",
                  "flex-nowrap",
                  "items-center",
                  "justify-start",
                  "gap-2",
                ]}
              >
                {#each currentStep.stateStack as state, index (index)}
                  <StackCell
                    label={String(state)}
                    tone={index === currentStep.stateStack.length - 1
                      ? "top"
                      : "normal"}
                  />
                {/each}
              </div>
            </div>

            <div class={["flex", "items-center", "gap-2"]}>
              <p
                class={["w-16", "shrink-0", "text-xs", "text-muted-foreground"]}
              >
                符号栈
              </p>
              <div
                class={[
                  "flex",
                  "min-h-14",
                  "flex-1",
                  "flex-nowrap",
                  "items-center",
                  "justify-start",
                  "gap-2",
                ]}
              >
                {#if currentStep.symbolStack.length > 0}
                  {#each currentStep.symbolStack as symbol, index (index)}
                    <StackCell
                      label={symbol === END_SYMBOL ? "#" : symbol}
                      tone={index === currentStep.symbolStack.length - 1
                        ? "top"
                        : "normal"}
                    />
                  {/each}
                {:else}
                  <div
                    class={[
                      "flex",
                      "h-14",
                      "min-w-14",
                      "items-center",
                      "justify-center",
                      "rounded-full",
                      "border",
                      "border-dashed",
                      "border-border",
                      "text-sm",
                      "text-muted-foreground",
                    ]}
                  >
                    ·
                  </div>
                {/if}
              </div>
            </div>

            <div class={["flex", "items-center", "gap-2"]}>
              <p
                class={["w-16", "shrink-0", "text-xs", "text-muted-foreground"]}
              >
                剩余输入
              </p>
              <div
                class={[
                  "flex",
                  "min-h-14",
                  "flex-1",
                  "flex-nowrap",
                  "items-center",
                  "justify-start",
                  "gap-2",
                ]}
              >
                {#each currentStep.remainingInput as token, index (index)}
                  <StackCell
                    label={token === END_SYMBOL ? "#" : token}
                    tone={index === 0 ? "top" : "normal"}
                  />
                {/each}
              </div>
            </div>
          </div>
        </div>

        <div class={["mt-3", "text-sm"]}>
          <span class={["font-medium"]}>
            读到 {currentStep.currentInput === END_SYMBOL
              ? "#"
              : currentStep.currentInput}：
          </span>
          <span
            class={currentStep.action.kind === "error"
              ? "text-destructive"
              : ""}
          >
            {describeAction(currentStep)}
          </span>
        </div>
      </div>

      <div class={["px-6", "pt-8", "pb-2"]}>
        <p class={["truncate", "text-sm", "font-semibold"]}>历史记录</p>
      </div>
      <ParseStepsTable {table} {steps} {current} />
    {/if}
  {/if}

  <div
    class={[
      "sticky",
      "bottom-0",
      "z-9",
      "mt-auto",
      "min-h-14",
      "px-6",
      "flex",
      "flex-wrap",
      "items-center",
      "justify-between",
      "gap-4",
      "bg-background/80",
      "backdrop-blur-xs",
    ]}
  >
    <Button
      variant="secondary"
      size="icon"
      aria-label="设置"
      title="设置"
      onclick={() => {
        settingsOpen = true;
      }}
    >
      <RiSettings3Line />
    </Button>
    {#if result !== null}
      <div class={["flex", "items-center", "gap-2"]}>
        <Button
          variant="secondary"
          size="icon"
          aria-label="重置"
          title="重置"
          disabled={current === 0}
          onclick={resetPlayback}
        >
          <RiRestartLine />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="上一步"
          title="上一步"
          disabled={current === 0}
          onclick={goToPreviousStep}
        >
          <RiArrowLeftSLine />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="下一步"
          title="下一步"
          disabled={isAtLastStep}
          onclick={goToNextStep}
        >
          <RiArrowRightSLine />
        </Button>
        {#if isAtLastStep}
          <Button onclick={restartPlayback}>
            <RiPlayLine />
            重播
          </Button>
        {:else}
          <Button onclick={togglePlayback}>
            {#if playing}
              <RiPauseLine />
              暂停
            {:else}
              <RiPlayLine />
              播放
            {/if}
          </Button>
        {/if}
      </div>
    {/if}
  </div>
</div>

<Drawer.Root bind:open={settingsOpen}>
  <Drawer.Content class={["px-8", "h-[50vh]"]}>
    <Drawer.Title class={["px-4", "py-8"]}>设置</Drawer.Title>
    <div class={["h-full", "px-4"]}>
      <div class={["flex", "flex-col", "gap-3", "w-full"]}>
        <div class={["flex", "flex-col", "gap-3"]}>
          <Label for="parse-symbol-string">符号串</Label>
          <Input
            id="parse-symbol-string"
            bind:value={input}
            placeholder="id + id * id"
            onkeydown={(event) => {
              if (event.key === "Enter") {
                handleSave();
              }
            }}
          />
          <p class={["text-sm", "text-muted-foreground"]}>
            以空白分隔终结符，空输入用于 ε 文法。
          </p>
        </div>
      </div>
    </div>
    <Drawer.Footer class={["px-4", "py-8"]}>
      <Button onclick={handleSave}>开始分析</Button>
    </Drawer.Footer>
  </Drawer.Content>
</Drawer.Root>
