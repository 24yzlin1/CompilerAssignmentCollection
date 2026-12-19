<script lang="ts">
  interface Props {
    label: string;
    tone?: "normal" | "top";
    size?: "default" | "sm";
  }

  let { label, tone = "normal", size = "default" }: Props = $props();
</script>

<div
  class={[
    "inline-flex",
    "items-center",
    "justify-center",
    "whitespace-nowrap",
    "rounded-full",
    "border",
    "font-mono",
    "tabular-nums",
    "overflow-hidden",
    size === "sm" ? "h-7 w-7 px-2 text-xs" : "h-14 w-14 px-3 text-sm",
    tone === "top"
      ? "border-primary bg-primary/10 font-semibold text-foreground"
      : "border-primary/40 bg-primary/5 text-foreground",
  ]}
>
  {label}
</div>
