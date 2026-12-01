import { ICON_DAMAGE_TYPE_ENERGY, ICON_DAMAGE_TYPE_FRAGMENTATION, ICON_DAMAGE_TYPE_HIGH_EXPLOSIVE, ICON_DAMAGE_TYPE_KINETIC, ICON_DAMAGE_TYPE_OTHER } from "../Constants";
import { gameData } from "../GameData";
import { MAX_DISTANCE, substringLevenshtein } from "../Levenshtein";
import { capitalize, firstNonEmpty, resolveModImagePathFromOwner } from "../Utils";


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

export enum ProjectileSpecClass {
  projectile = "projectile",
  missile = "missile"
}

export enum WeaponTypes {
  Ballistic = "BALLISTIC",
  Missile = "MISSILE",
  Energy = "ENERGY",
  Hybrid = "HYBRID",
  Composite = "COMPOSITE",
  Synergy = "SYNERGY",
  Universal = "UNIVERSAL",
  BuiltIn = "BUILT_IN",
  Decorative = "DECORATIVE",
  System = "SYSTEM",
}

export enum Size {
  Large = "LARGE",
  Medium = "MEDIUM",
  Small = "SMALL",
}

export function getWeaponRefineDelay(csv: WeaponCSV) {

  const chargeTime = Number(csv.chargedown) + Number(csv.chargeup);
  // @ts-ignore
  const isBurst = (csv["burst delay"].trim() !== "");
  const isBeam = csv["beam speed"] != "" && Number(csv["beam speed"]) != 0;

  let refireDelay = undefined;
  if (!isBurst) {
    refireDelay = Number(chargeTime);
  } else if (isBeam) {
    refireDelay = Number(csv["burst delay"]) + Number(csv["burst size"]) + Number(csv.chargeup) + Number(csv.chargedown);
  } else {
    refireDelay = csv["burst size"] > 100 ? chargeTime : Number(chargeTime) + Number(csv["burst delay"]) * (Number(csv["burst size"]) - 1);
  }

  return refireDelay;
}

export function getDescriptionLinesWeapon(description?: Description) {
  return ([
    description?.text1,
    description?.text2,
    description?.text3,
    description?.text4,
    description?.text5,
  ].filter(Boolean) as string[]).join("\r\n").split("\r\n");
}

export function format(text: string, highlights: string[] | string): string {
  const els = Array.isArray(highlights) ? highlights : [highlights];
  const parts = text.split("%s");

  return parts.reduce((acc, curr, i) => {
    const highlight =
      els[i] !== undefined
        ? `<span class='stat-yellow'>${els[i]}</span>`
        : "";
    return acc + curr + highlight;
  }, "");
}

function getTurnRate(turnRate: number) {
  if (turnRate <= 0) return "Can't turn";
  if (turnRate <= 5) return "Very Slow";
  if (turnRate <= 15) return "Slow";
  if (turnRate <= 25) return "Medium";
  if (turnRate <= 35) return "Fast";
  if (turnRate <= 50) return "Very Fast";
  return "Excellent";
}

function getSpread(maxSpread: number) {
  if (maxSpread <= 0) return "Perfect";
  if (maxSpread <= 2) return "Excellent";
  if (maxSpread <= 5) return "Good";
  if (maxSpread <= 10) return "Medium";
  if (maxSpread <= 15) return "Poor";
  if (maxSpread <= 20) return "Very Poor";
  return "Terrible";
}

