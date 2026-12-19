<script lang="ts">
  import type { Component } from "svelte";
  import {
    RiArrowRightLine,
    RiErrorWarningLine,
    RiFlagLine,
    RiLinksLine,
    RiNodeTree,
    RiStackLine,
    RiText,
  } from "remixicon-svelte";
  import {
    START_SYMBOL,
    type GrammarOverview,
    type ItemSet,
    type LR0Transition,
    type Production,
  } from "@/common/types";
  import * as Avatar from "$lib/components/ui/avatar";
  import * as Item from "$lib/components/ui/item";
  import type { GrammarLutCollection } from "@/common/lr";

  interface StatEntry {
    id: string;
    label: string;
    value: string | number;
    icon: Component;
  }

  let {
    start,
    overview,
    terminals,
    nonterminals,
    productions,
    lut,
    states,
    transitions,
  }: {
    start: string;
    overview: GrammarOverview;
    terminals: string[];
    nonterminals: string[];
    productions: Production[];
    lut: GrammarLutCollection;
    states: ItemSet[];
    transitions: LR0Transition[];
  } = $props();

  const formatItem = (itemId: number): string => {
    const item = lut.itemById[itemId]!;
    const production = lut.productionById[item.productionId]!;
    const right = production.right;
    if (right.length === 0) {
      return `${production.left} → ε·`;
    }
    const before = right.slice(0, item.dotIndex).join(" ");
    const after = right.slice(item.dotIndex).join(" ");
    return `${production.left} → ${before}·${after}`.replaceAll(
      START_SYMBOL,
      "S'",
    );
  };

  const stats = $derived<StatEntry[]>([
    { id: "start", label: "起始符号", value: start, icon: RiFlagLine },
    {
      id: "terminals",
      label: "终结符",
      value: overview.terminalCount,
      icon: RiText,
    },
    {
      id: "nonterminals",
      label: "非终结符",
      value: overview.nonterminalCount,
      icon: RiNodeTree,
    },
    {
      id: "productions",
      label: "产生式",
      value: overview.productionCount,
      icon: RiArrowRightLine,
    },
    {
      id: "states",
      label: "状态",
      value: overview.stateCount,
      icon: RiStackLine,
    },
    {
      id: "conflicts",
      label: "冲突",
      value: overview.conflictCount,
      icon: RiErrorWarningLine,
    },
  ]);

  function formatProduction(production: Production): string {
    const right =
      production.right.length === 0 ? "ε" : production.right.join(" ");
    return `${production.left} → ${right}`;
  }
</script>

<div class={["flex", "flex-col"]}>
  <div class={["flex", "flex-col", "gap-2", "py-8"]}>
    <div class={["px-6"]}>
      <p class={["truncate", "text-sm", "font-semibold"]}>统计</p>
    </div>
    <div class={["px-6"]}>
      <Item.Root variant="muted" class={["flex-col", "items-stretch", "p-2"]}>
        {#each stats as stat (stat.id)}
          {@const StatIcon = stat.icon}
          <Item.Root class={["px-2"]}>
            <Item.Media
              variant="icon"
              class={["size-8", "rounded-lg", "bg-background"]}
            >
              <StatIcon />
            </Item.Media>
            <Item.Content>
              <Item.Title>{stat.label}</Item.Title>
              <Item.Description class={["font-mono", "text-foreground"]}>
                {stat.value}
              </Item.Description>
            </Item.Content>
          </Item.Root>
        {/each}
      </Item.Root>
    </div>
  </div>

  <div class={["flex", "flex-col", "gap-2", "py-8"]}>
    <div class={["px-6"]}>
      <p class={["truncate", "text-sm", "font-semibold"]}>符号</p>
    </div>
    <div class={["px-6"]}>
      <Item.Root variant="muted">
        <Item.Media variant="icon" class={["size-8"]}>
          <RiText />
        </Item.Media>
        <Item.Content>
          <Item.Title class={["line-clamp-1"]}>终结符</Item.Title>
          <Item.Description class={["line-clamp-[unset]"]}>
            {#each terminals as terminal (terminal)}
              <p class={["font-mono"]}>{terminal}</p>
            {/each}
          </Item.Description>
        </Item.Content>
      </Item.Root>
    </div>
    <div class={["px-6"]}>
      <Item.Root variant="muted">
        <Item.Media variant="icon" class={["size-8"]}>
          <RiNodeTree />
        </Item.Media>
        <Item.Content>
          <Item.Title class={["line-clamp-1"]}>非终结符</Item.Title>
          <Item.Description class={["line-clamp-[unset]"]}>
            {#each nonterminals as nonterminal (nonterminal)}
              <p class={["font-mono"]}>{nonterminal}</p>
            {/each}
          </Item.Description>
        </Item.Content>
      </Item.Root>
    </div>
    <div class={["px-6"]}>
      <Item.Root variant="muted">
        <Item.Media variant="icon" class={["size-8"]}>
          <RiArrowRightLine />
        </Item.Media>
        <Item.Content>
          <Item.Title class={["line-clamp-1"]}>产生式</Item.Title>
          <Item.Description class={["line-clamp-[unset]"]}>
            {#each productions as production (production.id)}
              <p class={["font-mono"]}>{formatProduction(production)}</p>
            {/each}
          </Item.Description>
        </Item.Content>
      </Item.Root>
    </div>
  </div>

  <div class={["flex", "flex-col", "gap-2", "py-8"]}>
    <div class={["px-6"]}>
      <p class={["truncate", "text-sm", "font-semibold"]}>状态</p>
    </div>
    <div class={["px-6"]}>
      <Item.Root variant="muted" class={["flex-col", "items-stretch", "p-2"]}>
        {#each states as state (state.id)}
          <Item.Root class={["px-2"]}>
            <Item.Media class={["size-8"]}>
              <Avatar.Root class={["rounded-lg"]}>
                <Avatar.Fallback class={["font-mono"]}>
                  I{state.id}
                </Avatar.Fallback>
              </Avatar.Root>
            </Item.Media>
            <Item.Content>
              {@const items = [...state.items]
                .map((id) => lut.itemById[id]!)
                .sort(
                  (left, right) =>
                    left.productionId - right.productionId ||
                    left.dotIndex - right.dotIndex,
                )
                .map((item) => formatItem(item.id))}
              <Item.Title class={["font-mono"]}>{items.length}项</Item.Title>
              <Item.Description class={["line-clamp-[unset]"]}>
                {#each items as item (item)}
                  <p class={["font-mono"]}>{item}</p>
                {/each}
              </Item.Description>
            </Item.Content>
          </Item.Root>
        {/each}
      </Item.Root>
    </div>
    <div class={["px-6"]}>
      <Item.Root variant="muted">
        <Item.Media variant="icon" class={["size-8"]}>
          <RiLinksLine />
        </Item.Media>
        <Item.Content>
          <Item.Title class={["line-clamp-1"]}>转移表</Item.Title>
          <Item.Description class={["line-clamp-[unset]"]}>
            {#each transitions as { from, symbol, to }, index (index)}
              <p class={["font-mono"]}>
                {`${symbol.padEnd(Math.max(...transitions.map(({ symbol }) => symbol.length)))}: I${from} → I${to}`}
              </p>
            {/each}
          </Item.Description>
        </Item.Content>
      </Item.Root>
    </div>
  </div>
</div>
