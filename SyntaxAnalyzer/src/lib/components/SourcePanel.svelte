<script lang="ts">
  import {
    END_SYMBOL,
    EPSILON_SYMBOL,
    START_SYMBOL,
    type Grammar,
    type RawGrammar,
  } from "@/common/types";
  import { Button } from "$lib/components/ui/button";

  let {
    raw,
    grammar,
  }: {
    raw: RawGrammar;
    grammar: Grammar;
  } = $props();

  let mode = $state<"raw" | "internal">("raw");

  const rawSource = $derived(JSON.stringify(raw, null, 2));
  const internal = $derived(() => ({
    terminals: [...grammar.terminals],
    nonterminals: [...grammar.nonterminals],
    start: grammar.start,
    productions: grammar.productions.map((production) => ({
      id: production.id,
      left: production.left,
      right: production.right,
      augmented: production.id === -1,
    })),
    itemCount: grammar.items.length,
    internalSymbols: [START_SYMBOL, END_SYMBOL, EPSILON_SYMBOL],
  }));
  const source = $derived(
    mode === "raw" ? rawSource : JSON.stringify(internal, null, 2),
  );
</script>

<div class={["mx-auto", "max-w-5xl", "p-6", "space-y-4"]}>
  <div class={["inline-flex", "gap-1", "rounded-lg", "border", "p-1"]}>
    <Button
      size="sm"
      variant={mode === "raw" ? "default" : "ghost"}
      onclick={() => {
        mode = "raw";
      }}
    >
      原始 JSON
    </Button>
    <Button
      size="sm"
      variant={mode === "internal" ? "default" : "ghost"}
      onclick={() => {
        mode = "internal";
      }}
    >
      内部结构
    </Button>
  </div>

  {#if mode === "internal"}
    <p class={["text-sm", "text-muted-foreground"]}>
      内部结构包含增广产生式与内部符号：id 为 -1 的产生式是增广产生式，__start__ / __end__ 为内部符号，items 仅显示总数。
    </p>
  {/if}

  <pre
    class={[
      "overflow-auto",
      "rounded-2xl",
      "bg-muted",
      "p-4",
      "text-xs",
      "leading-relaxed",
      "select-text",
    ]}
  ><code>{source}</code></pre>
</div>
