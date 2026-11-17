import rawData from './data/merged_game_sources.json';
import { firstNonEmpty, resolveModImagePathFromOwner } from './Utils';
import { WeaponDamageType } from './Views/WeaponViewUtils';

export const gameData: Global = rawData as Global;

gameData.modsMap = new Map<string, ModInfo>();

for (const mod of gameData.mods) {
  gameData.modsMap.set(mod.id, mod);
}

gameData.spritesMap = new Map<string, ModInfo[]>();

// instead of having sprite path > mod we have a sprite path > mods as a sprite path can exist on multiple mods,
// this also allows us to have prioritisations and whatnot

for (const sprite of gameData.sprites) {

  if (!gameData.spritesMap.has(sprite.relativePath)) {
    gameData.spritesMap.set(sprite.relativePath, []);
  }

  gameData.spritesMap.get(sprite.relativePath)?.push(gameData.modsMap.get(sprite.owner)!);
}


export function getBarrelRenderingData(weapon: WeaponJson, proj: Projectile): BarrelRenderingData[] {
  const renderingDatas: BarrelRenderingData[] = [];

  barrel: if (weapon.turretGunSprite != null && weapon.turretGunSprite != undefined && weapon.renderHints?.includes("RENDER_BARREL_BELOW")) {
    const sprite = firstNonEmpty(weapon.turretGunSprite);
    if (sprite == undefined)
      break barrel;

    const image = resolveModImagePathFromOwner(sprite, proj.owner);

    renderingDatas.push({
      image,
      xOffset: 0,
      yOffset: 0,
      angleOffset: weapon.turretAngleOffsets[0]
    });
  }

  missiles: if (weapon.renderHints?.includes("RENDER_LOADED_MISSILES")) {

    const sprite = firstNonEmpty(proj.sprite, proj.bulletSprite, proj.glowSprite);
    if (sprite == undefined)
      break missiles;

    const image = resolveModImagePathFromOwner(sprite, proj.owner);

    for (let i = 0; i < weapon.turretOffsets.length; i += 2) {
      const angles = weapon.turretAngleOffsets ?? [];
      const angleOffset = angles.length > 0 ? angles[Math.floor(i / 2) % angles.length] : 0;

      renderingDatas.push({
        image,
        xOffset: weapon.turretOffsets[i + 1],
        yOffset: weapon.turretOffsets[i],
        angleOffset: angleOffset
      });
    }

  }


  return renderingDatas;
}

gameData.barrelRenderingData = new Map<string, BarrelRenderingData[]>();

for (const weapon of gameData.weapons) {

  const projectile = gameData.projectiles.find(
    (s) => s.id == weapon.projectileSpecId,
  )!;

  gameData.barrelRenderingData.set(weapon.id, getBarrelRenderingData(weapon, projectile));

}
