<script lang="ts">
  import type { RawGrammar } from "@/common/types";
  import { parseGrammarJson } from "@/common/grammar";
  import Detail from "./pages/Detail.svelte";
  import ErrorPage from "./pages/Error.svelte";
  import Home from "./pages/Home.svelte";

  type View =
    | { kind: "home" }
    | { kind: "error"; message: string }
    | { kind: "detail"; name: string; size: number; grammar: RawGrammar };

  let view = $state<View>({ kind: "home" });

  async function load(file: File) {
    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("请选择 .json 格式的语法文件");
      }

      const grammar = parseGrammarJson(await file.text());
      view = { kind: "detail", name: file.name, size: file.size, grammar };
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
</script>

<main class={["min-h-dvh", "max-w-211", "mx-auto"]}>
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
    <p class={["truncate", "text-sm", "font-semibold"]}>
      {#if view.kind === "detail"}
        {view.name}
      {:else}
        Syntax Analyzer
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
    {#key view.grammar}
      <Detail
        name={view.name}
        size={view.size}
        raw={view.grammar}
        onclose={goHome}
      />
    {/key}
  {/if}
</main>
