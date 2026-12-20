<template>
  <section id="az-rsvp" class="az-section az-section--ivory" aria-labelledby="az-rsvp-title">
    <div class="az-container">
      <div class="az-layout">
        <div class="az-layout__rail" data-az-reveal>
          <span class="az-rail__index">07</span>
          <span class="az-rail__line" aria-hidden="true" />
          <span class="az-rail__label">Ucapan &amp; Doa</span>
        </div>

        <div>
          <h2 id="az-rsvp-title" class="az-heading" data-az-reveal>
            Ucapan <em>&amp; doa</em>
          </h2>
          <p class="az-rsvp__lede" data-az-reveal style="--az-i: 1">
            Tinggalkan doa untuk kami, dan beri tahu apakah Anda bisa hadir.
          </p>

          <!-- Dua halaman yang saling berhadapan, seperti buku tamu: kiri untuk
               menulis, kanan untuk membaca apa yang sudah ditulis tamu lain. -->
          <div class="az-rsvp" data-az-reveal style="--az-i: 2">
            <div class="az-rsvp__page az-rsvp__page--write">
              <header class="az-rsvp__head">
                <h3 class="az-rsvp__title">Kirim ucapan</h3>
                <p class="az-rsvp__meta">
                  <span>{{ summary.total }}</span> ucapan sejauh ini
                </p>
              </header>

              <!-- Rekap kehadiran: satu garis tally, seperti hitungan di halaman
                   buku tamu — bukan dua kartu ringkasan terpisah. -->
              <div class="az-rsvp__tally" role="group" aria-label="Rekap konfirmasi kehadiran">
                <div class="az-rsvp__count az-rsvp__count--yes">
                  <span class="az-rsvp__count-value">{{ summary.hadir }}</span>
                  <span class="az-rsvp__count-label">
                    <i aria-hidden="true" />
                    Hadir
                  </span>
                </div>
                <div class="az-rsvp__count az-rsvp__count--no">
                  <span class="az-rsvp__count-value">{{ summary.tidakHadir }}</span>
                  <span class="az-rsvp__count-label">
                    <i aria-hidden="true" />
                    Tidak hadir
                  </span>
                </div>
                <div class="az-rsvp__count az-rsvp__count--maybe">
                  <span class="az-rsvp__count-value">{{ summary.ragu }}</span>
                  <span class="az-rsvp__count-label">
                    <i aria-hidden="true" />
                    Masih ragu
                  </span>
                </div>
              </div>

              <form class="az-rsvp__form" novalidate @submit.prevent="handleSubmit">
                <div class="az-field">
                  <label class="az-field__label" for="az-rsvp-name">Nama</label>
                  <input
                    id="az-rsvp-name"
                    v-model="form.guestName"
                    class="az-field__input"
                    type="text"
                    name="name"
                    maxlength="120"
                    autocomplete="name"
                    placeholder="Nama Anda"
                    :aria-invalid="Boolean(fieldErrors.guestName)"
                    :aria-describedby="fieldErrors.guestName ? 'az-rsvp-name-error' : undefined"
                  >
                  <p v-if="fieldErrors.guestName" id="az-rsvp-name-error" class="az-field__error">
                    {{ fieldErrors.guestName }}
                  </p>
                </div>

                <div class="az-field">
                  <div class="az-field__row">
                    <label class="az-field__label" for="az-rsvp-message">
                      Ucapan <span class="az-field__optional">opsional</span>
                    </label>
                    <span class="az-field__counter" aria-hidden="true">{{ form.message.length }}/1000</span>
                  </div>
                  <textarea
                    id="az-rsvp-message"
                    v-model="form.message"
                    class="az-field__input az-field__input--area"
                    name="message"
                    rows="4"
                    maxlength="1000"
                    placeholder="Tulis doa atau pesan untuk mempelai…"
                  />
                </div>

                <fieldset class="az-field az-field--choice">
                  <legend class="az-field__label">Konfirmasi kehadiran</legend>
                  <div class="az-choice">
                    <label
                      v-for="option in attendanceOptions"
                      :key="option.value"
                      class="az-choice__option"
                      :class="[
                        `az-choice__option--${option.tone}`,
                        { 'is-checked': form.attendance === option.value },
                      ]"
                    >
                      <input
                        v-model="form.attendance"
                        class="az-choice__input"
                        type="radio"
                        name="attendance"
                        :value="option.value"
                      >
                      <svg class="az-choice__mark" viewBox="0 0 24 24" aria-hidden="true">
                        <path v-if="option.value === 'hadir'" d="m5 13 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <path v-else-if="option.value === 'ragu'" d="M9.6 9a2.5 2.5 0 1 1 3.3 2.38c-.86.3-1.1 1.02-1.1 1.82M12 17h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        <path v-else d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                      </svg>
                      <span>{{ option.label }}</span>
                    </label>
                  </div>
                </fieldset>

                <button class="az-rsvp__submit" type="submit" :disabled="submitting">
                  <span>{{ submitting ? 'Mengirim…' : 'Kirim' }}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 12h15m0 0-6-6m6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </button>

                <p v-if="submitError" class="az-rsvp__alert" role="alert">{{ submitError }}</p>
                <p v-else-if="justSent" class="az-rsvp__success" role="status">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m5 13 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                  {{ isLocalOnly
                    ? 'Terima kasih, ucapan Anda ditambahkan ke mode demo ini dan tidak tersimpan permanen.'
                    : 'Terima kasih, ucapan Anda sudah tersimpan.' }}
                </p>
                <p v-if="isLocalOnly" class="az-rsvp__hint">
                  Mode demo: ucapan hanya tampil selama halaman ini terbuka dan tidak tersimpan permanen.
                </p>
              </form>
            </div>

            <div class="az-rsvp__page az-rsvp__page--read">
              <header class="az-rsvp__head">
                <h3 class="az-rsvp__title">Ucapan &amp; doa</h3>
                <p class="az-rsvp__meta">
                  <span>{{ summary.total }}</span> tamu mengisi
                </p>
              </header>

              <div v-if="loading" class="az-rsvp__skeleton" aria-hidden="true">
                <div v-for="i in 3" :key="i" class="az-rsvp__skeleton-row">
                  <span class="az-rsvp__skeleton-avatar" />
                  <span class="az-rsvp__skeleton-lines">
                    <span />
                    <span />
                  </span>
                </div>
              </div>

              <p v-else-if="items.length === 0" class="az-rsvp__empty">
                Belum ada ucapan. Jadilah yang pertama menuliskan doa untuk mempelai.
              </p>

              <ol v-else class="az-rsvp__feed">
                <li
                  v-for="item in items"
                  :key="item.id"
                  class="az-wish"
                  :class="{ 'is-fresh': item.id === freshId }"
                >
                  <span class="az-wish__avatar" aria-hidden="true">{{ initialOf(item.guestName) }}</span>
                  <div class="az-wish__body">
                    <div class="az-wish__line">
                      <p class="az-wish__name">{{ item.guestName }}</p>
                      <span class="az-wish__badge" :class="`az-wish__badge--${attendanceTone(item.attendance)}`">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path v-if="item.attendance === 'hadir'" d="m5 13 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                          <path v-else-if="item.attendance === 'ragu'" d="M9.6 9a2.5 2.5 0 1 1 3.3 2.38c-.86.3-1.1 1.02-1.1 1.82M12 17h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                          <path v-else d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                        </svg>
                        {{ RSVP_ATTENDANCE_LABEL[item.attendance] }}
                      </span>
                    </div>
                    <p v-if="item.message" class="az-wish__message">{{ item.message }}</p>
                    <p class="az-wish__time">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5" />
                        <path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                      </svg>
                      <time :datetime="item.createdAt">{{ relativeTime(item.createdAt) }}</time>
                    </p>
                  </div>
                </li>
              </ol>

              <button
                v-if="hasMore && !loading"
                class="az-rsvp__more"
                type="button"
                :disabled="loadingMore"
                @click="loadMore"
              >
                {{ loadingMore ? 'Memuat…' : 'Ucapan sebelumnya' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { RsvpAttendance } from '~/types/rsvp'
import { formatRsvpRelativeTime, RSVP_ATTENDANCE_LABEL } from '~/types/rsvp'
import { validateRsvpForm } from '~/utils/rsvp-form'

const props = withDefaults(defineProps<{
  /** Slug undangan untuk endpoint RSVP. Kosong = mode demo lokal. */
  slug?: string
  /** Ucapan contoh dari data statis (dipakai saat undangan demo). */
  fallbackWishes?: Array<{ name: string, message: string }>
}>(), {
  slug: '',
  fallbackWishes: () => [],
})

const attendanceOptions: Array<{ value: RsvpAttendance, label: string, tone: 'yes' | 'no' | 'maybe' }> = [
  { value: 'hadir', label: 'Hadir', tone: 'yes' },
  { value: 'tidak_hadir', label: 'Tidak hadir', tone: 'no' },
  { value: 'ragu', label: 'Masih ragu', tone: 'maybe' },
]

const form = reactive<{ guestName: string, message: string, attendance: RsvpAttendance | '' }>({
  guestName: '',
  message: '',
  attendance: '',
})

const fieldErrors = reactive<{ guestName: string }>({
  guestName: '',
})
const justSent = ref(false)
const freshId = ref<string | null>(null)
let sentTimer: ReturnType<typeof setTimeout> | null = null

const rsvp = useInvitationRsvp({
  slug: () => props.slug,
  fallback: () => props.fallbackWishes,
})

const { items, summary, hasMore, loading, loadingMore, submitting, submitError, isLocalOnly, loadMore, submit } = rsvp

function initialOf(name: string): string {
  return (name.trim().charAt(0) || '?').toUpperCase()
}

function relativeTime(value: string): string {
  return formatRsvpRelativeTime(value)
}

function attendanceTone(attendance: RsvpAttendance): 'yes' | 'no' | 'maybe' {
  if (attendance === 'hadir') return 'yes'
  if (attendance === 'ragu') return 'maybe'
  return 'no'
}

// Ganti pilihan kehadiran: bersihkan pesan error lama agar tidak menempel.
watch(() => form.attendance, () => {
  submitError.value = ''
})

async function handleSubmit(): Promise<void> {
  justSent.value = false
  submitError.value = ''

  const result = validateRsvpForm({
    guestName: form.guestName,
    message: form.message,
    attendance: form.attendance,
  })
  fieldErrors.guestName = result.fieldErrors.guestName ?? ''

  if (!result.valid || !result.payload) {
    if (result.formError) {
      submitError.value = result.formError
    }
    return
  }

  const ok = await submit(result.payload)

  if (!ok) {
    return
  }

  // Ucapan baru selalu masuk di paling atas; tandai sebentar agar tamu
  // melihat hasil tindakannya, bukan sekadar form yang kosong.
  const newest = items.value[0]
  freshId.value = newest?.id ?? null

  form.guestName = ''
  form.message = ''
  form.attendance = ''
  justSent.value = true

  if (sentTimer) {
    clearTimeout(sentTimer)
  }

  sentTimer = setTimeout(() => {
    justSent.value = false
    freshId.value = null
  }, 6000)
}

onMounted(() => {
  void rsvp.load()
})

onBeforeUnmount(() => {
  if (sentTimer) {
    clearTimeout(sentTimer)
  }
})
</script>
