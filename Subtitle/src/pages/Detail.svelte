<script lang="ts">
  import {
    RiCloseLine,
    RiRestartLine,
    RiSave3Line,
    RiSortAsc,
    RiTimerLine,
  } from "remixicon-svelte";
  import * as Avatar from "$lib/components/ui/avatar";
  import { Badge } from "$lib/components/ui/badge";
  import { Button } from "$lib/components/ui/button";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
  import * as Item from "$lib/components/ui/item";
  import { Slider } from "$lib/components/ui/slider";
  import * as Tabs from "$lib/components/ui/tabs";
  import { shiftTime, toSrt, toTimeCode, type Subtitle } from "@/common/srt";

  let {
    name,
    subtitles,
    shift = $bindable(0),
    ontidy,
    onclose,
  }: {
    name: string;
    subtitles: Subtitle[];
    shift?: number;
    ontidy: () => void;
    onclose: () => void;
  } = $props();

  let tab = $state("parsed");

  const shifted = $derived(shiftTime(subtitles, shift));
  const source = $derived(toSrt(shifted));

  function save() {
    const url = URL.createObjectURL(
      new Blob([source], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }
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
        <Tabs.Trigger value="parsed">解析</Tabs.Trigger>
        <Tabs.Trigger value="source">代码</Tabs.Trigger>
      </Tabs.List>
    </div>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}
          <Button
            {...props}
            type="button"
            variant="ghost"
            size="icon"
            class={["relative", "shrink-0"]}
            aria-label="提前或延后字幕"
            title="提前或延后字幕"
          >
            <RiTimerLine />
            {#if shift !== 0}
              <Badge
                class={[
                  "absolute",
                  "-top-1.5",
                  "-right-1.5",
                  "h-4",
                  "min-w-4",
                  "rounded-full",
                  "px-1",
                  "text-[10px]",
                  "leading-none",
                ]}
              >
                {shift > 0 ? "+" : ""}{shift.toFixed(1)}s
              </Badge>
            {/if}
          </Button>
        {/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end">
        <DropdownMenu.Group>
          <div class={["px-3", "py-2", "h-9", "flex", "justify-center"]}>
            <Slider
              bind:value={shift}
              type="single"
              step={0.1}
              min={-25}
              max={25}
            />
          </div>
          <DropdownMenu.Item variant="destructive" onclick={() => (shift = 0)}>
            <RiRestartLine />归零
          </DropdownMenu.Item>
        </DropdownMenu.Group>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
    <Button variant="ghost" size="icon" aria-label="整理" onclick={ontidy}>
      <RiSortAsc />
    </Button>
    <Button variant="ghost" size="icon" aria-label="保存" onclick={save}>
      <RiSave3Line />
    </Button>
    <Button variant="ghost" size="icon" aria-label="关闭" onclick={onclose}>
      <RiCloseLine />
    </Button>
  </div>
  <Tabs.Content value="parsed">
    <div class={["px-2", "flex", "flex-col"]}>
      {#each shifted as subtitle, i (i)}
        <Item.Root>
          <Item.Media class={["size-8"]}>
            <Avatar.Root class={["rounded-lg"]}>
              <Avatar.Fallback class={["font-mono"]}>
                {subtitle.index}
              </Avatar.Fallback>
            </Avatar.Root>
          </Item.Media>
          <Item.Content class={["overflow-hidden"]}>
            <Item.Title class={["line-clamp-1"]}>{subtitle.text}</Item.Title>
            <Item.Description class={["font-mono"]}>
              {toTimeCode(subtitle.start)} → {toTimeCode(subtitle.end)}
            </Item.Description>
          </Item.Content>
        </Item.Root>
      {/each}
    </div>
  </Tabs.Content>
  <Tabs.Content value="source">
    <div class={["px-6", "py-4"]}>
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
