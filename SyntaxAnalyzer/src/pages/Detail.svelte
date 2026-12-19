<script lang="ts">
  import { RiCloseLine } from "remixicon-svelte";
  import { getOverview } from "@/common/overview";
  import { buildAnalysisTable } from "@/common/table";
  import { parseRawGrammar, type RawGrammar } from "@/common/types";
  import { Button } from "$lib/components/ui/button";
  import * as Tabs from "$lib/components/ui/tabs";
  import ActionGotoTab from "./action-goto/ActionGotoTab.svelte";
  import OverviewTab from "./overview/OverviewTab.svelte";
  import ParseTab from "./parse/ParseTab.svelte";
  import SourceTab from "./source/SourceTab.svelte";
  import { buildStates, buildTransitions, processLut } from "@/common/lr";

  let {
    name,
    size,
    raw,
    onclose,
  }: {
    name: string;
    size: number;
    raw: RawGrammar;
    onclose: () => void;
  } = $props();

  const tabOptions = [
    { value: "overview", label: "概览" },
    { value: "action-goto", label: "ACTION/GOTO" },
    { value: "steps", label: "解析过程" },
    { value: "source", label: "源代码" },
  ];

  let activeTab = $state("overview");

  const grammar = $derived(parseRawGrammar(raw));
  const lut = $derived(processLut(grammar));
  const states = $derived(buildStates(grammar, lut));
  const transitions = $derived(buildTransitions(grammar, lut));
  const table = $derived(buildAnalysisTable(grammar));
  const overview = $derived(getOverview(grammar, table));
  const productions = $derived(
    grammar.productions.filter((production) => production.id !== -1),
  );
</script>

<div
  class={[
    "z-9",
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
    <Tabs.Root bind:value={activeTab} class={["w-full"]}>
      <Tabs.List>
        {#each tabOptions as tab (tab.value)}
          <Tabs.Trigger value={tab.value}>{tab.label}</Tabs.Trigger>
        {/each}
      </Tabs.List>
    </Tabs.Root>
  </div>
  <Button variant="ghost" size="icon" aria-label="关闭" onclick={onclose}>
    <RiCloseLine />
  </Button>
</div>

{#if activeTab === "overview"}
  <OverviewTab
    start={raw.start}
    {overview}
    terminals={raw.terminals}
    nonterminals={raw.nonterminals}
    {productions}
    {lut}
    {states}
    {transitions}
  />
{/if}
{#if activeTab === "action-goto"}
  <ActionGotoTab {table} nonterminals={raw.nonterminals} />
{/if}
{#if activeTab === "steps"}
  <ParseTab {table} />
{/if}
{#if activeTab === "source"}
  <SourceTab {raw} {grammar} />
{/if}
