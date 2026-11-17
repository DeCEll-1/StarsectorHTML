import { ICON_QUESTION_MARK } from "./Constants";
import { gameData } from "./GameData";
import { substringLevenshtein } from "./Levenshtein";
import { type ViewState, ViewType } from './Viewtypes';

export function resolveModImagePath(path: string | null | undefined): string;
export function resolveModImagePath(path: string | null | undefined, mod: ModInfo): string;
export function resolveModImagePath(path: string | null | undefined, mod?: ModInfo): string {
  if (path == null || !gameData.spritesMap.has(path))
    return ICON_QUESTION_MARK;

  const modsWithSprite = gameData.spritesMap.get(path)!;

  let targetMod: ModInfo;

  if (modsWithSprite.length == 1)
    // if theres just 1 mod with with the sprite then use that sprite
    targetMod = modsWithSprite[0];
  else {// if we have multiple...
    if (modsWithSprite.find(s => s == mod))
      targetMod = mod!;//...and if the mod in the paramater exists in the sprites, use that
    else if (modsWithSprite.find(s => s.id == "starsector-core"))
      targetMod = gameData.modsMap.get("starsector-core")!; // if not prioratize starsector-core
    else // otherwise return question mark
      return ICON_QUESTION_MARK; // TODO: add a tooltip somehow to show that there were multiple options but none was "guarantee"
  }

  const cleanPath = path.replace(/^\/+/, '');
  return `/GameSources/mods/${targetMod.directory}/${cleanPath}`;
}

/**
 * Resolves the correct image path for a sprite, accounting for mod override priorities.
 * 
 * Because Starsector core and multiple mods can register the same relative sprite path, 
 * simply taking the first match (`mods[0]`) would incorrectly return the base game asset 
 * instead of the overriding mod's version. This function ensures the specified owner mod's 
 * asset is prioritized, falling back to the default/first registered mod if necessary.
 * 
 * @param path - The relative file path of the sprite asset.
 * @param owner - The unique ID of the mod expected to own or override the texture.
 * @returns The resolved image path associated with the correct mod context.
 */
export function resolveModImagePathFromOwner(path: string | null | undefined, owner: string) {
  const mods = gameData.spritesMap.get(path ?? "")!;
  if (mods == undefined) {
    console.warn("No mod found for: " + path + " with owner " + owner);
    return ICON_QUESTION_MARK;
  }
  const ownerMod = mods.find(s => s.id == owner) ?? mods![0];
  return resolveModImagePath(path, ownerMod);
}

export function resolve_mod_icon(path: string | null | undefined, mod?: ModInfo): string {
  if (path == null)
    return ICON_QUESTION_MARK;

  const cleanPath = path.replace(/^\/+/, '');
  return `/GameSources/mods/${cleanPath}`;
}

export function capitalize(s: string | undefined) { return ((s?.[0] ?? "NULL").toUpperCase() + (s ?? "NULL").slice(1).toLowerCase()).replace("_", " "); }

export function firstNonEmpty(...vals: (any | undefined)[]) {
  const retVal = vals.find(v => v != null && v !== "");
  if (retVal)
    return retVal;

  return undefined;
}

export function getSearchBarPlaceholder(state: ViewState): string {
  return "Search for (/, ', \") " + {
    [ViewType.None]: "",
    [ViewType.Ship]: "ships...",
    [ViewType.Station]: "stations...",
    [ViewType.Weapon]: "weapons...",
  }[state.type];
}


export function getDescriptionLines(description?: Description) {
  return ([
    description?.text1,
    description?.text2,
    description?.text3,
    description?.text4,
    description?.text5,
  ].filter(Boolean) as string[]).join("\r\n").split("\r\n");
}

export function getFormattedPrice(price: string): string {
  return Number(price)
    .toLocaleString("en-US", { style: "currency", currency: "EUR" })
    .slice(1);
}