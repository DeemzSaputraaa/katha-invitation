<template>
  <div>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Catat pesanan yang masuk lewat WhatsApp, pantau pembayarannya, dan tautkan ke undangan yang dikerjakan.
      </p>
      <button type="button" class="shrink-0 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep" @click="openCreate">
        Catat Pesanan
      </button>
    </div>

    <dl class="mb-5 grid gap-3 sm:grid-cols-3">
      <div v-for="card in summaryCards" :key="card.label" class="admin-card px-5 py-4">
        <dt class="text-xs text-stone-500">{{ card.label }}</dt>
        <dd class="mt-1 font-serif text-2xl font-semibold text-ink">{{ card.value }}</dd>
      </div>
    </dl>

    <form v-if="formOpen" ref="formEl" class="admin-card mb-5 p-5 sm:p-6" @submit.prevent="submit">
      <h3 class="font-serif text-xl font-semibold text-ink">{{ editing ? `Ubah ${editing.orderNumber}` : 'Pesanan baru' }}</h3>
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label for="order-name" class="admin-label">Nama pemesan</label>
          <input id="order-name" v-model="form.customerName" required minlength="2" maxlength="120" class="admin-input">
        </div>
        <div>
          <label for="order-phone" class="admin-label">Nomor WhatsApp</label>
          <input id="order-phone" v-model="form.customerPhone" type="tel" maxlength="30" class="admin-input" placeholder="081234567890">
        </div>
        <div>
          <label for="order-plan" class="admin-label">Paket</label>
          <select id="order-plan" v-model="form.planCode" class="admin-input">
            <option v-for="plan in pricingPlans" :key="plan.id" :value="plan.id">{{ plan.name }}</option>
          </select>
        </div>
        <div>
          <label for="order-template" class="admin-label">Template</label>
          <select id="order-template" v-model="form.templateId" required class="admin-input">
            <option value="" disabled>Pilih template</option>
            <option v-for="template in templates" :key="template.id" :value="template.id">{{ template.name }}</option>
          </select>
        </div>
        <div>
          <label for="order-amount" class="admin-label">Harga (Rp)</label>
          <input id="order-amount" v-model.number="form.amount" type="number" required min="0" step="1" class="admin-input">
        </div>
        <div>
          <label for="order-discount" class="admin-label">Diskon (Rp)</label>
          <input id="order-discount" v-model.number="form.discountAmount" type="number" required min="0" :max="form.amount || 0" step="1" class="admin-input">
        </div>
        <div>
          <label for="order-status" class="admin-label">Status</label>
          <select id="order-status" v-model="form.status" class="admin-input">
            <option v-for="(label, value) in STATUS_LABELS" :key="value" :value="value">{{ label }}</option>
          </select>
        </div>
        <div>
          <label for="order-invitation" class="admin-label">Undangan (opsional)</label>
          <select id="order-invitation" v-model="form.invitationId" class="admin-input">
            <option value="">Belum ditautkan</option>
            <option v-for="invitation in invitationOptions" :key="invitation.id" :value="invitation.id">{{ invitation.title }} (/{{ invitation.slug }})</option>
          </select>
        </div>
        <div class="sm:col-span-2">
          <label for="order-notes" class="admin-label">Catatan</label>
          <textarea id="order-notes" v-model="form.notes" rows="3" maxlength="2000" class="admin-input resize-y" />
        </div>
      </div>
      <div class="mt-5 flex flex-wrap items-center justify-end gap-2">
        <p class="mr-auto text-sm font-bold text-ink">Total {{ formatRupiah(Math.max(0, (form.amount || 0) - (form.discountAmount || 0))) }}</p>
        <button type="button" class="rounded-full border border-stone-200 px-4 py-2.5 text-xs font-bold text-stone-600" :disabled="saving" @click="formOpen = false">Batal</button>
        <button type="submit" class="rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60" :disabled="saving">
          {{ saving ? 'Menyimpan…' : 'Simpan' }}
        </button>
      </div>
    </form>

    <form class="admin-card mb-5 flex flex-col gap-2 p-3 sm:flex-row" @submit.prevent="load">
      <input v-model="search" type="search" aria-label="Cari pesanan" class="admin-input flex-1" placeholder="Cari nama, nomor WhatsApp, atau kode pesanan…">
      <select v-model="statusFilter" aria-label="Filter status" class="admin-input sm:!w-48" @change="load">
        <option value="">Semua status</option>
        <option v-for="(label, value) in STATUS_LABELS" :key="value" :value="value">{{ label }}</option>
      </select>
      <button type="submit" class="rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-stone-700" :disabled="loading">Cari</button>
    </form>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div v-if="loading" class="space-y-2">
      <div v-for="i in 3" :key="i" class="h-20 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200" />
    </div>

    <p v-else-if="!items.length && !errorMessage" class="admin-card px-6 py-12 text-center text-sm text-stone-500">
      {{ search || statusFilter ? 'Tidak ada pesanan yang cocok.' : 'Belum ada pesanan. Catat pesanan pertama dari WhatsApp.' }}
    </p>

    <template v-else-if="items.length">
      <ul class="admin-card divide-y divide-stone-100">
        <li v-for="order in items" :key="order.id" class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <p class="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
              {{ order.customerName || 'Tanpa nama' }}
              <span class="rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide ring-1 ring-inset" :class="STATUS_CLASSES[order.status]">{{ STATUS_LABELS[order.status] }}</span>
            </p>
            <p class="mt-0.5 text-xs text-stone-500">{{ planName(order.planCode) }} · {{ order.template.name }} · {{ formatRupiah(order.totalAmount) }}</p>
            <p class="mt-0.5 text-[11px] text-stone-400">{{ order.orderNumber }} · {{ formatAdminDate(order.createdAt, true) }}</p>
          </div>
          <div class="flex shrink-0 flex-wrap gap-2">
            <NuxtLink v-if="order.invitation" :to="`/admin/invitations/${order.invitation.id}`" class="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50">Undangan</NuxtLink>
            <a v-if="normalizePhone(order.customerPhone)" :href="`https://wa.me/${normalizePhone(order.customerPhone)}`" target="_blank" rel="noopener" class="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50">WhatsApp</a>
            <button type="button" class="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50" @click="openEdit(order)">Ubah</button>
          </div>
        </li>
      </ul>
      <p v-if="total > items.length" class="mt-3 text-center text-xs text-stone-500">Menampilkan {{ items.length }} terbaru dari {{ total }} pesanan. Gunakan pencarian untuk yang lebih lama.</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { formatRupiah, pricingPlans } from '~/data/pricing'
