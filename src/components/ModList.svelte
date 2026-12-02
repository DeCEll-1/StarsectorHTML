<!--
  this component handles:
  selectedMod
-->

<script lang="ts">
  import { OverlayScrollbarsComponent } from "overlayscrollbars-svelte";
  import "../css/element-list.css";
  import { resolveModImagePath } from "../lib/Utils";

  let {
    mods,
    selectedMod = $bindable(null),
  }: { mods: ModInfo[]; selectedMod?: ModInfo | null } = $props();

  function changeMods(mod: ModInfo) {
    selectedMod = mod;
  }
</script>

<!-- TODO: implement accessability thingamajigs like go to bottom go to top here -->
<div
  class="offset codex-border codex-border-open-right element-list d-flex"
  style="padding-right: 0.75rem;"
>
  <div class="header">Indexed Mods</div>
  <OverlayScrollbarsComponent
    options={{
      overflow: {
        x: "hidden",
        y: "scroll",
      },
      scrollbars: {
        theme: "starsector-scrollbar-theme",
        visibility: "visible",
        autoHide: "never",
        dragScroll: true,
        clickScroll: true,
        pointers: ["mouse", "touch", "pen"],
      },
    }}
    style="height: 100%;"
  >
    <ul>
      {#each mods as mod}
        <li>
          <button
            type="button"
            class="rounded-start-1"
            class:element-highlight={selectedMod?.id === mod.id}
            onclick={() => changeMods(mod)}
          >
            <div>
              <img
                alt={resolveModImagePath(mod.icon, mod)}
                src={resolveModImagePath(mod.icon, mod)}
              />
            </div>
            <div>
              <div>{mod.name}</div>
              <div>{mod.author}</div>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </OverlayScrollbarsComponent>
</div>

<style>
  .offset {
    transform: translateX(8px);
    z-index: 100;
  }
</style>
