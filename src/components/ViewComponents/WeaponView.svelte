<script lang="ts">
  import {
    ICON_DAMAGE_TYPE_ENERGY,
    ICON_DAMAGE_TYPE_FRAGMENTATION,
    ICON_DAMAGE_TYPE_HIGH_EXPLOSIVE,
    ICON_DAMAGE_TYPE_KINETIC,
    ICON_DAMAGE_TYPE_OTHER,
  } from "../../lib/Constants";
  import { gameData } from "../../lib/GameData";
  import { capitalize, firstNonEmpty } from "../../lib/Utils";
  import { WeaponDamageType } from "../../lib/Views/WeaponViewUtils";
  import WrapperView from "./WrapperView.svelte";

  let {
    csv,
    weapon,
  }: {
    csv?: WeaponCSV;
    weapon?: WeaponJson;
  } = $props();

  let headerText = $derived(csv?.name ?? "");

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

  // Computed Weapon View State mirroring your old procedural functions
  let weaponView = $derived.by(() => {
    if (!csv || !weapon) return null;

    const projectile = gameData.projectiles.find(
      (s) => s.id == weapon.projectileSpecId,
    );
    const description = gameData.descriptions.find(
      (d) => d.id === weapon.id && d.type === "WEAPON",
    );
    csv["burst size"] = firstNonEmpty(csv["burst size"], 1);
    csv["reload size"] = firstNonEmpty(csv["reload size"], 1);
    const tech = csv["tech/manufacturer"];

    const color: Color =
      tech && gameData.colors[tech]
        ? {
            type: tech,
            hex: gameData.colors[tech],
          }
        : tech
          ? { type: tech, hex: "#9BE4FF" }
          : { type: "Common", hex: "#BEC8C8" };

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

    return {
      designClassName: color.type,
      designColor: color.hex,
      designType: color.type === "Common" ? "" : color.type,
      description: descHtml,
      price: csv["base value"],
      baseValue: priceStr,
      primaryRole: csv.primaryRoleStr,
      mountType: `${capitalize(weapon.size ?? "")}, ${capitalize(weapon.mountTypeOverride ?? weapon.type ?? "")}`,
      statModifierSpecification:
        weapon.mountTypeOverride && weapon.type !== weapon.mountTypeOverride
          ? `Counts as ${capitalize(weapon.type)} for stat modifiers`
          : null,
      opCost: csv.OPs,
      range: csv.range,
      damage: damageText,
      damageSecond: damageSecondText,
      empDamage: isBeam
        ? (Number(csv.emp) || 0) * (chargedown + chargeup)
        : csv.emp,
      hasEmp: Boolean(csv.emp),
      fluxSecond:
        energySec > 0
          ? Number(((energySec * burstSize) / sum).toFixed(0)).toString()
          : "0",
      fluxShot: energyShot.toString(),
      fluxNonEmpDamage:
        energyShot > 0 && damageShot > 0
          ? (energyShot / damageShot).toFixed(2)
          : "0",
      customPrimary: customPrimaryHtml,
      typeImageSrc,
      damageType: capitalize(csv.type),
      tracking: csv.trackingStr,
      turn: csv.turnRateStr || getTurnRate(Number(csv["turn rate"])),
      speed: csv.speedStr,
      accuracy: csv.accuracyStr || getSpread(Number(csv["max spread"])),
      secondsReload:
        ammoSec > 0
          ? Number(((1.0 / ammoSec) * reloadSize).toFixed(2)).toString()
          : "0",
      maxAmmo: csv.ammo,
      reloadSize: reloadSize,
      refireDelay: Number(refire_delay.toFixed(2)).toString(),
      customAncillary: customAncillaryHtml,
      mountClass,
    };
  });
  $inspect(weaponView);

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
</script>

<WrapperView {headerText}>
  {#if weaponView}
    <div class="item-view">
      <div class="d-flex justify-space-between">
        <div class="ship-lore" style="width: 59%; height: min-content;">
          <div
            class="ship-class mb-4"
            data-class-name={weaponView.designClassName}
            style="--data-class-color: {weaponView.designColor}; font-size: 10px;"
          >
            Design Type: {weaponView.designType}
          </div>

          <p>{@html weaponView.description}</p>

          <p class="ship-price" data-price={weaponView.price}>
            Base value: {weaponView.baseValue}
          </p>
        </div>

        <div style="width: 39%" class="me-4">
          <div class="header">Primary data</div>
          <div>
            <div class="d-flex justify-space-between">
              <div style="width: 75%;" class="pt-4">
                <div class="weapon-stats">
                  <ul>
                    <li>Primary Role<span>{weaponView.primaryRole}</span></li>
                    <li>Mount type<span>{weaponView.mountType}</span></li>
                    {#if weaponView.statModifierSpecification}
                      <li>
                        <span>{weaponView.statModifierSpecification}</span>
                      </li>
                    {/if}
                    <li>Ordnance points<span>{weaponView.opCost}</span></li>
                    <li> </li>
                    <li>Range<span>{weaponView.range}</span></li>
                    <li>Damage<span>{weaponView.damage}</span></li>
                    <li>
                      Damage / second<span>{weaponView.damageSecond}</span>
                    </li>
                    {#if weaponView.hasEmp}
                      <li>EMP damage<span>{weaponView.empDamage}</span></li>
                    {/if}
                    <li> </li>
                    <li>Flux / second<span>{weaponView.fluxSecond}</span></li>
                    <li>Flux / shot<span>{weaponView.fluxShot}</span></li>
                    <li>
                      Flux / non-EMP damage<span
                        >{weaponView.fluxNonEmpDamage}</span
                      >
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div class="d-block mt-4">
              {@html weaponView.customPrimary}
            </div>

            <div class="header mt-2">Ancillary stats</div>
            <div class="d-flex justify-space-between">
              <div class="view-weapon-img-container {weaponView.mountClass}">
                <img
                  src={weaponView.typeImageSrc}
                  style="width: 80px; height: 80px; max-width: 72px; max-height: 72px;"
                  alt=""
                />
              </div>
              <div style="width: 75%;" class="pt-4 ms-4">
                <div class="weapon-stats">
                  <ul>
                    <li>Damage Type<span>{weaponView.damageType}</span></li>
                    <li> </li>
                    {#if weaponView.tracking}
                      <li>Tracking<span>{weaponView.tracking}</span></li>
                    {/if}
                    {#if weaponView.speed}
                      <li>Speed<span>{weaponView.speed}</span></li>
                    {/if}
                    <li>Turn rate<span>{weaponView.turn}</span></li>
                    <li>Accuracy<span>{weaponView.accuracy}</span></li>
                    <li> </li>
                    <li>
                      Seconds / reload<span>{weaponView.secondsReload}</span>
                    </li>
                    {#if weaponView.maxAmmo}
                      <li>Max ammo<span>{weaponView.maxAmmo}</span></li>
                      <li>Reload size<span>{weaponView.reloadSize}</span></li>
                    {/if}
                    <li>
                      Refire delay (seconds)<span>{weaponView.refireDelay}</span
                      >
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            <div class="d-block mt-4">
              {@html weaponView.customAncillary}
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}
</WrapperView>
