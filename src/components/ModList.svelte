<!--
  this component handles:
  selectedMod
-->

<script lang="ts">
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
<div class="offset codex-border codex-border-open-right element-list d-flex">
  <div class="header rounded-start-1">Indexed Mods</div>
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
</div>

<style>
  .offset {
    transform: translateX(8px);
    z-index: 100;
  }
</style>
