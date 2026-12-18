import type {
  RsvpAttendance,
  RsvpFeedPayload,
  RsvpItem,
  RsvpSubmitPayload,
  RsvpSummary,
} from '~/types/rsvp'
import { isDemoInvitationSlug } from '~/data/demo'
import { isPreviewMode } from '~/utils/static-invitation'

interface ApiEnvelope<T> {
  ok: true
  data: T
}

/**
 * Sumber data RSVP untuk halaman undangan.
 *
 * Alur:
 * 1. Coba API publik (`/api/v1/public/invitations/:slug/rsvps`).
 * 2. Jika undangan belum ada di database (demo katalog), pakai `fallback`
 *    dari data statis dan simpan ucapan baru hanya di memori sesi. Demo tetap
 *    bisa dicoba tanpa menulis apa pun ke database pelanggan.
 *
 * Tidak ada state global: setiap instance template punya feed sendiri sehingga
 * membuka dua undangan di tab berbeda tidak saling menimpa.
 */
export function useInvitationRsvp(options: {
  slug: () => string
  fallback: () => Array<{ name: string, message: string }>
}) {
  const items = ref<RsvpItem[]>([])
  const summary = ref<RsvpSummary>({ hadir: 0, tidakHadir: 0, ragu: 0, total: 0 })
  const nextCursor = ref<string | null>(null)
  const loading = ref(true)
  const loadingMore = ref(false)
  const submitting = ref(false)
  const errorMessage = ref('')
  const submitError = ref('')
  /**
   * true bila API tidak tersedia (demo) sehingga data hanya hidup di memori.
   * Diinisialisasi dari slug agar catatan demo sudah benar sejak render awal
   * (tanpa menunggu hidrasi), lalu `load()` tetap bisa mengubahnya bila API
   * tidak dapat dihubungi.
   *
   * Pratinjau draft admin juga selalu mode lokal supaya tidak ada data tamu
   * yang tertulis ke database dari halaman pratinjau.
   */
  const localOnly = () => !options.slug() || isDemoInvitationSlug(options.slug()) || isPreviewMode()
  const isLocalOnly = ref(localOnly())

  let fallbackApplied = false

  const hasMore = computed(() => Boolean(nextCursor.value))

  /** Ucapan dari data statis demo, diberi id & waktu sintetis yang stabil. */
  function seedFallback(): void {
    if (fallbackApplied) {
      return
    }

    fallbackApplied = true
    const now = Date.now()

    items.value = options.fallback().map((wish, index) => ({
      id: `demo-${index}`,
      guestName: wish.name,
      message: wish.message,
      // Demo memakai status hadir agar kedua kartu ringkasan tidak nol semua.
      attendance: 'hadir' as RsvpAttendance,
      guestCount: 1,
      createdAt: new Date(now - (index + 1) * 36 * 60 * 1000).toISOString(),
    }))

    recalculate()
  }

  function recalculate(): void {
    const hadir = items.value.filter(item => item.attendance === 'hadir').length
    const tidakHadir = items.value.filter(item => item.attendance === 'tidak_hadir').length
    const ragu = items.value.filter(item => item.attendance === 'ragu').length
    summary.value = { hadir, tidakHadir, ragu, total: hadir + tidakHadir + ragu }
  }

  async function load(): Promise<void> {
    loading.value = true
    errorMessage.value = ''

    // Tanpa slug (mis. preview admin) tidak ada endpoint publik yang sah:
    // langsung mode lokal supaya form tidak pernah menulis data sungguhan.
  // Slug template katalog (aurelia/florena/rosalia/amalia) adalah demo,
  // jadi jangan memanggil API. Undangan yang dikelola staff memakai slug sendiri dan
    // tetap diarahkan ke API RSVP (PHP di hPanel atau API Nuxt saat dev).
    if (localOnly()) {
      isLocalOnly.value = true
      seedFallback()
      loading.value = false
      return
    }

    try {
      const response = await $fetch<ApiEnvelope<RsvpFeedPayload>>(
        `/api/v1/public/invitations/${encodeURIComponent(options.slug())}/rsvps`,
        { credentials: 'omit' },
      )

      items.value = response.data.items
      summary.value = response.data.summary
      nextCursor.value = response.data.nextCursor
    }
    catch {
      // Demo atau undangan yang belum dipublikasikan: pakai data statis.
      isLocalOnly.value = true
      seedFallback()
    }
    finally {
      loading.value = false
    }
  }

  async function loadMore(): Promise<void> {
    if (!nextCursor.value || loadingMore.value || isLocalOnly.value) {
      return
    }

    loadingMore.value = true

    try {
      const response = await $fetch<ApiEnvelope<RsvpFeedPayload>>(
        `/api/v1/public/invitations/${encodeURIComponent(options.slug())}/rsvps`,
        {
          credentials: 'omit',
          query: { before: nextCursor.value },
        },
      )

      items.value = [...items.value, ...response.data.items]
      nextCursor.value = response.data.nextCursor
      summary.value = response.data.summary
    }
    catch {
      // Biarkan tombol tetap ada; tamu bisa mencoba lagi.
    }
    finally {
      loadingMore.value = false
    }
  }

  async function submit(payload: RsvpSubmitPayload): Promise<boolean> {
    submitError.value = ''
    submitting.value = true

    try {
      if (isLocalOnly.value) {
        // Demo: simpan di memori agar form terasa nyata tanpa menyentuh database.
        items.value = [
          {
            id: `local-${Date.now()}`,
            guestName: payload.guestName,
            message: payload.message,
            attendance: payload.attendance,
            guestCount: payload.attendance === 'hadir' ? (payload.guestCount ?? 1) : 0,
            createdAt: new Date().toISOString(),
          },
          ...items.value,
        ]
        recalculate()
        return true
      }

      const response = await $fetch<ApiEnvelope<RsvpItem>>(
        `/api/v1/public/invitations/${encodeURIComponent(options.slug())}/rsvps`,
        {
          method: 'POST',
          // RSVP adalah aksi publik: jangan kirim cookie session milik staff
          // yang sedang login di browser yang sama. Tanpa cookie, middleware
          // tidak menuntut header CSRF, dan data tamu tetap tunduk pada
          // validasi + rate limit server.
          credentials: 'omit',
          body: payload,
        },
      )

      items.value = [response.data, ...items.value]

      // Ringkasan berasal dari server dan mencakup semua halaman; jangan
      // dihitung ulang dari `items` yang mungkin hanya sebagian (paginasi).
      const bucket = response.data.attendance === 'hadir'
        ? 'hadir'
        : response.data.attendance === 'tidak_hadir'
          ? 'tidakHadir'
          : 'ragu'
      summary.value = {
        ...summary.value,
        [bucket]: summary.value[bucket] + 1,
        total: summary.value.total + 1,
      }

      return true
    }
    catch (error) {
      const data = (error as { data?: { data?: { error?: { message?: string } }, error?: { message?: string } } }).data
      submitError.value = data?.data?.error?.message
        ?? data?.error?.message
        ?? 'Ucapan gagal dikirim. Periksa koneksi lalu coba lagi.'
      return false
    }
    finally {
      submitting.value = false
    }
  }

  return {
    items,
    summary,
    nextCursor,
    hasMore,
    loading,
    loadingMore,
    submitting,
    errorMessage,
    submitError,
    isLocalOnly,
    load,
    loadMore,
    submit,
  }
}
