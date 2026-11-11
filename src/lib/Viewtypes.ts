import ShipView from "../components/ViewComponents/ShipView.svelte";

export enum ViewType {
  None = "None",
  Ship = "Ship",
  Station = "Station",
  Weapon = "Weapon",
}

export type ViewState =
  | { type: ViewType.None; }
  | {
    type: ViewType.Ship;
    csv?: ShipCSV;
    ship?: ShipJSON;
    skin?: Skin;
  }
  | {
    type: ViewType.Station;
    csv?: ShipCSV;
    ship?: ShipJSON;
    skin?: Skin;
  }
  | {
    type: ViewType.Weapon;
    csv?: WeaponCSV,
    weapon?: WeaponJson;
  }
  // | { type: ViewType.Weapon; weaponId: string; damage: number }
  ;

export const ViewStateFactory = {
  none: { type: ViewType.None } as ViewState,

  ship:
    (csv?: ShipCSV, ship?: ShipJSON, skin?: Skin, rightClickSystem?: System): ViewState => {
      return {
        type: ViewType.Ship,
        csv,
        ship,
        skin,
      };
    },
  shipn: { type: ViewType.Ship } as ViewState,
  station:
    (csv?: ShipCSV, ship?: ShipJSON, skin?: Skin, rightClickSystem?: System): ViewState => {
      return {
        type: ViewType.Station,
        csv,
        ship,
        skin,
      };
    },
  stationn: { type: ViewType.Station } as ViewState,

  weapon:
    (csv: WeaponCSV, weapon: WeaponJson): ViewState => {
      return {
        type: ViewType.Weapon,
        csv,
        weapon,
      };
    },
  weaponn: { type: ViewType.Weapon } as ViewState,

};