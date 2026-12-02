<script lang="ts">
  //#region imports
  import ElementList from "./components/ElementList.svelte";
  import ModList from "./components/ModList.svelte";
  import ShipView from "./components/ViewComponents/ShipView.svelte";
  import EmptyView from "./components/ViewComponents/EmptyView.svelte";
  import WeaponView from "./components/ViewComponents/WeaponView.svelte";
  import Enumerable from "linq";
  import { gameData, loadGameData } from "./lib/GameData";
  import { ViewType } from "./lib/Viewtypes";
  import { navState } from "./lib/Navigation.svelte";
  import { OverlayScrollbars, ClickScrollPlugin } from "overlayscrollbars";
  import { onMount } from "svelte";
  import {
    getShipCandidates,
    isStation,
    type ShipCandidate,
  } from "./lib/Views/ShipViewUtils";
  import { getWeaponCandidates } from "./lib/Views/WeaponViewUtils";

  let dataReady = $state(false);
  let loadError = $state<string | null>(null);

  if (typeof window !== "undefined") {
    // @ts-ignore
    window.gameData = gameData;
    // @ts-ignore
    window.navState = navState;
    // @ts-ignore
    window.createList = () => {
      let candidates: any[] = [];
      for (const element of gameData.modsMap.entries()) {
        const k = element[0];
        const shipMapper = (s: ShipCandidate) => {
          const isShipStation = isStation(s.csv);
          const type: ViewType = isShipStation
            ? ViewType.Station
            : ViewType.Ship;
          if (s.type == "ship") {
            return {
              modID: s.ship.owner,
              type: type,
              id: s.csv.id,
            };
          }
          return {
            modID: s.skin.owner,
            type: type,
            id: s.skin.skinHullId,
          };
        };
        candidates = candidates.concat(
          getShipCandidates("", k).map(shipMapper),
        );
        candidates = candidates.concat(
          getShipCandidates("", k, false, true).map(shipMapper),
        );
        candidates = candidates.concat(
          getWeaponCandidates("", k).map((s) => ({
            modID: s.weapon.owner,
            type: "Weapon",
            id: s.weapon_data.id,
          })),
        );
      }
      return candidates;
    };
  }

  OverlayScrollbars.plugin(ClickScrollPlugin);

  onMount(async () => {
    try {
      await loadGameData();
      navState.init();
      dataReady = true;
      //@ts-ignore
      window.dataReady = true;

      if (window.location.href.includes("AutoGen")) {
        const urlPaths = new URL(window.location.href).pathname
          .split("/")
          .filter((s) => s != "");

        if (urlPaths.length >= 6) {
          const [mod, type, itemId] = urlPaths.slice(-3);
          navState
            .getSelectionMethodByViewType()
            ?.[type as ViewType]?.(itemId, mod);
        }
      }
    } catch (err: unknown) {
      loadError = err instanceof Error ? err.message : String(err);
    }
  });
  //#endregion
</script>

{#if loadError}
  <div class="loading">Failed to load game data: {loadError}</div>
{:else if !dataReady}
  <div class="loading">Loading game data...</div>
{:else}
  <div
    class="grid-container{navState.viewOnly
      ? '-view-only'
      : ''} font-victor-mono"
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
{/if}

<style>
  .loading {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: xx-large;
  }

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
