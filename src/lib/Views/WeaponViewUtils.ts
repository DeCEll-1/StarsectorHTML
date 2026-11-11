import { gameData } from "../GameData";
import { MAX_DISTANCE, substringLevenshtein } from "../Levenshtein";


function isWeaponLegit(args: { weapon?: WeaponJson; weapon_data: WeaponCSV; modId?: string; filter?: string; }) {
  args = { ...{ modId: "starsector-core", filter: "" }, ...args };
  const owner = args?.weapon?.owner;
  // && !testing
  if (owner !== args.modId) return false;
  if (args.weapon_data?.hints.includes("HIDE_IN_CODEX")) return false;
  if (args.weapon_data?.hints.includes("SYSTEM")) return false;
  if (args.weapon_data?.name.startsWith("#")) return false;
  if (args.filter) {
    const nameToSearch = args.weapon_data.name;
    if (substringLevenshtein(nameToSearch, args.filter) > MAX_DISTANCE) {
      return false;
    }
  }
  return true;
}

export type WeaponCandidate = {
  weapon: WeaponJson;
  weapon_data: WeaponCSV;
};

export function getWeaponCandidates(filter: string, modID: string, onlyFirst?: boolean) {
  const candidates: WeaponCandidate[] = [];

  for (const weapon_data of onlyFirst ? gameData.weapon_data.sort((a, b) => a.name.localeCompare(b.name)) : gameData.weapon_data) {
    const weapon = gameData.weapons.find(w => w.id == weapon_data.id)!;

    if (!isWeaponLegit({ weapon: weapon, weapon_data: weapon_data, modId: modID, filter: filter })) continue;

    candidates.push({ weapon: weapon, weapon_data: weapon_data });
    if (onlyFirst)
      break;
  }
  candidates.sort((a, b) => a.weapon_data.name.localeCompare(b.weapon_data.name));

  return candidates;
}

export enum WeaponDamageType {
  HIGH_EXPLOSIVE = "HIGH_EXPLOSIVE",
  KINETIC = "KINETIC",
  ENERGY = "ENERGY",
  FRAGMENTATION = "FRAGMENTATION",
  OTHER = "OTHER",
}