export function getPrimary(csv: WeaponCSV, weapon: WeaponJson) {
  const isBeam = csv["beam speed"] != "" && Number(csv["beam speed"]) != 0;
  let isReloading = Number(csv["ammo/sec"]) > 0;
  const usesAmmo = csv.ammo.trim() != "";
  // @ts-ignore
  let isBurst = (csv["burst delay"].trim() !== "");
  const chargeTime = Number(csv.chargedown) + Number(csv.chargeup);

  let damage = (isBeam) ? csv["damage/second"] : csv["damage/shot"];
  let flux = (isBeam) ? csv["energy/second"] : csv["energy/shot"];
  const burstSize = Number(csv["burst size"]) || 1;
  const burstDelay = Number(csv["burst delay"]) || 0;
  const chargeUp = Number(csv.chargeup) || 0;
  const chargeDown = Number(csv.chargedown) || 0;
  let emp = csv.emp;
  let ammo = csv.ammo;
  let reloadSec = csv["ammo/sec"];
  let reloadSize = csv["reload size"];

  let burstDps = undefined;
  let damageSecond = undefined;
  let sustainedDps = undefined;
  let burstDamage = undefined;

  let burstFps = undefined;
  let fluxSecond = undefined;
  let burstFlux = undefined;
  let fluxDamage = undefined;


  let burstEmpPs = undefined;
  let empPs = undefined;
  let burstEmp = undefined;

  const barrelCount = weapon.turretAngleOffsets.length;

  const refireDelay = getWeaponRefineDelay(csv);
  if (isBeam) { // beam
    const cycleDur = Number(chargeUp + chargeDown + burstSize + burstDelay);

    if (!isBurst) {
      burstDps = barrelCount * damage;
      damageSecond = barrelCount * damage;
      burstDamage = barrelCount * damage;

      // burstFps = barrelCount * flux;
      // fluxSecond = barrelCount * flux;
      burstFlux = barrelCount * flux;

      burstEmpPs = barrelCount * emp;
      empPs = barrelCount * emp;
      burstEmp = barrelCount * emp;

      fluxDamage = (burstFlux !== undefined && burstDps !== undefined && burstDps !== 0)
        ? burstFlux / burstDps
        : 0;

    } else if (!isReloading) {
      burstDamage = (damage * barrelCount) * (burstSize + ((chargeUp + chargeDown) / 3));
      burstDps = burstDamage / cycleDur;
      damageSecond = ((damage * barrelCount) * (chargeUp + burstSize)) / cycleDur;

      burstFlux = (flux * barrelCount) * (burstSize + ((chargeUp + chargeDown) / 3));
      // burstFps = burstFlux / cycleDur;
      // fluxSecond = ((flux * barrelCount) * (chargeUp + burstSize)) / cycleDur;

      burstEmp = (emp * barrelCount) * (burstSize + ((chargeUp + chargeDown) / 3));
      burstEmpPs = burstEmp / cycleDur;
      empPs = ((emp * barrelCount) * (chargeUp + burstSize)) / cycleDur;

      fluxDamage = flux * (chargeUp + burstDelay) / burstDamage;
    } else {
      burstDamage = (damage * barrelCount) * (burstSize + ((chargeUp + chargeDown) / 3));
      burstDps = burstDamage / cycleDur;
      damageSecond = Math.min(burstDamage * reloadSec, burstDps);

      burstFlux = (flux * barrelCount) * (burstSize + ((chargeUp + chargeDown) / 3));
      // burstFps = burstFlux / cycleDur;

      burstEmp = (emp * barrelCount) * (burstSize + ((chargeUp + chargeDown) / 3));
      burstEmpPs = burstEmp / cycleDur;
      empPs = Math.min(burstEmp * reloadSec, burstEmpPs);

      fluxDamage = flux * (chargeUp + burstSize) / burstDamage;
    }

    sustainedDps = (usesAmmo && reloadSec > 0)
      ? (damage * barrelCount) / (barrelCount / reloadSec) // === damage * reloadSec
      : burstDps;

  } else { // projectile
    if (!isReloading) {
      burstDamage = (damage * barrelCount) * burstSize;
      burstDps = (damage * barrelCount) * Math.max(burstSize, 1) / (chargeUp + chargeDown + (burstDelay * (burstSize - 1)));

      if (isBurst && burstDelay > 0) {
        const extraDelay = burstDelay * (burstSize - 1);
        damageSecond = (damage * burstSize) / (chargeUp + chargeDown + extraDelay);
      } else {
        damageSecond = burstDps;
      }

      burstFlux = (flux * barrelCount) * burstSize;
      // burstFps = (flux * barrelCount) * Math.max(burstSize, 1) / (chargeUp + chargeDown + (burstDelay * (burstSize - 1)));
      // fluxSecond = burstFps;

      burstEmp = (emp * barrelCount) * burstSize;
      burstEmpPs = (emp * barrelCount) * Math.max(burstSize, 1) / (chargeUp + chargeDown + (burstDelay * (burstSize - 1)));
      empPs = burstEmpPs;
    } else {
      burstDamage = (damage * barrelCount) * burstSize;
      burstDps = (damage * barrelCount) * Math.max(burstSize, 1) / (chargeUp + chargeDown + (burstDelay * (burstSize - 1)));
      damageSecond = Math.min((damage * barrelCount) * reloadSec, (damage * barrelCount) * Math.max(burstSize, 1) / (chargeUp + chargeDown + (burstDelay * (burstSize - 1))));

      burstFlux = (flux * barrelCount) * burstSize;
      // burstFps = (flux * barrelCount) * Math.max(burstSize, 1) / (chargeUp + chargeDown + (burstDelay * (burstSize - 1)));

      burstEmp = (emp * barrelCount) * burstSize;
      burstEmpPs = (emp * barrelCount) * Math.max(burstSize, 1) / (chargeUp + chargeDown + (burstDelay * (burstSize - 1)));
      empPs = Math.min((emp * barrelCount) * reloadSec, (emp * barrelCount) * Math.max(burstSize, 1) / (chargeUp + chargeDown + (burstDelay * (burstSize - 1))));
    }

    sustainedDps = (usesAmmo && reloadSec > 0)
      ? burstDamage * reloadSec
      : burstDps;

    const totalFlux =
      (chargeTime * Number(csv["energy/second"] || 0)) +
      (Number(csv["energy/shot"] || 0) * burstSize * barrelCount);

    fluxDamage = totalFlux / Math.max(1.0, damage * barrelCount * burstSize);
  }
  fluxSecond = damageSecond * fluxDamage;
  burstFps = burstDps * fluxDamage;

  let customHtml: string | undefined = undefined;

  if (csv.customPrimary.includes("%s"))
    customHtml = format(
      csv.customPrimary,
      csv.customPrimaryHL.split("|"),
    );
  else {
    let cusPrim = csv.customPrimary;

    csv.customPrimaryHL.split("|").forEach((s) => {
      cusPrim = cusPrim.replace(
        s,
        "<span class='stat-yellow'>" + s + "</span>",
      );
    });
    if (cusPrim == "<span class='stat-yellow'></span>")
      customHtml = undefined;
    else customHtml = cusPrim;
  }

  if (customHtml !== undefined) {
    customHtml = customHtml.replaceAll("\n", "<br>");
  }

  let statModifierSpecification = undefined;
  if (weapon.mountTypeOverride && weapon.type != weapon.mountTypeOverride) {
    statModifierSpecification = `Counts as ${capitalize(weapon.type)} for stat modifiers`;
  }

  let slotSpecification = undefined;
  switch (weapon.mountTypeOverride ?? weapon.type) {
    case WeaponTypes.Composite:
      slotSpecification = "Requires a Missile, Ballistic or Composite slot";
      break;
    case WeaponTypes.Hybrid:
      slotSpecification = "Requires a Ballistic, Energy or Hybrid slot";
      break;
    case WeaponTypes.Synergy:
      slotSpecification = "Requires an Energy, Missile or Synergy slot";
      break;
    case WeaponTypes.Universal:

      break;
    default:
      break;
  }

  const hasFluxCost = (fluxSecond ?? 0) > 0;
  const hasLimitedAmmo = csv.ammo.trim() !== "" && Number(csv.ammo) > 0 && Number(csv["ammo/sec"]) <= 0;

  let noRechargeAmmoDisplay: string | undefined = undefined;

  if (!hasFluxCost || hasLimitedAmmo) {
    const isEnergyCharges =
      csv.type === WeaponDamageType.ENERGY && weapon.type !== WeaponTypes.Missile;
    const ammoLabel = `${isEnergyCharges ? "charges" : "ammo"} (${csv.ammo})`;

    if (!hasLimitedAmmo) {
      noRechargeAmmoDisplay = "No flux cost to fire";
    } else if (hasFluxCost) {
      noRechargeAmmoDisplay = `Limited ${ammoLabel}`;
    } else {
      noRechargeAmmoDisplay = `No flux cost to fire, limited ${ammoLabel}`;
    }
  }

  let range = csv.range;
  let hasEmp = Boolean(csv.emp);
  let op = csv.OPs;
  const canSustain =
    Math.abs((burstDps ?? 0) - (sustainedDps ?? 0)) > 1e-6;

  return {
    damage,
    burstDps,
    damageSecondName: canSustain ? "Damage / second (sustained)"
      : "Damage / second",
    damageSecond,
    sustainedDps,
    burstDamage,
    flux,
    burstFps,
    fluxSecondName: canSustain ? "Flux / second (sustained)"
      : "Flux / second",
    fluxSecond,
    burstFlux,
    fluxDamage,
    emp,
    burstEmpPs,
    empPs,
    burstEmp,
    burstSize,
    customHtml,
    isReloading,
    isBurst,
    range,
    hasEmp,
    canSustain,
    op,
    noRechargeAmmoDisplay,
    statModifierSpecification,
    slotSpecification,
  };
}

