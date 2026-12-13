<script lang="ts">
  import { parseSrt, tidySubtitles, type Subtitle } from "@/common/srt";
  import Detail from "./pages/Detail.svelte";
  import ErrorPage from "./pages/Error.svelte";
  import Home from "./pages/Home.svelte";

  type View =
    | { kind: "home" }
    | { kind: "error"; message: string }
    | { kind: "detail"; name: string; subtitles: Subtitle[]; shift: number };

  let view = $state<View>({ kind: "home" });

  async function load(file: File) {
    try {
      const subtitles = parseSrt(await file.text());

      if (!subtitles.length) {
        throw new Error("文件中没有可解析的字幕条目");
      }

      view = { kind: "detail", name: file.name, subtitles, shift: 0 };
    } catch (error) {
      view = {
        kind: "error",
        message: error instanceof Error ? error.message : "无法读取该文件",
      };
    }
  }

  function goHome() {
    view = { kind: "home" };
  }

  function tidy() {
    if (view.kind === "detail") {
      view = { ...view, subtitles: tidySubtitles(view.subtitles) };
    }
  }
</script>

<main class={["min-h-dvh"]}>
  <header
    class={[
      "sticky",
      "top-0",
      "z-9",
      "flex",
      "h-14",
      "items-center",
      "justify-between",
      "bg-background/80",
      "px-6",
      "backdrop-blur-xs",
    ]}
  >
    <p class={["text-sm", "font-semibold"]}>
      {#if view.kind === "detail"}
        {view.name}
      {:else}
        Subtitle
      {/if}
    </p>
  </header>

  {#if view.kind === "home"}
    <Home onload={load} />
  {/if}
  {#if view.kind === "error"}
    <ErrorPage message={view.message} onback={goHome} />
  {/if}
  {#if view.kind === "detail"}
    <Detail
      name={view.name}
      subtitles={view.subtitles}
      bind:shift={view.shift}
      ontidy={tidy}
      onclose={goHome}
    />
  {/if}
</main>
