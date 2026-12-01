<script lang="ts">
  //#region imports
  import ElementList from "./components/ElementList.svelte";
  import ModList from "./components/ModList.svelte";
  import ShipView from "./components/ViewComponents/ShipView.svelte";
  import EmptyView from "./components/ViewComponents/EmptyView.svelte";
  import Enumerable from "linq";
  import { gameData } from "./lib/GameData";
  import { ViewStateFactory, ViewType, type ViewState } from "./lib/Viewtypes";
  import { navState } from "./lib/Navigation.svelte";
  import { OverlayScrollbars, ClickScrollPlugin } from "overlayscrollbars";
  import WeaponView from "./components/ViewComponents/WeaponView.svelte";
    import { onMount } from "svelte";
  navState.init();

  if (typeof window !== "undefined") {
    (window as any).gameData = gameData;
    (window as any).navState = navState;
    (window as any).createList = () => {
      const candidates = [];
      
    };
  }
  OverlayScrollbars.plugin(ClickScrollPlugin);
  onMount(() => {
    if (!window.location.href.includes("AutoGen")) return;

    const urlPaths = new URL(window.location.href).pathname
      .split("/")
      .filter((s) => s != "");

    if (urlPaths.length != 6) return;

    const [mod, type, itemId] = urlPaths.slice(-3);

    navState.getSelectionMethodByViewType()?.[type as ViewType]?.(itemId, mod);
  });
  //#endregion
</script>

<div
  class="grid-container{navState.viewOnly ? '-view-only' : ''} font-victor-mono"
  style={navState.w ? "--main-view-width: " + navState.w! + "px" : ""}
>
  <div></div>
  {#if !navState.viewOnly}
    <ModList
      mods={Enumerable.from(gameData.mods)
        .orderBy((s) => s.name)
        .toArray()}
      bind:selectedMod={navState.selectedMod}
    />
    <ElementList
      selectedMod={navState.selectedMod}
      bind:selectedView={navState.selectedView}
    />
  {/if}
  {#if navState.selectedView.type == ViewType.None}
    <EmptyView></EmptyView>
  {:else if navState.selectedView.type === ViewType.Ship}
    <ShipView {...navState.selectedView} />
  {:else if navState.selectedView.type === ViewType.Station}
    <ShipView {...navState.selectedView} />
  {:else if navState.selectedView.type === ViewType.Weapon}
    <WeaponView {...navState.selectedView} />
  {/if}
  <div></div>
</div>

<style>
  .grid-container {
    display: grid;
    grid-auto-columns: 1fr;
    grid-template-columns:
      1fr
      var(--mod-list-width) var(--search-results-width) var(--main-view-width)
      1fr;
    grid-template-rows: 1fr;
    gap: 0px 0px;
    grid-template-areas: ". . . . .";

    height: 100%;
    min-height: 100vh;
  }

  .grid-container-view-only {
    display: grid;
    grid-auto-columns: 1fr;
    grid-template-columns:
      1fr
      var(--main-view-width)
      1fr;
    grid-template-rows: 1fr;
    gap: 0px 0px;
    grid-template-areas: ". . .";

    height: 100%;
    min-height: 100vh;
  }
</style>
