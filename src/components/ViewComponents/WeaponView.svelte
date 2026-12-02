<script lang="ts">
  import { OverlayScrollbarsComponent } from "overlayscrollbars-svelte";
  import {
    ICON_DAMAGE_TYPE_ENERGY,
    ICON_DAMAGE_TYPE_FRAGMENTATION,
    ICON_DAMAGE_TYPE_HIGH_EXPLOSIVE,
    ICON_DAMAGE_TYPE_KINETIC,
    ICON_DAMAGE_TYPE_OTHER,
  } from "../../lib/Constants";
  import { gameData } from "../../lib/GameData";
  import {
    capitalize,
    firstNonEmpty,
    getDescriptionLines,
    getFormattedPrice,
    resolveModImagePath,
  } from "../../lib/Utils";
  import {
    getAncillary,
    getDescriptionLinesWeapon,
    getPrimary,
    getWeaponRefineDelay,
    ProjectileSpecClass,
    WeaponDamageType,
    WeaponTypes,
  } from "../../lib/Views/WeaponViewUtils";
  import WrapperView from "./WrapperView.svelte";
  import type { WeaponView } from "../../types/ViewTypes/WeaponView";
  import { navState } from "../../lib/Navigation.svelte";
  import ShareButton from "../ShareButton.svelte";

  let {
    csv,
    weapon,
  }: {
    csv?: WeaponCSV;
    weapon?: WeaponJson;
  } = $props();

  let headerText = $derived(csv?.name ?? "");

  let weaponView: WeaponView | undefined = $derived.by(() => {
    if (!csv || !weapon) return undefined;

    const projectile = gameData.projectiles.find(
      (s) => s.id == weapon.projectileSpecId,
    )!;
    const description = gameData.descriptions.find(
      (d) => d.id === weapon.id && d.type === "WEAPON",
    );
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

    const price = getFormattedPrice(csv["base value"]);

    const image = resolveModImagePath(
      weapon.turretSprite,
      gameData.modsMap.get(weapon.owner)!,
    );

    const isBeam = csv["beam speed"] != "" && Number(csv["beam speed"]) != 0;

    const primary = getPrimary(csv, weapon);

    const ancillary = getAncillary(csv, weapon, projectile);

    const barrelRenderingDatas = gameData.barrelRenderingData.get(weapon.id);

    return {
      csv,
      weapon,
      projectile,
      primary,
      ancillary,
      isBeam,
      isBurst: primary.isBurst,
      noStandardData: csv.tags.includes("no_standard_data"),
      noDPSInTooltip: csv.noDPSInTooltip.toLowerCase() == "true",
      canSustain: primary.canSustain,
      designClassName: color.type,
      designColor: color.hex,
      designType: color.type,
      description: description,
      price: price,
      imageSource: image,
      barrelRenderingDatas: barrelRenderingDatas,
      mountClass: `${firstNonEmpty(weapon?.mountTypeOverride, weapon.type)[0].toUpperCase() + "_" + weapon.size[0].toUpperCase()}`,
      // primary data
      primaryRole: csv.primaryRoleStr,
      mountType:
        capitalize(weapon.size ?? "") +
        ", " +
        capitalize(weapon.mountTypeOverride ?? weapon.type ?? ""),
      statModifierSpecification: primary.statModifierSpecification,
      slotSpecification: primary.slotSpecification,
      opCost: primary.op,

      range: primary.range,
      damage: primary.damage.toString(),
      damageSecondName: primary.damageSecondName,
      damageSecond: primary.damageSecond.toFixed(0),
      burstDps: primary.burstDps.toFixed(0),
      burstDamage: primary.burstDamage.toFixed(0),
      burstSize: primary.burstSize.toString(),

      emp: primary.emp.toString(),
      empSecond: primary.empPs.toString(),
      hasEmp: primary.hasEmp,
      burstFps: primary.burstFps.toFixed(0),
      burstFlux: primary.burstFlux.toFixed(0),

      fluxSecondName: primary.fluxSecondName,
      fluxSecond: primary.fluxSecond.toFixed(0),
      fluxShot: primary.flux.toString(),
      fluxDamage: primary.fluxDamage.toFixed(2),

      noRechargeAmmoDisplay: primary.noRechargeAmmoDisplay,

      customPrimary: primary.customHtml,

      // ancillary data
      damageType: ancillary.damageType,
      damageTypeFlavor: ancillary.damageTypeFlavor,
      typeImageSrc: ancillary.typeImageSrc,

      speed: ancillary.speed,
      tracking: ancillary.tracking,
      hitpoints: ancillary.hitpoints,

      accuracy: ancillary.accuracy,
      turn: ancillary.turn,

      maxAmmoName: ancillary.maxAmmoName,
      maxAmmo: ancillary.maxAmmo,
      secondsReloadName: ancillary.secondsReloadName,
      secondsReload: ancillary.secondsReload,
      reloadSizeName: ancillary.reloadSizeName,
      reloadSize: ancillary.reloadSize,

      refireDelay: ancillary.refireDelay,

      customAncillary: ancillary.customHtml,
    };
  });
  $inspect(weaponView).with((type, value) => {
    // @ts-ignore
    window.lastView = value;
  });
