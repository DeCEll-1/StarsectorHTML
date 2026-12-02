import { ViewStateFactory, ViewType, type ViewState } from "./Viewtypes";
import { gameData } from "./GameData";
import { getShipCandidates } from "./Views/ShipViewUtils";
import { getWeaponCandidates } from "./Views/WeaponViewUtils";
import { firstNonEmpty } from "./Utils";

type HistoryNavState =
  | { kind: "none"; }
  | { kind: "ship"; id: string; modID: string; }
  | { kind: "weapon"; id: string; modID: string; };

class NavigationState {
  //@ts-ignore
  selectedView: ViewState = $state<ViewState>();
  //@ts-ignore
  selectedMod: ModInfo = $state<ModInfo>();
  #viewOnly: boolean = false;
  #noDescription: boolean = false;
  #noShareButton: boolean = false;
  #w: number | undefined = undefined;

  init() {
    this.selectedView = ViewStateFactory.none;
    this.selectedMod = gameData.mods.find((s) => s.id == "starsector-core")!;

    if (typeof window !== "undefined") {
      window.addEventListener("popstate", this.handlePopState);
    }
    const params = new URLSearchParams(window.location.search.toLowerCase());
    this.#viewOnly = params.has("viewonly");
    this.#noDescription = params.has("nodescription");
    this.#noShareButton = params.has("nosharebutton");
    const wParam = params.get("w");
    this.#w = wParam !== null ? Number(wParam) : undefined;
  }

  private handlePopState = (event: PopStateEvent) => {
    const state = event.state as HistoryNavState | null;

    if (!state || state.kind === "none") {
      this.selectedView = ViewStateFactory.none;
      return;
    }

    if (state.kind === "ship") {
      this.selectShipById(state.id, state.modID, { updateHistory: false });
    } else if (state.kind === "weapon") {
      this.selectWeaponByID(state.id, state.modID, { updateHistory: false });
    }
  };

  selectShipById(shipId: string, modID: string, options: { updateHistory?: boolean; } = {}): boolean {
    const { updateHistory = true } = options;
    const target = [...getShipCandidates("", modID), ...getShipCandidates("", modID, false, true)].find(s => {
      if (s.skin) {
        return s.skin.skinHullId == shipId;
      }
      return s.csv.id == shipId;
    });

    if (target) {
      this.selectedMod = gameData.modsMap.get(modID)!;
      const historyState: HistoryNavState = { kind: "ship", id: shipId, modID };
      if (target.csv.hints.includes("STATION")) {
        this.selectedView = ViewStateFactory.station(target.csv, target.ship, target.skin);
        if (updateHistory) {
          const id = firstNonEmpty(target.skin?.skinHullId, target.csv.id);
          this.setEmbedPathUrl(
            `StarsectorHTMLEmbeds/AutoGen/Embeds/${modID}/Station/${id}`,
            "push",
            historyState,
          );
        }
      }
      else {
        this.selectedView = ViewStateFactory.ship(target.csv, target.ship, target.skin);
        if (updateHistory) {
          const id = firstNonEmpty(target.skin?.skinHullId, target.csv.id);
          this.setEmbedPathUrl(
            `StarsectorHTMLEmbeds/AutoGen/Embeds/${modID}/Ship/${id}`,
            "push",
            historyState,
          );
        }
      }
      return true;
    }

    console.warn(`Ship with ID "${shipId}" not found in mod "${modID}".`);
    return false;
  }

  selectWeaponByID(weaponId: string, modID: string, options: { updateHistory?: boolean; } = {}): boolean {
    const { updateHistory = true } = options;
    const target = getWeaponCandidates("", modID).find(s => {
      return s.weapon_data.id == weaponId;
    });

    if (target) {
      this.selectedMod = gameData.mods.find(s => s.id == modID)!;
      this.selectedView = ViewStateFactory.weapon(target.weapon_data, target.weapon);
      if (updateHistory) {
        const historyState: HistoryNavState = {
          kind: "weapon",
          id: weaponId,
          modID,
        };
        this.setEmbedPathUrl(
          `StarsectorHTMLEmbeds/AutoGen/Embeds/${modID}/Weapon/${target.weapon_data.id}`,
          "push",
          historyState,
        );
      } return true;
    }

    console.warn(`Weapon with ID "${weaponId}" not found in mod "${modID}".`);
    return false;
  }

  getSelectionMethodByViewType() {
    return {
      [ViewType.None]: undefined,
      [ViewType.Ship]: (id: string, modID: string) => this.selectShipById(id, modID),
      [ViewType.Station]: (id: string, modID: string) => this.selectShipById(id, modID),
      [ViewType.Weapon]: (id: string, modID: string) => this.selectWeaponByID(id, modID),
    };
  }

  setEmbedPathUrl(
    embedSubpath: string,
    mode: "replace" | "push" = "replace",
    state: HistoryNavState | null = null,
  ): string {
    const cleanSubpath = embedSubpath.replace(/^\/+/, "");
    const fullUrl = new URL(cleanSubpath, `${window.location.origin}/`).toString() + window.location.search;

    if (mode === "push") {
      window.history.pushState(state, "", fullUrl);
    } else {
      window.history.replaceState(state, "", fullUrl);
    }

    return fullUrl;
  }

  get viewOnly(): boolean { return this.#viewOnly; }
  get noDescription(): boolean { return this.#noDescription; }
  get noShareButton(): boolean { return this.#noShareButton; }
  get w(): number | undefined { return this.#w; }
}

export const navState = new NavigationState();