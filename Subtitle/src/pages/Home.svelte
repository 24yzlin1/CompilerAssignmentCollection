<script lang="ts">
  import { RiFileTextLine, RiUpload2Line } from "remixicon-svelte";
  import { Button } from "$lib/components/ui/button";
  import * as Empty from "$lib/components/ui/empty";

  const { onload }: { onload: (file: File) => void } = $props();

  let input = $state<HTMLInputElement>();

  function accept(files: FileList | null) {
    const file = files?.item(0);
    if (file) {
      onload(file);
    }
  }
</script>

<div class={["mx-auto", "max-w-3xl", "p-6"]}>
  <Empty.Root
    class={["h-[67vh]", "border-2", "border-border"]}
    ondragover={(event) => {
      event.preventDefault();
    }}
    ondrop={(event) => {
      event.preventDefault();
      accept(event.dataTransfer?.files ?? null);
    }}
  >
    <Empty.Header>
      <Empty.Media variant="icon">
        <RiFileTextLine />
      </Empty.Media>
      <Empty.Title>载入字幕文件</Empty.Title>
      <Empty.Description>
        拖拽 .srt 文件到这里，或从本地选择文件开始解析。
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
    accept=".srt"
    class={["hidden"]}
    onchange={(event) => accept(event.currentTarget.files)}
  />
</div>
