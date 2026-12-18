<template>
  <section aria-label="Ucapan dan doa" class="px-6 py-14 sm:py-16">
    <div class="landscape:grid landscape:grid-cols-[240px_1fr] landscape:items-start landscape:gap-10">
      <div class="mb-8 landscape:mb-0 landscape:sticky landscape:top-24 landscape:self-start">
        <h2
          v-if="title"
          :class="[titleClass ?? 'font-serif text-4xl font-medium sm:text-5xl', 'landscape:[writing-mode:vertical-rl]']"
        >
          {{ title }}
        </h2>
        <div
          class="mt-4 h-px w-12 landscape:mt-6 landscape:h-20 landscape:w-px"
          :style="{ background: accent }"
          aria-hidden="true"
        />
      </div>
      <div class="min-w-0">
        <p
          v-if="isLocalOnly"
          class="mx-auto max-w-xl text-[12px] leading-relaxed"
          :class="dark ? 'text-stone-400' : 'text-stone-500'"
        >
          Mode demo: ucapan hanya tampil selama halaman ini terbuka dan tidak tersimpan permanen.
        </p>
        <form class="mx-auto mt-3 grid max-w-xl gap-3 sm:grid-cols-[1fr_1fr_auto]" @submit.prevent="handleSubmit">
          <label :for="`${uid}-nama`" class="sr-only">Nama</label>
          <input
            :id="`${uid}-nama`"
            v-model="draft.nama"
            type="text"
            required
            maxlength="120"
            placeholder="Nama"
            autocomplete="name"
            class="rounded-lg border bg-white px-4 py-3 text-[15px] text-stone-900 placeholder:text-stone-400"
            :class="dark ? 'border-white/20' : 'border-stone-300'"
          >
          <label :for="`${uid}-pesan`" class="sr-only">Ucapan</label>
          <input
            :id="`${uid}-pesan`"
            v-model="draft.pesan"
            type="text"
            required
            maxlength="1000"
            placeholder="Tulis ucapan terbaikmu…"
            class="rounded-lg border bg-white px-4 py-3 text-[15px] text-stone-900 placeholder:text-stone-400"
            :class="dark ? 'border-white/20' : 'border-stone-300'"
          >
          <button
            type="submit"
            class="rounded-full px-6 py-3 text-[15px] font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            :style="{ background: accent }"
            :disabled="submitting"
          >
            {{ submitting ? 'Mengirim…' : 'Kirim' }}
          </button>
        </form>
        <p
          v-if="formError || submitError"
          role="alert"
          class="mx-auto mt-3 max-w-xl rounded-lg bg-red-50 px-4 py-3 text-center text-sm text-red-800"
        >
          {{ formError || submitError }}
        </p>
        <p
          v-else-if="sent"
          role="status"
          class="mx-auto mt-3 max-w-xl rounded-lg bg-green-50 px-4 py-3 text-center text-sm text-green-800"
        >
          {{ isLocalOnly
            ? 'Terima kasih! Ucapanmu tersimpan di mode demo ini dan tidak dikirim ke pemilik acara.'
            : 'Terima kasih! Ucapanmu sudah tersimpan.' }}
        </p>
        <ul class="mx-auto mt-8 max-w-xl space-y-3">
          <li
            v-for="w in wishes"
            :key="w.id"
            class="rounded-xl px-5 py-4 ring-1"
            :class="dark ? 'bg-white/5 ring-white/15' : 'bg-white ring-stone-200'"
          >
            <p class="text-sm font-semibold" :style="{ color: nameColor }">{{ w.name }}</p>
            <p class="mt-1 text-[15px] leading-relaxed" :class="dark ? 'text-stone-300' : 'text-stone-600'">
              {{ w.message }}
            </p>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { InvitationSectionProps } from '~/types/invitation'

const props = withDefaults(
  defineProps<InvitationSectionProps & { title?: string; nameColor?: string; slug?: string }>(),
  {
    accent: '#1C1917',
    dark: false,
    title: 'Ucapan & Doa',
    nameColor: undefined,
    slug: '',
  },
)

const uid = useId()
const draft = reactive({ nama: '', pesan: '' })
const formError = ref('')
const sent = ref(false)

const rsvp = useInvitationRsvp({
  slug: () => props.slug,
  fallback: () => props.data.wishes,
})

const { items, submitting, submitError, isLocalOnly, submit } = rsvp

/** Form ucapan tidak punya pilihan kehadiran; baris tanpa pesan tidak ditampilkan. */
const wishes = computed(() =>
  items.value
    .filter(item => item.message.trim() !== '')
    .map(item => ({ id: item.id, name: item.guestName, message: item.message })),
)

onMounted(() => {
  void rsvp.load()
})

async function handleSubmit(): Promise<void> {
  formError.value = ''
  sent.value = false

  const guestName = draft.nama.trim()
  const message = draft.pesan.trim()

  if (!guestName) {
    formError.value = 'Nama wajib diisi.'
    return
  }

  if (!message) {
    formError.value = 'Ucapan wajib diisi.'
    return
  }

  // Kontrak API mewajibkan `attendance`. Form ucapan tidak menanyakan
  // kehadiran, jadi dipakai status netral `ragu` dengan jumlah tamu 0.
  const ok = await submit({
    guestName,
    message,
    attendance: 'ragu',
    guestCount: 0,
  })

  if (!ok) {
    return
  }

  draft.nama = ''
  draft.pesan = ''
  sent.value = true
}
</script>
