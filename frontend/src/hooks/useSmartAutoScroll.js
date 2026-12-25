import { useCallback, useEffect, useRef, useState } from 'react'

export function useSmartAutoScroll(dependency) {
  const ref = useRef(null)
  const [nearBottom, setNearBottom] = useState(true)
  const onScroll = useCallback(() => {
    const node = ref.current
    if (node) setNearBottom(node.scrollHeight - node.scrollTop - node.clientHeight < 112)
  }, [])
  useEffect(() => {
    if (!nearBottom || !ref.current) return
    const node = ref.current
    let frame
    const tick = () => { node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' }); frame = requestAnimationFrame(() => cancelAnimationFrame(frame)) }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [dependency, nearBottom])
  const jump = () => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' })
  return { ref, nearBottom, onScroll, jump }
}
