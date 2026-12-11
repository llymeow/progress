<template>
  <van-popup
    v-model:show="show"
    position="bottom"
    class="responsive-popup"
    :style="{ '--popup-width': width, '--popup-height': height, '--popup-max-height': maxHeight }"
    round
    :tabindex="0"
    :aria-label="label"
    aria-modal="true"
    @open="rememberFocus"
    @closed="restoreFocus"
    @keydown="onKeydown"
  >
    <slot />
  </van-popup>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  width?: string
  height?: string
  maxHeight?: string
}>()
const show = defineModel<boolean>('show', { required: true })

let opener: HTMLElement | null = null

function rememberFocus() {
  const active = document.activeElement
  opener = active instanceof HTMLElement ? active : null
}

function restoreFocus() {
  if (show.value) return
  if (document.activeElement === document.body) opener?.focus({ preventScroll: true })
  opener = null
}

function onKeydown(event: KeyboardEvent) {
  const popup = event.currentTarget
  const target = event.target
  if (event.defaultPrevented || !(popup instanceof HTMLElement) || !(target instanceof Element)) return
  if (target.closest('.van-popup') !== popup) return

  if (event.key === 'Escape') {
    event.preventDefault()
    show.value = false
    return
  }

  if (event.key !== 'Tab') return

  const controls = Array.from(
    popup.querySelectorAll<HTMLElement>(
      'button, input, select, textarea, a[href], summary, [tabindex]',
    ),
  ).filter(
    (element) => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length,
  )
  const first = controls[0]
  const last = controls[controls.length - 1]
  if (!first || (event.shiftKey && (target === first || target === popup))) {
    event.preventDefault()
    const next = last ?? popup
    next.focus()
  } else if (!event.shiftKey && target === last) {
    event.preventDefault()
    first.focus()
  }
}
</script>

<style scoped>
.responsive-popup {
  height: var(--popup-height, auto);
  max-height: var(--popup-max-height, 100%);
}

@media (min-width: 1024px) {
  .responsive-popup.van-popup--bottom {
    inset: 0;
    width: min(calc(100% - 48px), var(--popup-width, 36rem));
    height: var(--popup-height, fit-content);
    max-height: min(90%, 48rem);
    margin: auto;
    border-radius: var(--radius-xl);
  }

  .responsive-popup.van-popup-slide-bottom-enter-active,
  .responsive-popup.van-popup-slide-bottom-leave-active {
    transform: none;
    transition: opacity var(--van-duration-base);
  }

  .responsive-popup.van-popup-slide-bottom-enter-from,
  .responsive-popup.van-popup-slide-bottom-leave-to {
    opacity: 0;
  }
}
</style>