</script>

<WrapperView {headerText}>
  {#if weaponView}
    <div class="item-view">
      <div class="d-flex justify-space-between">
        {#if !navState.noDescription}
          <div class="lore me-1 mt-2">
            <div
              class="class mb-2"
              data-class-name={weaponView?.designType}
              style="--data-class-color: {weaponView?.designColor};"
            >
              Design Type:&nbsp;
            </div>
            <OverlayScrollbarsComponent
              class="description-scrollbar"
              options={{
                scrollbars: {
                  theme: "starsector-scrollbar-theme",
                  autoHide: "never",
                },
              }}
            >
              <p style="width: calc(100% - 8px)">
                {#each weaponView?.description?.text1?.split("\n") as line, i}
                  {#if i > 0}
                    <br />
                  {/if}
                  {line}
                {/each}
                {#if weaponView?.description?.text2}
                  <!-- svelte-ignore node_invalid_placement_ssr -->
                  <div class="class mt-2 float-end" style="font-size:10px;">
                    {weaponView?.description?.text2}
                  </div>
                  <br />
                {/if}
              </p>
            </OverlayScrollbarsComponent>
            <br />
            <p class="mb-0 price" data-price={weaponView?.price}>
              Base value: &nbsp;
            </p>
          </div>
        {/if}
        <div
          style="width: {navState.noDescription
            ? '100'
            : '39'}%; flex-shrink: 0;"
          class="me-1 mt-2"
        >
          <div class="header">Primary data</div>
          <div>
            <div class="d-flex justify-space-between">
              <div class="view-weapon-img-container center mt-2">
                <ShareButton class="pos-bottom-center" style="margin-bottom: -50px;"/>
                <div
                  class="svg-weapon-overlay {weaponView.mountClass}"
                  style="margin: auto"
                >
                  <div>
                    <img
                      class="d-flex weapon-layer must-load"
                      alt={headerText}
                      src={weaponView.imageSource}
                    />
                    {#if weaponView.barrelRenderingDatas}
                      {#each weaponView.barrelRenderingDatas as barrel}
                        <img
                          class="projectile-layer must-load"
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
              </div>
              <div style="width: 75%;" class="pt-2">
                <div class="weapon-stats">
                  <ul>
                    <li>Primary Role<span>{weaponView.primaryRole}</span></li>
                    <li>Mount type<span>{weaponView.mountType}</span></li>
                    {#if weaponView.slotSpecification}
                      <!-- zero width joiner is used here instead of space bar as the text is too long -->
                      <li>&zwj;<span>{weaponView.slotSpecification}</span></li>
                    {/if}
                    {#if weaponView.statModifierSpecification}
                      <li>
                        &zwj;<span>{weaponView.statModifierSpecification}</span>
                      </li>
                    {/if}
                    <li>Ordnance points<span>{weaponView.opCost}</span></li>

                    <!-- Spacer 1: Only if anything renders below Ordnance points -->
                    {#if !weaponView.noStandardData || Number(weaponView.fluxSecond) > 0 || weaponView.noRechargeAmmoDisplay}
                      <li>&nbsp;</li>
                    {/if}

                    {#if !weaponView.noStandardData}
                      <li>Range<span>{weaponView.range}</span></li>
                      {#if weaponView.damage && !(weaponView.isBeam && !weaponView.isBurst)}
                        <li>
                          Damage<span>
                            {#if weaponView.isBeam && weaponView.isBurst}
                              {weaponView.burstDamage}
                            {:else if weaponView.isBurst}
                              {weaponView.damage}x{weaponView.burstSize}
                            {:else}
                              {weaponView.damage}
                            {/if}
                          </span>
                        </li>
                      {/if}
                      {#if weaponView.damageSecond && !weaponView.noDPSInTooltip}
                        <li>
                          {weaponView.damageSecondName}<span>
                            {#if weaponView.canSustain}
                              {weaponView.burstDps} ({weaponView.damageSecond})
                            {:else}
                              {weaponView.damageSecond}
                            {/if}
                          </span>
                        </li>
                      {/if}
                      {#if weaponView.hasEmp}
                        <li>EMP damage<span>{weaponView.emp}</span></li>
                      {/if}

                      <!-- Spacer 2: Separates Damage/EMP from Flux or "No flux cost to fire" -->
                      {#if Number(weaponView.fluxSecond) > 0 || weaponView.noRechargeAmmoDisplay}
                        <li>&nbsp;</li>
                      {/if}
                    {/if}

                    <!-- Flux block (renders whenever fluxSecond > 0, regardless of noStandardData) -->
                    {#if Number(weaponView.fluxSecond) > 0}
                      {#if !weaponView.noDPSInTooltip}
                        <li>
                          {weaponView.fluxSecondName}<span>
                            {#if weaponView.canSustain}
                              {weaponView.burstFps} ({weaponView.fluxSecond})
                            {:else}
                              {weaponView.fluxSecond}
                            {/if}
                          </span>
                        </li>
                      {/if}
                      {#if weaponView.fluxShot && !weaponView.isBeam}
                        <li>Flux / shot<span>{weaponView.fluxShot}</span></li>
                      {/if}
                      {#if weaponView.fluxDamage}
                        <li>
                          {weaponView.hasEmp
                            ? "Flux / non-EMP damage"
                            : "Flux / damage"}<span>
                            {Number(weaponView.fluxDamage)}
                          </span>
                        </li>
                      {/if}
                    {/if}

                    {#if weaponView.noRechargeAmmoDisplay}
                      <!-- Spacer 3: Only added when BOTH flux > 0 AND limited ammo (matches Java's `else if (n2 != 0) { ++n5; }`) -->
                      {#if Number(weaponView.fluxSecond) > 0}
                        <li>&nbsp;</li>
                      {/if}
                      <li>
                        <span class="stat-yellow me-0" style="float:right">
                          {weaponView.noRechargeAmmoDisplay}
                        </span>
                      </li>
                    {/if}
                  </ul>
                </div>
              </div>
            </div>

            {#if weaponView.customPrimary}
              <div class="d-block mt-1 custom-text">
                {@html weaponView.customPrimary}
              </div>
            {/if}

            <div class="header mt-2">Ancillary stats</div>
            <div class="d-flex justify-space-between">
              <div
                class="view-weapon-img-container mt-1 {weaponView.mountClass}"
              >
                <img
                  src={weaponView.typeImageSrc}
                  style="width: 80px; height: 80px; max-width: 72px; max-height: 72px;"
                  alt=""
                  class="must-load"
                />
              </div>
              <div style="width: 75%;" class="pt-1 ms-2">
                <div class="weapon-stats">
                  <ul>
                    <!-- Group 1: Damage Type & Flavor -->
                    {#if !weaponView.noStandardData}
                      <li>
                        Damage Type<span>
                          {weaponView.damageType}{#if weaponView.isBeam}&nbsp;(Beam){/if}
                        </span>
                      </li>
                      {#if weaponView.damageTypeFlavor}
                        <li>
                          &nbsp;<span>
                            {weaponView.damageTypeFlavor}{#if weaponView.csv.tags.includes("damage_soft_flux")}&nbsp;(no
                              hard flux)
                            {/if}
                          </span>
                        </li>
                      {/if}
                      <li>&nbsp;</li>
                    {/if}

                    <!-- Group 2: Projectile Specs (Speed, Tracking, Hitpoints, Accuracy, Turn rate) -->
                    {#if (weaponView.speed || weaponView.tracking || weaponView.hitpoints || weaponView.accuracy || weaponView.turn) && !weaponView.noStandardData}
                      {#if weaponView.speed}
                        <li>Speed<span>{weaponView.speed}</span></li>
                      {/if}
                      {#if weaponView.tracking}
                        <li>Tracking<span>{weaponView.tracking}</span></li>
                      {/if}
                      {#if weaponView.hitpoints}
                        <li>Hitpoints<span>{weaponView.hitpoints}</span></li>
                      {/if}
                      {#if weaponView.accuracy}
                        <li>Accuracy<span>{weaponView.accuracy}</span></li>
                      {/if}
                      {#if weaponView.turn}
                        <li>Turn rate<span>{weaponView.turn}</span></li>
                      {/if}
                      <li>&nbsp;</li>
                    {/if}

                    <!-- Group 3: Ammo & Reload Stats -->
                    {#if weaponView.maxAmmo}
                      <li>Max ammo<span>{weaponView.maxAmmo}</span></li>
                      {#if weaponView.secondsReload}
                        <li>
                          Seconds / reload<span>
                            {weaponView.secondsReload}
                          </span>
                        </li>
                      {/if}
                      {#if weaponView.reloadSize}
                        <li>Reload size<span>{weaponView.reloadSize}</span></li>
                      {/if}
                      <li>&nbsp;</li>
                    {/if}

                    <!-- Group 4: Burst & Refire Specs -->
                    {#if weaponView.isBurst || !weaponView.isBeam}
                      {#if weaponView.burstSize && Number(weaponView.burstSize) > 1}
                        <li>
                          Burst Size<span>{weaponView.burstSize}</span>
                        </li>
                      {/if}
                      {#if weaponView.isBurst || !weaponView.isBeam}
                        <li>
                          Refire delay (seconds)<span>
                            {weaponView.refireDelay}
                          </span>
                        </li>
                      {/if}
                    {/if}
                  </ul>
                </div>
              </div>
            </div>
            {#if weaponView.customAncillary}
              <div class="d-block mt-0">
                {@html weaponView.customAncillary}
              </div>
            {/if}
          </div>
        </div>
      </div>
    </div>
  {/if}
</WrapperView>

<style>
  .weapon-lore {
    color: white;
    text-shadow: none;
    width: 100%;
    border: 1px solid #15414d;
    padding: 8px;
    box-sizing: border-box;
    font-size: 12px;
  }

  .weapon-stats ul span:not([data-no-color]) {
    float: right;
    color: #e0ffef;
    text-shadow: none;
  }

  .view-weapon-img-container {
    position: relative;
    margin: auto;
  }

  .view-weapon-img-container img {
    max-width: 48px;
    max-height: 48px;
  }

  :global(.custom-text br) {
    display: block;
    margin-top: 0.25em;
    height: 0;
  }

  li:has(span):nth-of-type(odd) {
    background-color: #000000;
  }

  li:has(span):nth-of-type(even) {
    background-color: #000000;
  }

  li:has(span) {
    border-bottom: solid 1px var(--ui-scanline-fg);
  }
</style>
