<!--
  this component handles:
  selectedView
-->

<script lang="ts">
  import {
    CODEX_ICON_SHIPS,
    CODEX_ICON_STATIONS,
    CODEX_ICON_WEAPONS,
    ICON_CODEX_ARROW_UP,
  } from "../lib/Constants";
  import {
    firstNonEmpty,
    getSearchBarPlaceholder,
    resolveModImagePath,
  } from "../lib/Utils";
  import { ViewStateFactory, ViewType, type ViewState } from "../lib/Viewtypes";
  import "../css/element-list.css";
  import {
    getShipCandidates,
    type ShipCandidate,
  } from "../lib/Views/ShipViewUtils";
  import "overlayscrollbars/overlayscrollbars.css";
  import { OverlayScrollbarsComponent } from "overlayscrollbars-svelte";
  import { navState } from "../lib/Navigation.svelte";
  import { getWeaponCandidates } from "../lib/Views/WeaponViewUtils";
  import { gameData, getBarrelRenderingData } from "../lib/GameData";
  import { onMount, tick } from "svelte";

  let {
    selectedMod,
    selectedView = $bindable(ViewStateFactory.none),
  }: {
    selectedMod: ModInfo;
    selectedView: ViewState;
  } = $props();

  let selectedItemId: string = $derived.by(() => {
    const viewType = selectedView.type;
    switch (viewType) {
      case ViewType.None:
        return "";
      case ViewType.Ship:
      case ViewType.Station:
        return selectedView.skin
          ? selectedView.skin.skinHullId
          : selectedView.ship!.hullId;
      case ViewType.Weapon:
        return selectedView.csv!.id;
      default:
        return "";
    }
  });

  //#region selections

  const selectShip = (csv: ShipCSV, ship?: ShipJSON, skin?: Skin) => {
    const shipId = skin ? skin.skinHullId : csv.id;
    navState.selectShipById(shipId, navState.selectedMod.id);
  };

  const selectStation = (csv: ShipCSV, ship?: ShipJSON, skin?: Skin) => {
    const stationId = skin ? skin.skinHullId : csv.id;
    navState.selectShipById(stationId, navState.selectedMod.id);
  };

  const selectWeapon = (csv: WeaponCSV, weapon: WeaponJson) => {
    navState.selectWeaponByID(csv.id, navState.selectedMod.id);
  };

  //#endregion

  type ListElement = {
    iconClass?: string;
    imageClass?: string;
    icon: string;
    name: string;
    id: string;
    data?: any;
    subtitle?: string;
    onClick?: () => void;
  };

  const ListGenerator = {
    [ViewType.None]: (modId: string): ListElement[] => {
      return [
        {
          icon: CODEX_ICON_SHIPS,
          name: "Ships",
          id: "Ships",
          onClick: () => {
            const candidates = getShipCandidates(filter, modId, true);
            if (candidates?.length) {
              selectShip(
                candidates[0].csv,
                candidates[0].ship,
                candidates[0].skin,
              );
            } else {
              selectedView = ViewStateFactory.shipn;
            }
          },
        },
        {
          icon: CODEX_ICON_STATIONS,
          name: "Stations",
          id: "Stations",
          onClick: () => {
            const candidates = getShipCandidates(filter, modId, true, true);
            if (candidates?.length) {
              selectStation(
                candidates[0].csv,
                candidates[0].ship,
                candidates[0].skin,
              );
            } else {
              selectedView = ViewStateFactory.stationn;
            }
          },
        },
        {
          icon: CODEX_ICON_WEAPONS,
          name: "Weapons",
          id: "Weapons",
          onClick: () => {
            const candidates = getWeaponCandidates(filter, modId, true);
            if (candidates?.length) {
              selectWeapon(candidates[0].weapon_data, candidates[0].weapon);
            } else {
              selectedView = ViewStateFactory.weaponn;
            }
          },
        },
      ];
    },

    [ViewType.Ship]: (modId: string): ListElement[] => {
      return getShipCandidates(filter, modId).map((s) => {
        const id = s.type === "ship" ? s.ship.hullId : s.skin.skinHullId;
        const hullName = firstNonEmpty(
          s.csv?.name,
          s.skin?.hullName,
          s.ship?.hullName,
        );
        const spritePath =
          (s.type === "ship" ? s.ship.spriteName : s.skin.spriteName) ||
          s.ship.spriteName;

        if (!spritePath) {
          throw new Error(
            "Could not find sprite for ship: " + JSON.stringify(s),
          );
        }

        return {
          icon: spritePath,
          name: hullName,
          id: `${id}`,
          data: s,
          subtitle: s.csv.designation,
          onClick: () => selectShip(s.csv, s.ship, s.skin),
        };
      });
    },

    [ViewType.Station]: (modId: string): ListElement[] => {
      return getShipCandidates(filter, modId, false, true).map((s) => {
        const id = s.type === "ship" ? s.ship.hullId : s.skin.skinHullId;
        const hullName = firstNonEmpty(
          s.csv?.name,
          s.skin?.hullName,
          s.ship?.hullName,
        );
        const spritePath =
          (s.type === "ship" ? s.ship.spriteName : s.skin.spriteName) ||
          s.ship.spriteName;

        if (!spritePath) {
          throw new Error(
            "Could not find sprite for station: " + JSON.stringify(s),
          );
        }

        return {
          icon: spritePath,
          name: hullName,
          id: `${id}`,
          data: s,
          subtitle: s.csv.designation,
          onClick: () => selectStation(s.csv, s.ship, s.skin),
        };
      });
    },

    [ViewType.Weapon]: (modId: string): ListElement[] => {
      return getWeaponCandidates(filter, modId, false).map((s) => {
        const id = s.weapon_data.id;
        const weaponName = s.weapon_data.name;
        const spritePath = firstNonEmpty(
          s.weapon.turretSprite,
          s.weapon.hardpointSprite,
        );

        if (!spritePath) {
          throw new Error(
            "Could not find sprite for weapon: " + JSON.stringify(s),
          );
        }

        let iconClass = "svg-weapon-overlay ";

        iconClass += `${firstNonEmpty(s.weapon?.mountTypeOverride, s.weapon.type)[0].toUpperCase() + "_" + s.weapon.size[0].toUpperCase()}`;

        return {
          imageClass: "weapon-layer",
          iconClass: iconClass,
          icon: spritePath,
          name: weaponName,
          id: `${id}`,
          data: s,
          subtitle: s.weapon.size,
          onClick: () => selectWeapon(s.weapon_data, s.weapon),
        };
      });
    },
  };

  //#region elements

  let elements: ListElement[] = $derived.by(() => {
    const viewType = selectedView.type;
    const modId = selectedMod.id;

    return ListGenerator[viewType](modId);
  });

  //#endregion
  let searchInput: HTMLInputElement | undefined = $state();
  let goUpButton: HTMLButtonElement | undefined = $state();
  let list: HTMLUListElement | undefined = $state();
  let filter: string = $state("");
  let cycleIndex: number = $state(0);
  let previousKey: string = $state("");

  function handleKeydown(
    event: KeyboardEvent & { currentTarget: EventTarget & Window },
  ) {
    if (!searchInput || elements.length == 0) return;

    if (document.activeElement === searchInput) return;

    const key = event.key.toLocaleLowerCase();

    if (key.length != 1) return;

    const didPressSearchShortcut = key === "/" || key === '"' || key === "'";
    if (didPressSearchShortcut) {
      searchInput.focus();
      event.preventDefault();
      return;
    }

    if (true) {
      // if (listContainer?.contains(document.activeElement)) {

      if (previousKey != key) {
        previousKey = key;
        cycleIndex = 0;
      }

      let matchCount = 0;

      const isNthMatch = (s: ListElement) => {
        const startsWith = s.name.toLocaleLowerCase().startsWith(key);
        if (!startsWith) return false;
        if (matchCount == cycleIndex) {
          return true;
        } else {
          matchCount++;
        }
        return false;
      };

      let matchedIndex = elements.findIndex(isNthMatch);

      if (matchedIndex == -1) {
        cycleIndex = 0;
        matchCount = 0;
        matchedIndex = elements.findIndex(isNthMatch);
      }

      if (matchedIndex == -1) {
        return;
      }

      navState
        .getSelectionMethodByViewType()
        [selectedView.type]?.(elements[matchedIndex].id, selectedMod.id);
      const elementButtons = list?.querySelectorAll("li button");
      // we +1 here because ... exists
      const targetButton = elementButtons?.[
        matchedIndex + 1
      ] as HTMLButtonElement;
      targetButton?.scrollIntoView({ behavior: "smooth" });
      targetButton?.focus();
      cycleIndex++;
    }
  }

  let previousFocusedId: string = "";

  $effect(() => {
    const activeId = selectedItemId;
    const viewType = selectedView.type;

    if (!activeId || viewType === ViewType.None) {
      previousFocusedId = "";
      return;
    }

    if (activeId === previousFocusedId) return;
    previousFocusedId = activeId;

    if (document.activeElement === searchInput) return;

    tick().then(() => {
      if (document.activeElement === searchInput) return;

      const target = list?.querySelector(
        "button.element-highlight",
      ) as HTMLButtonElement | null;

      target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      target?.focus({ preventScroll: true });
    });
  });
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  class="element-list d-flex codex-border codex-border-open-x vh-100"
  // bind:this={listContainer}