export function getAncillary(csv: WeaponCSV, weapon: WeaponJson, projectile: Projectile) {
  const isBeam = csv["beam speed"] != "" && Number(csv["beam speed"]) != 0;
  const refireDelay = Number(getWeaponRefineDelay(csv).toFixed(2)).toString();

  let customHtml: string | undefined = undefined;

  if (csv.customAncillary.includes("%s"))
    customHtml = format(
      csv.customAncillary,
      csv.customAncillaryHL.split("|"),
    );
  else {
    let cusPrim = csv.customAncillary;

    csv.customAncillaryHL.split("|").forEach((s) => {
      cusPrim = cusPrim.replace(
        s,
        "<span class='stat-yellow'>" + s + "</span>",
      );
    });

    if (cusPrim == "<span class='stat-yellow'></span>")
      customHtml = undefined;
    else customHtml = cusPrim;
  }

  let damageType = capitalize(csv.type);

  let damageTypeFlavor = undefined;
  switch (csv.type) {
    case WeaponDamageType.ENERGY:
      damageTypeFlavor = "100% vs shields, armor, and hull";
      break;
    case WeaponDamageType.FRAGMENTATION:
      damageTypeFlavor = "25% vs shields and armor, 100% vs hull";
      break;
    case WeaponDamageType.HIGH_EXPLOSIVE:
      damageTypeFlavor = "200% vs armor, 50% vs shields";
      break;
    case WeaponDamageType.KINETIC:
      damageTypeFlavor = "200% vs shields, 50% vs armor";
      break;
    case WeaponDamageType.OTHER:
      damageTypeFlavor = undefined;
      break;
  }

  let typeImageSrc = ICON_DAMAGE_TYPE_OTHER;
  switch (csv.type) {
    case WeaponDamageType.ENERGY:
      typeImageSrc = ICON_DAMAGE_TYPE_ENERGY;
      break;
    case WeaponDamageType.FRAGMENTATION:
      typeImageSrc = ICON_DAMAGE_TYPE_FRAGMENTATION;
      break;
    case WeaponDamageType.HIGH_EXPLOSIVE:
      typeImageSrc = ICON_DAMAGE_TYPE_HIGH_EXPLOSIVE;
      break;
    case WeaponDamageType.KINETIC:
      typeImageSrc = ICON_DAMAGE_TYPE_KINETIC;
      break;
    case WeaponDamageType.OTHER:
      typeImageSrc = ICON_DAMAGE_TYPE_OTHER;
      break;
  }

  if (csv.tags.includes("no_standard_data"))
    typeImageSrc = ICON_DAMAGE_TYPE_OTHER;

  let accuracy: string | undefined = undefined;
  let turn: string | undefined = undefined;
  let hitpoints: string | undefined = undefined;

  if (projectile?.specClass == ProjectileSpecClass.missile) {
    accuracy = undefined;
    turn = undefined;
    hitpoints = csv["proj hitpoints"];
  } else {
    hitpoints = undefined;
    accuracy = firstNonEmpty(
      csv.accuracyStr,
      getSpread(Number(csv["max spread"])),
    );
    turn = firstNonEmpty(
      csv.turnRateStr,
      getTurnRate(Number(csv["turn rate"])),
    );
  }

  let maxAmmoName = undefined;
  let secondsReloadName = undefined;
  let reloadSizeName = undefined;

  if (weapon.type == WeaponTypes.Energy) {
    maxAmmoName = "Max charges";
    secondsReloadName = "Seconds / recharge";
    reloadSizeName = "Charges gained";
  } else if (
    weapon.type == WeaponTypes.Ballistic ||
    weapon.type == WeaponTypes.Missile
  ) {
    maxAmmoName = "Max ammo";
    secondsReloadName = "Seconds / reload";
    reloadSizeName = "Reload size";
  }

  let maxAmmo: string | undefined = undefined;
  let secondsReload: string | undefined = undefined;
  let reloadSize: string | undefined = undefined;

  if (csv.ammo != "" && Number(csv.ammo) != 0 && csv["ammo/sec"] != 0) {
    maxAmmo = csv.ammo;
    reloadSize = firstNonEmpty(csv["reload size"], 1);
    secondsReload = Number(
      (((1.0 / Number(csv["ammo/sec"])) * Number(reloadSize))).toFixed(2),
    ).toString();
  } else {
    maxAmmo = undefined;
    secondsReload = undefined;
    reloadSize = undefined;
  }

  let tracking = csv.trackingStr;
  let speed = csv.speedStr;

  return {
    customHtml,
    damageType,
    damageTypeFlavor,
    typeImageSrc,
    accuracy,
    turn,
    hitpoints,
    maxAmmoName,
    secondsReloadName,
    reloadSizeName,
    maxAmmo,
    secondsReload,
    reloadSize,
    refireDelay,
    tracking,
    speed,
  };
}

