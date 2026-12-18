<script lang="ts">
  import { RiCloseLine } from "remixicon-svelte";
  import { getOverview } from "@/common/overview";
  import { buildAnalysisTable } from "@/common/table";
  import { parseRawGrammar, type RawGrammar } from "@/common/types";
  import { Button } from "$lib/components/ui/button";
  import * as Tabs from "$lib/components/ui/tabs";
  import ActionGotoPanel from "$lib/components/ActionGotoPanel.svelte";
  import OverviewPanel from "$lib/components/OverviewPanel.svelte";
  import ParsePanel from "$lib/components/ParsePanel.svelte";
  import SourcePanel from "$lib/components/SourcePanel.svelte";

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

  let tab = $state("overview");

  const grammar = $derived(parseRawGrammar(raw));
  const table = $derived(buildAnalysisTable(grammar));
  const overview = $derived(getOverview(grammar, table));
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

  <Tabs.Content value="overview">
    <OverviewPanel
      overview={overview}
      name={name}
      size={size}
      start={raw.start}
      terminals={raw.terminals}
      nonterminals={raw.nonterminals}
    />
  </Tabs.Content>

  <Tabs.Content value="action-goto">
    <ActionGotoPanel table={table} nonterminals={raw.nonterminals} />
  </Tabs.Content>

  <Tabs.Content value="steps">
    <ParsePanel table={table} />
  </Tabs.Content>

  <Tabs.Content value="source">
    <SourcePanel raw={raw} grammar={grammar} />
  </Tabs.Content>
</Tabs.Root>
