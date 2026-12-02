<script lang="ts">
  import type { Snippet } from "svelte";
  import { navState } from "../../lib/Navigation.svelte";

  let {
    headerText,
    children,
  }: { headerText: string | undefined; children?: Snippet } = $props();
</script>

<div
  class="codex-border {navState.viewOnly ? '' : 'codex-border-open-left'}"
  style="max-height: 100vh;"
>
  <div class:zaza-spacing={!navState.viewOnly} class="header">
    {headerText ?? "undefined"}
  </div>
  <div class:zaza-spacing={!navState.viewOnly}>
    {@render children?.()}
  </div>
</div>

<style>
  .zaza-spacing {
    width: calc(100% - 4px);
    margin-left: 4px;
  }
</style>
