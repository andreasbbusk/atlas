import { onMounted, onUnmounted, ref } from 'vue'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { QUEUE, STEP, clamp, end, passages, slug, smooth } from '../core/journey'

// Scroll position through the story in passages, driven by Lenis and chapter links.
export function useTour(reduced: boolean, beforeJump: () => void) {
  const position = ref(0)
  let lenis: Lenis

  function update(scroll: number) {
    position.value = clamp(scroll / STEP, 0, end)
  }
  function select(i: number, immediate = false) {
    lenis.scrollTo(clamp(i, 0, end) * STEP, {
      immediate: reduced || immediate,
      duration: 1.05,
      easing: smooth,
    })
  }
  // Open the chapter a link names, then clear the fragment so the URL stays clean.
  function fromHash() {
    beforeJump()
    const i = passages.findIndex(
      ({ chapter }) => '#' + slug(chapter) === location.hash,
    )
    if (i >= 0)
      history.replaceState(history.state, '', location.pathname + location.search)
    select(Math.max(0, i), true)
    update(window.scrollY)
  }

  onMounted(() => {
    lenis = new Lenis({
      autoRaf: true,
      virtualScroll({ event, deltaY }) {
        if (!(event instanceof WheelEvent) || event.ctrlKey || !deltaY)
          return true
        if (event.cancelable) event.preventDefault()
        // Limit queued travel, discarding momentum as soon as direction changes.
        const pending = lenis.targetScroll - lenis.scroll
        const direction = Math.sign(deltaY)
        const ahead = Math.max(0, pending * direction)
        const travel = Math.min(STEP * QUEUE, ahead + Math.abs(deltaY))
        lenis.scrollTo(lenis.scroll + direction * travel, {
          programmatic: false,
          lerp: 0.095,
        })
        return false
      },
    })
    lenis.on('scroll', ({ scroll }: Lenis) => update(scroll))
    fromHash()
    window.addEventListener('hashchange', fromHash)
  })
  onUnmounted(() => {
    lenis.destroy()
    window.removeEventListener('hashchange', fromHash)
  })

  return {
    position,
    select,
    stop: () => lenis.stop(),
    start: () => lenis.start(),
  }
}
