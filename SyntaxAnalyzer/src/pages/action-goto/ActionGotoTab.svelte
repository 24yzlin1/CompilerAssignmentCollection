<script lang="ts">
  import type { AnalysisTable } from "@/common/types";
  import ActionTable from "./ActionTable.svelte";
  import ConflictCard from "./ConflictCard.svelte";
  import GotoTable from "./GotoTable.svelte";

  let {
    table,
    nonterminals,
  }: {
    table: AnalysisTable;
    nonterminals: string[];
  } = $props();
</script>

<div class={["flex", "flex-col"]}>
  <ConflictCard conflicts={table.conflicts} />
  <ActionTable {table} />
  <GotoTable {table} {nonterminals} />
</div>
