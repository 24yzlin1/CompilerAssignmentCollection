<script lang="ts">
  import { RiCheckLine, RiErrorWarningLine } from "remixicon-svelte";
  import {
    END_SYMBOL,
    type Action,
    type Conflict,
    type ConflictKind,
  } from "@/common/types";
  import * as Item from "$lib/components/ui/item";

  let { conflicts }: { conflicts: Conflict[] } = $props();

  const kindLabels: Record<ConflictKind, string> = {
    "shift-reduce": "移进-归约冲突",
    "reduce-reduce": "归约-归约冲突",
    "accept-reduce": "接受-归约冲突",
  };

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
</script>

<div class={["flex", "flex-col", "gap-2", "py-8"]}>
  <div class={["px-6"]}>
    <Item.Root variant="muted" class={["min-h-24"]}>
      <Item.Media
        variant="icon"
        class={["size-8", "rounded-lg", "bg-background"]}
      >
        {#if conflicts.length > 0}
          <RiErrorWarningLine />
        {:else}
          <RiCheckLine />
        {/if}
      </Item.Media>
      <Item.Content>
        <Item.Title>
          {conflicts.length > 0 ? `共 ${conflicts.length} 个冲突` : "无冲突"}
        </Item.Title>
        <Item.Description class={["line-clamp-none"]}>
          {conflicts.length > 0
            ? "同一单元格存在多个动作时解析器会拒绝继续分析，详见下方冲突明细与 ACTION 表。"
            : "每个单元格最多只有一个动作，可作为确定性 LR(0) 分析表使用。"}
        </Item.Description>
      </Item.Content>
    </Item.Root>
  </div>
  <div class={["px-6"]}>
    {#if conflicts.length > 0}
      <Item.Root variant="muted" class={["flex-col", "items-stretch", "p-2"]}>
        {#each conflicts as conflict, position (position)}
          <Item.Root class={["px-2"]}>
            <Item.Media
              variant="icon"
              class={["size-8", "rounded-lg", "bg-background"]}
            >
              <RiErrorWarningLine />
            </Item.Media>
            <Item.Content>
              <Item.Title>
                状态 {conflict.state} · 符号
                <span class={["font-mono"]}>
                  {conflict.symbol === END_SYMBOL ? "#" : conflict.symbol}
                </span>
              </Item.Title>
              <Item.Description class={["line-clamp-none"]}>
                {kindLabels[conflict.kind]}：{conflict.actions
                  .map(actionLabel)
                  .join(" / ")}
              </Item.Description>
            </Item.Content>
          </Item.Root>
        {/each}
      </Item.Root>
    {/if}
  </div>
</div>
