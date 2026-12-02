<script lang="ts">
  import { onDestroy } from "svelte";
  import { ICON_CHECK, ICON_SHARE } from "../lib/Constants";
  import { navState } from "../lib/Navigation.svelte";

  interface Props {
    url?: string;
    label?: string;
    copiedLabel?: string;
    class?: string;
    style?: string;
    onCopy?: (value: string) => void;
  }

  let {
    url,
    label = "Share link",
    copiedLabel = "Link copied",
    class: className = "",
    style = "",
    onCopy,
  }: Props = $props();

  let copied = $state(false);
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  async function copyLink() {
    const target = url ?? window.location.href;

    try {
      await navigator.clipboard.writeText(target);
    } catch {
      // Fallback if clipboard API is unavailable or blocked
    }

    copied = true;
    onCopy?.(target);

    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      copied = false;
    }, 2500);
  }

  onDestroy(() => {
    clearTimeout(timeoutId);
  });
</script>

{#if !navState.noShareButton}
  <button
    type="button"
    class="share codex-border p-0 {className}"
    style={style || undefined}
    onclick={copyLink}
    aria-label={copied ? copiedLabel : label}
  >
    {#if copied}
      <img src={ICON_CHECK} alt="" width="16" height="16" />
    {:else}
      <img src={ICON_SHARE} alt="" width="16" height="16" />
    {/if}
  </button>
{/if}

<style>
  .share {
    background-color: transparent !important;
    z-index: 999;
    /* transition: background-color 0.4s ease; */
  }
  .pos-top-left {
    position: absolute;
    top: 0;
    left: 0;
  }

  .pos-top-right {
    position: absolute;
    top: 0;
    right: 0;
  }

  .pos-bottom-left {
    position: absolute;
    bottom: 0;
    left: 0;
  }

  .pos-bottom-right {
    position: absolute;
    bottom: 0;
    right: 0;
  }

  .pos-top-center {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
  }

  .pos-bottom-center {
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
  }

  .pos-left-center {
    position: absolute;
    top: 50%;
    left: 0;
    transform: translateY(-50%);
  }

  .pos-right-center {
    position: absolute;
    top: 50%;
    right: 0;
    transform: translateY(-50%);
  }

  .pos-center {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
</style>
