import { useEffect, useRef } from 'react'

export default function ParticleCanvas({ enabled }) {
  const canvasRef = useRef(null)
  useEffect(() => {
    if (!enabled || !window.matchMedia('(pointer: fine)').matches) return
    const canvas = canvasRef.current, context = canvas.getContext('2d'), particles = []
    let frame, last = 0
    const size = () => { canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio; context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0) }
    const move = (event) => { const now = performance.now(); if (now - last < 28) return; last = now; particles.push({ x: event.clientX, y: event.clientY, born: now }); if (particles.length > 28) particles.shift() }
    const draw = (now) => { context.clearRect(0, 0, innerWidth, innerHeight); for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i], age = now - p.born; if (age > 390) { particles.splice(i, 1); continue }; context.fillStyle = `rgba(122, 142, 255, ${.22 * (1 - age / 390)})`; context.beginPath(); context.arc(p.x, p.y, 1.5 + age / 210, 0, Math.PI * 2); context.fill() } frame = requestAnimationFrame(draw) }
    size(); addEventListener('resize', size); addEventListener('pointermove', move, { passive: true }); frame = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(frame); removeEventListener('resize', size); removeEventListener('pointermove', move) }
  }, [enabled])
  return <canvas ref={canvasRef} className="particle-canvas" aria-hidden="true" />
}
