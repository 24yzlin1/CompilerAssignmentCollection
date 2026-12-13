<script lang="ts">
  import { RiFileCodeLine, RiUpload2Line } from "remixicon-svelte";
  import { Button } from "$lib/components/ui/button";
  import * as Empty from "$lib/components/ui/empty";

  const { onload }: { onload: (file: File) => void } = $props();

  let input = $state<HTMLInputElement>();
  let dragDepth = $state(0);

  function accept(files: FileList | null) {
    const file = files?.item(0);
    if (file) {
      onload(file);
    }
  }

  function handleDragEnter(event: DragEvent) {
    event.preventDefault();
    dragDepth += 1;
  }

  function handleDragLeave(event: DragEvent) {
    event.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragDepth = 0;
    accept(event.dataTransfer?.files ?? null);
  }
</script>

<div class={["mx-auto", "max-w-3xl", "p-6"]}>
  <Empty.Root
    class={[
      "h-[67vh]",
      "border-2",
      "transition-colors",
      dragDepth > 0 ? "border-primary bg-muted/60" : "border-border",
    ]}
    ondragover={(event) => {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
      }
    }}
    ondragenter={handleDragEnter}
    ondragleave={handleDragLeave}
    ondrop={handleDrop}
  >
    <Empty.Header>
      <Empty.Media variant="icon">
        <RiFileCodeLine />
      </Empty.Media>
      <Empty.Title>载入语法文件</Empty.Title>
      <Empty.Description>
        拖拽 .json 语法文件到这里，或从本地选择文件开始分析。
      </Empty.Description>
    </Empty.Header>
    <Empty.Content>
      <Button onclick={() => input?.click()}>
        <RiUpload2Line />
        选择文件
      </Button>
    </Empty.Content>
  </Empty.Root>
  <input
    bind:this={input}
    type="file"
    accept=".json,application/json"
    class={["hidden"]}
    onchange={(event) => {
      accept(event.currentTarget.files);
      event.currentTarget.value = "";
    }}
  />
</div>
