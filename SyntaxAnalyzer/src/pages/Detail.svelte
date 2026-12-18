<script lang="ts">
  import {
    RiArrowRightLine,
    RiCloseLine,
    RiNodeTree,
    RiPlanetLine,
    RiText,
  } from "remixicon-svelte";
  import { parseRawGrammar, type RawGrammar } from "@/common/types";
  import { Button } from "$lib/components/ui/button";
  import * as Empty from "$lib/components/ui/empty";
  import * as Item from "$lib/components/ui/item";
  import * as Tabs from "$lib/components/ui/tabs";

  const { raw, onclose }: { raw: RawGrammar; onclose: () => void } = $props();

  let tab = $state("overview");

  // TODO: Feed the overview, ACTION/GOTO and parse panels from
  // `parseRawGrammar(raw)` and the LR(0) core in `src/common/lr.ts`.
  const source = $derived(JSON.stringify(raw, null, 2));
  const grammar = $derived(parseRawGrammar(raw));
  const productions = $derived(
    grammar.productions
      .filter(({ id }) => id !== -1)
      .map(
        ({ left, right }) =>
          `${left} → ${right.length ? right.join(" ") : "ε"}`,
      ),
  );
</script>

<!-- PLACEHOLDER(begin): shared construction placeholder for the unimplemented tabs. -->
{#snippet construction(description: string)}
  <div class={["mx-auto", "max-w-3xl", "p-6"]}>
    <Empty.Root class={["h-[67vh]"]}>
      <Empty.Header>
        <Empty.Media variant="icon">
          <RiPlanetLine />
        </Empty.Media>
        <Empty.Title>施工中</Empty.Title>
        <Empty.Description>{description}</Empty.Description>
      </Empty.Header>
    </Empty.Root>
  </div>
{/snippet}
<!-- PLACEHOLDER(end): delete this snippet when the last placeholder panel is replaced. -->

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
        <Tabs.Trigger value="overview">概览</Tabs.Trigger>
        <Tabs.Trigger value="action-goto">ACTION/GOTO</Tabs.Trigger>
        <Tabs.Trigger value="steps">解析过程</Tabs.Trigger>
        <Tabs.Trigger value="source">源代码</Tabs.Trigger>
      </Tabs.List>
    </div>
    <Button variant="ghost" size="icon" aria-label="关闭" onclick={onclose}>
      <RiCloseLine />
    </Button>
  </div>

  <!-- PLACEHOLDER(begin): temporary overview panel. -->
  <!-- TODO: Implement the grammar overview (statistics, symbol lists, productions). -->
  <Tabs.Content value="overview">
    <div class={["flex", "flex-col", "gap-2", "px-6", "py-8"]}>
      <div>
        <p class={["truncate", "text-sm", "font-semibold"]}>概述</p>
      </div>
      <Item.Root variant="muted">
        <Item.Media variant="icon" class={["size-8"]}>
          <RiText />
        </Item.Media>
        <Item.Content>
          <Item.Title class={["line-clamp-1"]}>终结符</Item.Title>
          <Item.Description class={["line-clamp-[unset]"]}>
            {#each grammar.terminals as terminal (terminal)}
              <p class={["font-mono"]}>{terminal}</p>
            {/each}
          </Item.Description>
        </Item.Content>
      </Item.Root>
      <Item.Root variant="muted">
        <Item.Media variant="icon" class={["size-8"]}>
          <RiNodeTree />
        </Item.Media>
        <Item.Content>
          <Item.Title class={["line-clamp-1"]}>非终结符</Item.Title>
          <Item.Description class={["line-clamp-[unset]"]}>
            {#each grammar.nonterminals as nonterminal (nonterminal)}
              <p class={["font-mono"]}>{nonterminal}</p>
            {/each}
          </Item.Description>
        </Item.Content>
      </Item.Root>
      <Item.Root variant="muted">
        <Item.Media variant="icon" class={["size-8"]}>
          <RiArrowRightLine />
        </Item.Media>
        <Item.Content>
          <Item.Title class={["line-clamp-1"]}>产生式</Item.Title>
          <Item.Description class={["line-clamp-[unset]"]}>
            {#each productions as production, index (index)}
              <p class={["font-mono"]}>{production}</p>
            {/each}
          </Item.Description>
        </Item.Content>
      </Item.Root>
    </div>
  </Tabs.Content>
  <!-- PLACEHOLDER(end): replace this panel when the grammar overview is implemented. -->

  <!-- PLACEHOLDER(begin): temporary ACTION/GOTO panel. -->
  <!-- TODO: Render the LR(0) ACTION/GOTO table produced by the analyzer core. -->
  <Tabs.Content value="action-goto">
    {@render construction("LR(0) 分析表视图正在建设中")}
  </Tabs.Content>
  <!-- PLACEHOLDER(end): replace this panel when the ACTION/GOTO table is wired up. -->

  <!-- PLACEHOLDER(begin): temporary parse-trace panel. -->
  <!-- TODO: Add symbol-string input and render the step-by-step parse trace. -->
  <Tabs.Content value="steps">
    {@render construction("逐步解析视图正在建设中")}
  </Tabs.Content>
  <!-- PLACEHOLDER(end): replace this panel when symbol input and step trace are wired up. -->

  <Tabs.Content value="source">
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
