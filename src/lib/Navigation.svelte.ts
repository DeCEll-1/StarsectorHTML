import { ViewStateFactory, ViewType, type ViewState } from "./Viewtypes";
import { gameData } from "./GameData";
import { getShipCandidates } from "./Views/ShipViewUtils";
import { getWeaponCandidates } from "./Views/WeaponViewUtils";

class NavigationState {
  selectedView = $state<ViewState>(ViewStateFactory.none);
  selectedMod = $state<ModInfo>(
    gameData.mods.find((s) => s.id == "starsector-core")!
  );

  selectShipById(shipId: string, modID: string): boolean {
    const target = getShipCandidates("", modID).find(s => {
      if (s.skin) {
        return s.skin.skinHullId == shipId;
      }
      return s.csv.id == shipId;
    });

    if (target) {
      this.selectedMod = gameData.mods.find(s => s.id == modID)!;
      if (target.csv.hints.includes("STATION"))
        this.selectedView = ViewStateFactory.station(target.csv, target.ship, target.skin);
      else
        this.selectedView = ViewStateFactory.ship(target.csv, target.ship, target.skin);
      return true;
    }

    console.warn(`Ship with ID "${shipId}" not found in mod "${modID}".`);
    return false;
  }

  selectWeaponByID(weaponId: string, modID: string): boolean {
    const target = getWeaponCandidates("", modID).find(s => {
      return s.weapon_data.id == weaponId;
    });

    if (target) {
      this.selectedMod = gameData.mods.find(s => s.id == modID)!;
      this.selectedView = ViewStateFactory.weapon(target.weapon_data, target.weapon);
      return true;
    }

    console.warn(`Weapon with ID "${weaponId}" not found in mod "${modID}".`);
    return false;
  }

  getSelectionMethodByViewType() {
    return {
      [ViewType.None]: undefined,
      [ViewType.Ship]: this.selectShipById,
      [ViewType.Station]: this.selectShipById,
      [ViewType.Weapon]: this.selectWeaponByID,
    };
  }
}

export const navState = new NavigationState();