import type { AdminInvitationListItem, AdminTemplate } from '~/types/admin'
import { formatAdminDate } from '~/utils/admin-format'
import { normalizePhone } from '~/utils/guest-links'

definePageMeta({ layout: 'admin', middleware: 'admin' })

type OrderStatus = 'pending' | 'paid' | 'processing' | 'completed' | 'cancelled' | 'refunded'

interface Order {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  planCode: string
  amount: number
  discountAmount: number
  totalAmount: number
  status: OrderStatus
  notes: string
  template: { id: string, name: string }
  invitation: { id: string, title: string, slug: string } | null
  createdAt: string
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Belum bayar',
  paid: 'Sudah bayar',
  processing: 'Dikerjakan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  refunded: 'Dana kembali',
}

const STATUS_CLASSES: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  paid: 'bg-sky-50 text-sky-700 ring-sky-200',
  processing: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-stone-100 text-stone-600 ring-stone-200',
  refunded: 'bg-rose-50 text-rose-700 ring-rose-200',
}

const { adminFetch, errorMessage: getErrorMessage, errorFields } = useAdminApi()
const toast = useAdminToast()

const items = ref<Order[]>([])
const total = ref(0)
const summary = ref({ pending: 0, inProgress: 0, revenue: 0 })
const templates = ref<AdminTemplate[]>([])
const invitations = ref<Array<Pick<AdminInvitationListItem, 'id' | 'title' | 'slug'>>>([])
const loading = ref(true)
const errorMessage = ref('')
const search = ref('')
const statusFilter = ref('')
const formOpen = ref(false)
const formEl = ref<HTMLFormElement | null>(null)
const saving = ref(false)
const editing = ref<Order | null>(null)

const blankForm = () => ({
  customerName: '',
  customerPhone: '',
  planCode: 'premium',
  templateId: '',
  invitationId: '',
  amount: '' as number | '',
  discountAmount: 0,
  status: 'pending' as OrderStatus,
  notes: '',
})
const form = reactive(blankForm())

const summaryCards = computed(() => [
  { label: 'Belum bayar', value: summary.value.pending },
  { label: 'Sudah bayar, belum selesai', value: summary.value.inProgress },
  { label: 'Total pemasukan', value: formatRupiah(summary.value.revenue) },
])

/** Undangan yang sudah tertaut tetap bisa dipilih walau tak ada di daftar terbaru. */
const invitationOptions = computed(() => {
  const linked = editing.value?.invitation
  return linked && !invitations.value.some(item => item.id === linked.id)
    ? [linked, ...invitations.value]
    : invitations.value
})

function planName(code: string): string {
  return pricingPlans.find(plan => plan.id === code)?.name ?? code
}

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await adminFetch<{ ok: true, data: { items: Order[], total: number, summary: typeof summary.value } }>(
      '/api/v1/admin/orders',
      { query: { q: search.value.trim() || undefined, status: statusFilter.value || undefined } },
    )
    items.value = response.data.items
    total.value = response.data.total
    summary.value = response.data.summary
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat pesanan.')
  }
  finally {
    loading.value = false
  }
}

async function loadOptions(): Promise<void> {
  try {
    const [templateResponse, invitationResponse] = await Promise.all([
      adminFetch<{ ok: true, data: { items: AdminTemplate[] } }>('/api/v1/admin/templates'),
      adminFetch<{ ok: true, data: { items: AdminInvitationListItem[] } }>('/api/v1/admin/invitations'),
    ])
    templates.value = templateResponse.data.items
    invitations.value = invitationResponse.data.items
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal memuat pilihan template dan undangan.'))
  }
}

function showForm(): void {
  formOpen.value = true
  void nextTick(() => formEl.value?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
}

function openCreate(): void {
  editing.value = null
  Object.assign(form, blankForm())
  showForm()
}

function openEdit(order: Order): void {
  editing.value = order
  Object.assign(form, {
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    planCode: order.planCode,
    templateId: order.template.id,
    invitationId: order.invitation?.id ?? '',
    amount: order.amount,
    discountAmount: order.discountAmount,
    status: order.status,
    notes: order.notes,
  })
  showForm()
}

async function submit(): Promise<void> {
  saving.value = true
  const body = { ...form, invitationId: form.invitationId || null }

  try {
    if (editing.value) {
      await adminFetch(`/api/v1/admin/orders/${editing.value.id}`, { method: 'PATCH', body })
      toast.success('Pesanan diperbarui.')
    }
    else {
      await adminFetch('/api/v1/admin/orders', { method: 'POST', body })
      toast.success('Pesanan dicatat.')
    }

    formOpen.value = false
    await load()
  }
  catch (error) {
    toast.error(errorFields(error)[0]?.message ?? getErrorMessage(error, 'Gagal menyimpan pesanan.'))
  }
  finally {
    saving.value = false
  }
}

onMounted(() => {
  void load()
  void loadOptions()
})

useHead({ title: 'Pesanan' })
</script>
