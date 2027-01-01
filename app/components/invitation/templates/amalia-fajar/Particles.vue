<!-- Pengganti ringan partikel emas three.js pada website asli. -->
<template>
  <canvas ref="canvas" class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
</template>

<script setup lang="ts">
const canvas = ref<HTMLCanvasElement | null>(null)
let frame = 0

const random = (seed: number) => { const x = Math.sin(seed) * 10000; return x - Math.floor(x) }
const points = Array.from({ length: 600 }, (_, i) => {
  const theta = random((i + 1) * 1.37) * 2 * Math.PI
  const phi = Math.acos(random((i + 1) * 2.17) * 2 - 1)
  const r = 2 + random((i + 1) * 3.11) * 8
  return [r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi)] as const
})

onMounted(() => {
  const el = canvas.value
  const context = el?.getContext('2d')
  if (!el || !context) return
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function draw(time: number) {
    const width = el!.clientWidth
    const height = el!.clientHeight
    if (el!.width !== width || el!.height !== height) { el!.width = width; el!.height = height }
    context!.clearRect(0, 0, width, height)
    context!.fillStyle = 'rgba(201, 169, 110, 0.5)'
    const a = -time * 0.00005
    const b = -time * 0.00008
    const focal = height / (2 * Math.tan(Math.PI / 6))
    for (const [x, y, z] of points) {
      const y1 = y * Math.cos(a) - z * Math.sin(a)
      const z1 = y * Math.sin(a) + z * Math.cos(a)
      const x2 = x * Math.cos(b) + z1 * Math.sin(b)
      const depth = 6 - (-x * Math.sin(b) + z1 * Math.cos(b))
      if (depth < 2) continue
      const size = (0.04 * focal) / depth
      context!.fillRect(width / 2 + (x2 * focal) / depth, height / 2 - (y1 * focal) / depth, size, size)
    }
    if (!still) frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
})
onUnmounted(() => cancelAnimationFrame(frame))
</script>
