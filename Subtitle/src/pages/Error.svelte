<script lang="ts">
  import { RiPlanetLine } from "remixicon-svelte";
  import { Button } from "$lib/components/ui/button";
  import * as Empty from "$lib/components/ui/empty";

  const { message, onback }: { message: string; onback: () => void } = $props();
</script>

<div class={["mx-auto", "max-w-3xl", "p-6"]}>
  <Empty.Root class={["h-[67vh]"]}>
    <Empty.Header>
      <Empty.Media variant="icon">
        <RiPlanetLine />
      </Empty.Media>
      <Empty.Title>字幕加载失败</Empty.Title>
      <Empty.Description>{message}</Empty.Description>
    </Empty.Header>
    <Empty.Content>
      <Button variant="secondary" onclick={onback}>返回</Button>
    </Empty.Content>
  </Empty.Root>
</div>
