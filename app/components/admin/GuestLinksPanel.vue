<template>
  <div class="space-y-5">
    <div v-if="!published" class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-800">
      <strong>Undangan belum dipublikasikan.</strong> Daftar tamu boleh disiapkan sekarang, tetapi tautannya baru bisa dibuka tamu setelah undangan dipublikasikan.
    </div>

    <div class="admin-card p-5 sm:p-6">
      <h3 class="font-serif text-xl font-semibold text-ink">Tautan per Tamu</h3>
      <p class="mt-1 text-xs leading-relaxed text-stone-500">
        Nama tamu tampil di cover undangan. Tulis satu tamu per baris, boleh diikuti nomor WhatsApp. Bisa juga ditempel dari Excel (kolom nama dan nomor).
      </p>
      <div class="mt-4 grid gap-4 lg:grid-cols-2">
        <div>
          <label for="guest-list" class="admin-label">Daftar tamu</label>
          <textarea id="guest-list" v-model="guestText" rows="12" class="admin-input resize-y" placeholder="Bapak Andi, 081234567890&#10;Ibu Sari &amp; Keluarga" />
        </div>
        <div>
          <label for="guest-message" class="admin-label">Isi pesan</label>
          <textarea id="guest-message" v-model="message" rows="12" maxlength="2000" class="admin-input resize-y" />
          <p class="mt-1 text-[11px] text-stone-500">
            <code>{nama}</code>, <code>{pasangan}</code>, dan <code>{link}</code> diganti otomatis.
            <button type="button" class="font-bold text-brand underline" @click="message = DEFAULT_GUEST_MESSAGE">Kembalikan pesan bawaan</button>
          </p>
          <p v-if="!message.includes('{link}')" class="mt-1 text-[11px] font-medium text-rose-600">Pesan belum memuat {link}, jadi tautan undangan tidak akan terkirim.</p>
        </div>
      </div>
      <p class="mt-3 text-[11px] text-stone-400">Daftar tamu hanya tersimpan di browser ini, tidak dikirim ke server.</p>
    </div>

    <div v-if="guests.length" class="admin-card">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-5 py-4">
        <h3 class="font-serif text-lg font-semibold text-ink">{{ guests.length }} tamu <span class="text-xs font-normal text-stone-500">· {{ sentCount }} sudah dibuka di WhatsApp</span></h3>
        <button type="button" class="rounded-full border border-stone-200 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50" @click="copyAll">Salin semua tautan</button>
      </div>
      <ul class="divide-y divide-stone-100">
        <li v-for="guest in guests" :key="guest.key" class="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <p class="text-sm font-bold text-ink">
              {{ guest.name }}
              <span v-if="sent[guest.key]" class="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] uppercase tracking-wide text-emerald-700">Dibuka</span>
            </p>
            <p class="truncate text-[11px] text-stone-500">{{ guest.phone ? `+${guest.phone}` : 'Tanpa nomor: pilih kontak di WhatsApp' }}</p>
          </div>
          <div class="flex shrink-0 flex-wrap gap-2">
            <a :href="guest.link" target="_blank" rel="noopener" class="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50">Lihat</a>
            <button type="button" class="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50" @click="copy(guest.message, 'Pesan disalin.')">Salin pesan</button>
            <a :href="guest.whatsapp" target="_blank" rel="noopener" class="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700" @click="sent[guest.key] = true">Kirim WA</a>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  DEFAULT_GUEST_MESSAGE,
  buildGuestLink,
  buildGuestMessage,
  buildWhatsAppUrl,
  parseGuestLines,
} from '~/utils/guest-links'

const props = defineProps<{
  invitationId: string
  /** Slug yang sudah tersimpan, bukan yang sedang diketik di formulir. */
  slug: string
  couple: string
  published: boolean
}>()

const toast = useAdminToast()
const storageKey = `katha-guests:${props.invitationId}`

const guestText = ref('')
const message = ref(DEFAULT_GUEST_MESSAGE)
const sent = ref<Record<string, boolean>>({})

const guests = computed(() => parseGuestLines(guestText.value).map((guest) => {
  const link = buildGuestLink(window.location.origin, props.slug, guest.name)
  const text = buildGuestMessage(message.value, { nama: guest.name, pasangan: props.couple, link })

  return {
    ...guest,
    key: `${guest.name}|${guest.phone}`,
    link,
    message: text,
    whatsapp: buildWhatsAppUrl(guest.phone, text),
  }
}))

const sentCount = computed(() => guests.value.filter(guest => sent.value[guest.key]).length)

async function copy(text: string, success: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(success)
  }
  catch {
    toast.error('Browser menolak akses clipboard.')
  }
}

function copyAll(): void {
  void copy(guests.value.map(guest => `${guest.name}\t${guest.link}`).join('\n'), 'Semua tautan disalin.')
}

onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    guestText.value = saved.guestText ?? ''
    message.value = saved.message || DEFAULT_GUEST_MESSAGE
    sent.value = saved.sent ?? {}
  }
  catch {
    // Data rusak atau storage diblokir: mulai dari daftar kosong.
  }

  watch([guestText, message, sent], () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        guestText: guestText.value,
        message: message.value,
        sent: sent.value,
      }))
    }
    catch {
      // Storage penuh/diblokir: panel tetap bisa dipakai tanpa penyimpanan.
    }
  }, { deep: true })
})
</script>
