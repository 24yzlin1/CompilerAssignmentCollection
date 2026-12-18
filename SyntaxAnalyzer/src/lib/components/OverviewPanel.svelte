<script lang="ts">
  import type { GrammarOverview } from "@/common/types";

  let {
    overview,
    name,
    size,
    start,
    terminals,
    nonterminals,
  }: {
    overview: GrammarOverview;
    name: string;
    size: number;
    start: string;
    terminals: string[];
    nonterminals: string[];
  } = $props();

  function formatSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }
</script>

<div class={["mx-auto", "max-w-5xl", "p-6", "space-y-8"]}>
  <section class={["space-y-2"]}>
    <h2 class={["text-xs", "font-semibold", "uppercase", "text-muted-foreground"]}>
      文件
    </h2>
    <dl
      class={[
        "grid",
        "grid-cols-1",
        "gap-px",
        "overflow-hidden",
        "rounded-lg",
        "border",
        "bg-border",
        "sm:grid-cols-2",
      ]}
    >
      <div class={["bg-background", "p-4"]}>
        <dt class={["text-xs", "text-muted-foreground"]}>文件名</dt>
        <dd class={["mt-1", "truncate", "text-sm", "font-medium"]}>{name}</dd>
      </div>
      <div class={["bg-background", "p-4"]}>
        <dt class={["text-xs", "text-muted-foreground"]}>文件大小</dt>
        <dd class={["mt-1", "text-sm", "font-medium"]}>{formatSize(size)}</dd>
      </div>
    </dl>
  </section>

  <section class={["space-y-2"]}>
    <h2 class={["text-xs", "font-semibold", "uppercase", "text-muted-foreground"]}>
      文法统计
    </h2>
    <dl
      class={[
        "grid",
        "grid-cols-2",
        "gap-px",
        "overflow-hidden",
        "rounded-lg",
        "border",
        "bg-border",
        "sm:grid-cols-3",
        "lg:grid-cols-5",
      ]}
    >
      <div class={["bg-background", "p-4"]}>
        <dt class={["text-xs", "text-muted-foreground"]}>起始符号</dt>
        <dd class={["mt-1", "font-mono", "text-lg", "font-semibold"]}>
          {start}
        </dd>
      </div>
      <div class={["bg-background", "p-4"]}>
        <dt class={["text-xs", "text-muted-foreground"]}>终结符</dt>
        <dd class={["mt-1", "text-lg", "font-semibold"]}>
          {overview.terminalCount}
        </dd>
      </div>
      <div class={["bg-background", "p-4"]}>
        <dt class={["text-xs", "text-muted-foreground"]}>非终结符</dt>
        <dd class={["mt-1", "text-lg", "font-semibold"]}>
          {overview.nonterminalCount}
        </dd>
      </div>
      <div class={["bg-background", "p-4"]}>
        <dt class={["text-xs", "text-muted-foreground"]}>产生式</dt>
        <dd class={["mt-1", "text-lg", "font-semibold"]}>
          {overview.productionCount}
        </dd>
      </div>
      <div class={["bg-background", "p-4"]}>
        <dt class={["text-xs", "text-muted-foreground"]}>状态</dt>
        <dd class={["mt-1", "text-lg", "font-semibold"]}>
          {overview.stateCount}
        </dd>
      </div>
      <div class={["bg-background", "p-4"]}>
        <dt class={["text-xs", "text-muted-foreground"]}>冲突</dt>
        <dd class={["mt-1", "text-lg", "font-semibold"]}>
          {overview.conflictCount}
        </dd>
      </div>
    </dl>
  </section>

  <section class={["space-y-2"]}>
    <h2 class={["text-xs", "font-semibold", "uppercase", "text-muted-foreground"]}>
      符号
    </h2>
    <div class={["grid", "grid-cols-1", "gap-4", "sm:grid-cols-2"]}>
      <div class={["rounded-lg", "border", "p-4"]}>
        <h3 class={["text-xs", "font-semibold", "text-muted-foreground"]}>
          终结符
        </h3>
        <p class={["mt-2", "font-mono", "text-sm", "leading-relaxed"]}>
          {terminals.join("  ") || "无"}
        </p>
      </div>
      <div class={["rounded-lg", "border", "p-4"]}>
        <h3 class={["text-xs", "font-semibold", "text-muted-foreground"]}>
          非终结符
        </h3>
        <p class={["mt-2", "font-mono", "text-sm", "leading-relaxed"]}>
          {nonterminals.join("  ") || "无"}
        </p>
      </div>
    </div>
  </section>

  <section class={["space-y-2"]}>
    <h2 class={["text-xs", "font-semibold", "uppercase", "text-muted-foreground"]}>
      ε 产生式
    </h2>
    {#if overview.epsilonProductions.length > 0}
      <ul class={["divide-y", "rounded-lg", "border"]}>
        {#each overview.epsilonProductions as production (production.id)}
          <li
            class={[
              "flex",
              "items-center",
              "justify-between",
              "px-4",
              "py-2",
              "font-mono",
              "text-sm",
            ]}
          >
            <span>{production.text}</span>
            <span class={["text-xs", "text-muted-foreground"]}>
              # {production.id}
            </span>
          </li>
        {/each}
      </ul>
    {:else}
      <p
        class={[
          "rounded-lg",
          "border",
          "px-4",
          "py-3",
          "text-sm",
          "text-muted-foreground",
        ]}
      >
        无 ε 产生式
      </p>
    {/if}
  </section>
</div>
