<script lang="ts">
  import type { RawGrammar } from "@/common/types";
  import { parseGrammarJson } from "@/common/grammar";
  import Detail from "./pages/Detail.svelte";
  import ErrorPage from "./pages/Error.svelte";
  import Home from "./pages/Home.svelte";

  type View =
    | { kind: "home" }
    | { kind: "error"; message: string }
    | { kind: "detail"; name: string; grammar: RawGrammar };

  let view = $state<View>({ kind: "home" });

  async function load(file: File) {
    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("Please select a .json grammar file");
      }

      const grammar = parseGrammarJson(await file.text());
      view = { kind: "detail", name: file.name, grammar };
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
    <Detail raw={view.grammar} onclose={goHome} />
  {/if}
</main>
