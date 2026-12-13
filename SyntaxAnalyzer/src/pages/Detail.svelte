<script lang="ts">
  import { RiCloseLine } from "remixicon-svelte";
  import type { parseRawGrammar } from "@/common/types";
  import type { RawGrammar } from "@/common/types";
  import { Button } from "$lib/components/ui/button";
  import * as Tabs from "$lib/components/ui/tabs";

  const { raw, onclose }: { raw: RawGrammar; onclose: () => void } = $props();

  let tab = $state("code");

  const source = $derived(JSON.stringify(raw, null, 2));
  const grammar = $derived(parseRawGrammar(raw));
</script>

<Tabs.Root bind:value={tab}>
  <div
    class={[
      "sticky",
      "top-14",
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
      <Tabs.List>
        <Tabs.Trigger value="code">源代码</Tabs.Trigger>
      </Tabs.List>
    </div>
    <Button variant="ghost" size="icon" aria-label="关闭" onclick={onclose}>
      <RiCloseLine />
    </Button>
  </div>
  <Tabs.Content value="code">
    <div class={["px-6", "py-4", "space-y-4"]}>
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
  </Tabs.Content>
</Tabs.Root>
