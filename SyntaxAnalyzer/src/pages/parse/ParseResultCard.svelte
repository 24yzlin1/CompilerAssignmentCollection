<script lang="ts">
  import { RiCheckLine, RiErrorWarningLine } from "remixicon-svelte";
  import type { ParseResult } from "@/common/types";
  import * as Item from "$lib/components/ui/item";

  let { result }: { result: ParseResult } = $props();

  const stepCount = $derived(result.steps.length);
</script>

<div class={["flex", "flex-col", "gap-2", "px-6", "py-8"]}>
  <Item.Root variant="muted" class={["min-h-24"]}>
    <Item.Media
      variant="icon"
      class={["size-8", "rounded-lg", "bg-background"]}
    >
      {#if result.accepted}
        <RiCheckLine />
      {:else}
        <RiErrorWarningLine />
      {/if}
    </Item.Media>
    <Item.Content>
      <Item.Title>{result.accepted ? "接受" : "拒绝"}</Item.Title>
      {#if result.accepted}
        <Item.Description class={["line-clamp-none"]}>
          共 {stepCount} 步
        </Item.Description>
      {:else if result.error}
        <Item.Description class={["line-clamp-none"]}>
          {result.error.message}
        </Item.Description>
        <dl
          class={[
            "grid",
            "grid-cols-[auto_1fr]",
            "gap-x-4",
            "gap-y-1",
            "pt-1",
            "text-xs",
            "text-muted-foreground",
          ]}
        >
          <dt>失败位置</dt>
          <dd class={["font-mono"]}>{result.error.position}</dd>
          <dt>当前 token</dt>
          <dd class={["font-mono"]}>{result.error.token || "无"}</dd>
          <dt>期望 token</dt>
          <dd class={["font-mono"]}>
            {result.error.expected.join("  ") || "无"}
          </dd>
        </dl>
      {/if}
    </Item.Content>
  </Item.Root>
</div>
