import { useEffect } from 'react'

export function useMousePosition(enabled) {
  useEffect(() => {
    if (!enabled || !window.matchMedia('(pointer: fine)').matches) return
    let frame
    const move = (event) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--mouse-x', `${event.clientX}px`)
        document.documentElement.style.setProperty('--mouse-y', `${event.clientY}px`)
      })
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', move) }
  }, [enabled])
}
