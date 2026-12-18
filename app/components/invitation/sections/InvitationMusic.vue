<template>
  <!--
    Musik latar undangan — tombol melayang play/pause.
    Autoplay dipicu dari template (klik "Buka Undangan" = user gesture,
    sehingga diizinkan browser). Audio di-loop selama undangan dibuka.

    `avoidSelector` menunjuk elemen aksi utama (mis. tombol Kirim RSVP). Bila
    tombol ini akan menutupi elemen tersebut, tombol musik menyembunyikan diri
    sementara agar tidak mencuri klik. Audio tetap berjalan.
  -->
  <div
    ref="rootEl"
    class="invitation-music-fab fixed bottom-6 right-6 z-[60] transition-opacity duration-200"
    :class="yielding ? 'pointer-events-none opacity-0' : ''"
    :aria-hidden="yielding ? 'true' : undefined"
  >
    <audio
      ref="audioEl"
      :src="src"
      loop
      preload="none"
      @play="isPlaying = true"
      @pause="isPlaying = false"
    />
    <button
      type="button"
      :aria-pressed="isPlaying ? 'true' : 'false'"
      :aria-label="isPlaying ? 'Matikan musik latar' : 'Nyalakan musik latar'"
      :title="isPlaying ? 'Matikan musik' : 'Nyalakan musik'"
      class="flex h-12 w-12 items-center justify-center rounded-full shadow-lg transition hover:scale-105 active:scale-95"
      :style="btnStyle"
      :tabindex="yielding ? -1 : undefined"
      @click="toggle"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        :class="isPlaying ? 'animate-[spin_4s_linear_infinite] motion-reduce:animate-none' : ''"
      >
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
      <span
        v-if="!isPlaying"
        class="absolute h-8 w-0.5 rotate-45 rounded-full"
        :style="{ background: 'currentColor' }"
        aria-hidden="true"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    /** URL file audio (mp3). */
    src: string
    /** Warna latar tombol. */
    bgColor?: string
    /** Warna ikon. */
    iconColor?: string
    /**
     * Selector elemen aksi utama yang tidak boleh tertutup tombol musik.
     * Bila tombol musik beririsan dengan elemen ini, tombol disembunyikan
     * sementara (audio tetap berjalan) supaya klik tamu tidak terhalang.
     */
    avoidSelector?: string
  }>(),
  {
    bgColor: '#1A4F7A',
    iconColor: '#E5F0FA',
    avoidSelector: '',
  },
)

const rootEl = ref<HTMLElement | null>(null)
const audioEl = ref<HTMLAudioElement | null>(null)
const isPlaying = ref(false)
/** True jika tamu mematikan via tombol — auto-resume dimatikan sampai play manual. */
const userPaused = ref(false)
/** Ingat status sebelum tab disembunyikan untuk auto-resume. */
let resumeOnVisible = false

/** True saat tombol menyingkir karena menutupi elemen aksi utama. */
const { yielding } = useFloatingAvoid(rootEl, () => props.avoidSelector)

const btnStyle = computed(() => ({
  background: props.bgColor,
  color: props.iconColor,
}))

async function play() {
  try {
    await audioEl.value?.play()
  }
  catch {
    // Autoplay ditolak browser / file gagal dimuat — biarkan user
    // menyalakan manual via tombol.
  }
}

function pause() {
  audioEl.value?.pause()
}

function toggle() {
  if (isPlaying.value) {
    userPaused.value = true
    pause()
  }
  else {
    userPaused.value = false
    resumeOnVisible = false
    void play()
  }
}

function onVisibilityChange() {
  if (document.hidden) {
    // Tab/aplikasi disembunyikan → pause sementara, ingat statusnya.
    resumeOnVisible = isPlaying.value
    pause()
  }
  else if (resumeOnVisible && !userPaused.value) {
    // Kembali ke halaman → lanjutkan, kecuali tamu mematikan manual.
    resumeOnVisible = false
    void play()
  }
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', pause)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('pagehide', pause)
  pause()
})

defineExpose({ play, pause })
</script>
