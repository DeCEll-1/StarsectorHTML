import { BASE_PATH } from './Constants';
import { firstNonEmpty, resolveModImagePathFromOwner } from './Utils';

// @ts-ignore // Populated by loadGameData() before components render
export let gameData = {} as Global;
let isLoaded = false;
let loadPromise: Promise<Global> | null = null;

export function getBarrelRenderingData(
  weapon: WeaponJson,
  proj: Projectile | undefined,
): BarrelRenderingData[] {
  const renderingDatas: BarrelRenderingData[] = [];
  if (!proj) return renderingDatas;

  barrel: if (
    weapon.turretGunSprite != null &&
    weapon.turretGunSprite != undefined &&
    weapon.renderHints?.includes('RENDER_BARREL_BELOW')
  ) {
    const sprite = firstNonEmpty(weapon.turretGunSprite);
    if (sprite == undefined) break barrel;

    const image = resolveModImagePathFromOwner(sprite, proj.owner);

    renderingDatas.push({
      image,
      xOffset: 0,
      yOffset: 0,
      angleOffset: weapon.turretAngleOffsets[0],
    });
  }

  missiles: if (weapon.renderHints?.includes('RENDER_LOADED_MISSILES')) {
    const sprite = firstNonEmpty(proj.sprite, proj.bulletSprite, proj.glowSprite);
    if (sprite == undefined) break missiles;

    const image = resolveModImagePathFromOwner(sprite, proj.owner);

    for (let i = 0; i < weapon.turretOffsets.length; i += 2) {
      const angles = weapon.turretAngleOffsets ?? [];
      const angleOffset =
        angles.length > 0 ? angles[Math.floor(i / 2) % angles.length] : 0;

      renderingDatas.push({
        image,
        xOffset: weapon.turretOffsets[i + 1],
        yOffset: weapon.turretOffsets[i],
        angleOffset,
      });
    }
  }

  return renderingDatas;
}

export async function loadGameData(): Promise<Global> {
  if (isLoaded) return gameData;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const url = `${BASE_PATH}/data/merged_game_sources.json`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to load merged_game_sources.json: ${res.status}`);
    }

    const data = (await res.json()) as Global;
    gameData = data;

    gameData.modsMap = new Map<string, ModInfo>();
    for (const mod of gameData.mods) {
      gameData.modsMap.set(mod.id, mod);
    }

    gameData.spritesMap = new Map<string, ModInfo[]>();
    for (const sprite of gameData.sprites) {
      if (!gameData.spritesMap.has(sprite.relativePath)) {
        gameData.spritesMap.set(sprite.relativePath, []);
      }
      const ownerMod = gameData.modsMap.get(sprite.owner);
      if (ownerMod) {
        gameData.spritesMap.get(sprite.relativePath)!.push(ownerMod);
      }
    }

    // Index projectiles once so weapon lookups are O(1) instead of scanning all projectiles per weapon
    const projectilesMap = new Map<string, Projectile>();
    for (const proj of gameData.projectiles) {
      projectilesMap.set(proj.id, proj);
    }

    gameData.barrelRenderingData = new Map<string, BarrelRenderingData[]>();
    for (const weapon of gameData.weapons) {
      const projectile = projectilesMap.get(weapon.projectileSpecId);
      gameData.barrelRenderingData.set(
        weapon.id,
        getBarrelRenderingData(weapon, projectile),
      );
    }

    isLoaded = true;
    return gameData;
  })();

  return loadPromise;
}