>
  <div class="header">
    {selectedView.type == ViewType.None ? "Select View" : selectedView.type}
  </div>

  <div class="position-relative">
    <div class="position-absolute w-100">
      <button
        type="button"
        class="skip-to-search-btn"
        onclick={() => searchInput?.focus()}
      >
        Skip to search
      </button>
    </div>
  </div>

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
    // bind:this={overlayScrollbarsComponent}
  >
    <ul tabindex="-1" bind:this={list}>
      {#if selectedView.type != ViewType.None}
        <li>
          <button
            type="button"
            bind:this={goUpButton}
            class="rounded-start-1"
            onclick={() => (selectedView = ViewStateFactory.none)}
          >
            <div>
              <img src={ICON_CODEX_ARROW_UP} alt={ICON_CODEX_ARROW_UP} />
            </div>
            <div>
              <div>...</div>
              <div></div>
            </div>
          </button>
        </li>
      {/if}
      {#each elements as item (`${item.id}`)}
        <li>
          <button
            type="button"
            class:element-highlight={item.id === selectedItemId}
            class="rounded-start-1"
            onclick={item.onClick}
          >
            <div class={item.iconClass ?? ""}>
              <div>
                <img
                  src={selectedView.type == ViewType.None
                    ? item.icon
                    : resolveModImagePath(item.icon, selectedMod)}
                  alt={item.name}
                  class={item.imageClass ?? ""}
                />
                {#if selectedView.type == ViewType.Weapon}
                  {#each gameData.barrelRenderingData.get(item.id) as barrel}
                    <img
                      class="projectile-layer"
                      src={barrel.image}
                      style="
                        --barrel-x: {barrel.xOffset}px;
                        --barrel-y: {-barrel.yOffset}px;
                        --angle: {barrel.angleOffset}deg;
                      "
                      alt="Projectile"
                    />
                  {/each}
                {/if}
              </div>
            </div>
            <div>
              <div>{item.name}</div>
              <div>{item.subtitle}</div>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </OverlayScrollbarsComponent>
  {#if selectedView.type != ViewType.None}
    <div class="input-container">
      <input
        bind:this={searchInput}
        id="search_bar_text_box"
        type="text"
        placeholder={getSearchBarPlaceholder(selectedView)}
        bind:value={filter}
        onkeydown={(e) => {
          if (e.key === "Escape") {
            e.currentTarget.blur();
          }
        }}
      />
    </div>

    <div class="position-relative">
      <div class="position-absolute w-100">
        <button
          type="button"
          class="skip-to-top-btn w-100"
          onclick={() => goUpButton?.focus()}
        >
          Go to top
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  @import "../css/mounts.css";
  @import "../css/lore.css";
  @import "../css/class-n-price.css";
  @import "../css/svg-weapon-overlay.css";

  .element-list {
    z-index: 200;
  }

  /* #region input */

  .input-container {
    margin-top: auto;
  }

  input[type="text"] {
    background-color: #0d272f;
    border: 1px solid #11303a;
    color: #a8dbfc;
    transition: all 0.5s ease;
    width: 100%;
  }

  input[type="text"]:focus {
    background-color: #10313b;
    border: 1px solid #1f5e70;
    outline: 0;
  }

  input[type="text"]::placeholder {
    transition: all 0.5s ease;
    color: #737373;
  }

  input[type="text"]:focus::placeholder {
    color: #a3a3a3;
  }

  /* #endregion */

  /* #region accessability */

  .skip-to-top-btn,
  .skip-to-search-btn {
    position: fixed;
    top: -9999px;
    left: -9999px;
    z-index: 999;
    color: var(--ui-text-light);
    border: none;
    font-size: larger;
  }

  .skip-to-search-btn:focus {
    position: absolute;
    background-color: black;
    margin-left: auto;
    top: 4px;
    right: 8px;
    width: min-content;
    text-wrap: nowrap;
  }

  .skip-to-top-btn:focus {
    position: inherit;
    background-color: var(--ui-blue-dark);
    top: -20px;
    left: 0px;
    width: 100%;
  }

  /* #endregion */
</style>
