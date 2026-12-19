<script lang="ts">
  import {
    END_SYMBOL,
    EPSILON_SYMBOL,
    START_SYMBOL,
    type Grammar,
    type RawGrammar,
  } from "@/common/types";
  import { Button } from "$lib/components/ui/button";
  import * as Tabs from "$lib/components/ui/tabs";

  let {
    raw,
    grammar,
  }: {
    raw: RawGrammar;
    grammar: Grammar;
  } = $props();

  let mode = $state<"raw" | "internal">("raw");

  const rawSource = $derived(JSON.stringify(raw, null, 2));
  const internal = $derived({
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
  });
  const source = $derived(
    mode === "raw" ? rawSource : JSON.stringify(internal, null, 2),
  );
</script>

<div
  class={[
    "z-9",
    "sticky",
    "top-28",
    "h-14",
    "px-6",
    "flex",
    "items-center",
    "gap-4",
    "bg-background/80",
    "backdrop-blur-xs",
  ]}
>
  <div class={["grow", "overflow-x-scroll", "overflow-y-hidden"]}>
    <Tabs.Root bind:value={mode} class={["w-full"]}>
      <Tabs.List>
        <Tabs.Trigger value="raw">原始 JSON</Tabs.Trigger>
        <Tabs.Trigger value="internal">内部结构</Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>
  </div>
</div>
<div class={["mx-auto", "max-w-5xl", "p-6"]}>
  <pre
    class={[
      "overflow-auto",
      "rounded-2xl",
      "bg-muted",
      "p-4",
      "text-xs",
      "leading-relaxed",
      "select-text",
    ]}><code>{source}</code></pre>
</div>
