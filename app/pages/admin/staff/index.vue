<template>
  <div>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Tambah dan kelola akun admin. Setiap <strong>admin</strong> hanya melihat undangan miliknya,
        sedangkan <strong>super admin</strong> melihat semuanya.
      </p>
      <button type="button" class="shrink-0 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep" @click="openCreate">
        Tambah Admin
      </button>
    </div>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <form v-if="formOpen" class="admin-card mb-5 p-5 sm:p-6" @submit.prevent="submit">
      <h3 class="font-serif text-xl font-semibold text-ink">{{ editing ? `Ubah akun ${editing.name}` : 'Akun baru' }}</h3>
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label for="staff-name" class="admin-label">Nama</label>
          <input id="staff-name" v-model="form.name" required minlength="2" maxlength="120" class="admin-input">
        </div>
        <div>
          <label for="staff-email" class="admin-label">Email</label>
          <input id="staff-email" v-model="form.email" type="email" required maxlength="255" autocomplete="off" class="admin-input disabled:opacity-60" :disabled="Boolean(editing)">
        </div>
        <div>
          <label for="staff-password" class="admin-label">{{ editing ? 'Password baru (opsional)' : 'Password' }}</label>
          <input id="staff-password" v-model="form.password" type="password" minlength="8" maxlength="128" autocomplete="new-password" class="admin-input disabled:opacity-60" :required="!editing" :disabled="editingSelf" :placeholder="editing ? 'Kosongkan bila tidak diganti' : 'Minimal 8 karakter'">
        </div>
        <div>
          <label for="staff-role" class="admin-label">Peran</label>
          <select id="staff-role" v-model="form.role" class="admin-input disabled:opacity-60" :disabled="editingSelf">
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>
      </div>
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="rounded-full border border-stone-200 px-4 py-2.5 text-xs font-bold text-stone-600" :disabled="saving" @click="formOpen = false">Batal</button>
        <button type="submit" class="rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60" :disabled="saving">
          {{ saving ? 'Menyimpan…' : 'Simpan' }}
        </button>
      </div>
    </form>

    <div v-if="loading" class="space-y-2">
      <div v-for="i in 3" :key="i" class="h-20 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200" />
    </div>

    <ul v-else class="admin-card divide-y divide-stone-100">
      <li v-for="staff in items" :key="staff.id" class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-w-0">
          <p class="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
            {{ staff.name }}
            <span class="rounded-full bg-cream px-2 py-0.5 text-[10px] uppercase tracking-wide text-brand">{{ staff.role === 'super_admin' ? 'Super Admin' : 'Admin' }}</span>
            <span v-if="!staff.isActive" class="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] uppercase tracking-wide text-stone-600">Nonaktif</span>
            <span v-if="staff.id === user?.id" class="text-[11px] font-medium text-stone-400">(Anda)</span>
          </p>
          <p class="truncate text-xs text-stone-500">{{ staff.email }}</p>
          <p class="mt-0.5 text-[11px] text-stone-400">
            {{ staff.invitationCount }} undangan · Login terakhir {{ staff.lastLoginAt ? formatAdminDate(staff.lastLoginAt, true) : 'belum pernah' }}
          </p>
        </div>
        <div class="flex shrink-0 flex-wrap gap-2">
          <button type="button" class="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50" @click="openEdit(staff)">Ubah</button>
          <template v-if="staff.id !== user?.id">
            <button type="button" class="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50 disabled:opacity-60" :disabled="busyId === staff.id" @click="toggleActive(staff)">
              {{ staff.isActive ? 'Nonaktifkan' : 'Aktifkan' }}
            </button>
            <button type="button" class="rounded-full border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50" @click="deletingStaff = staff">Hapus</button>
          </template>
        </div>
      </li>
    </ul>

    <AdminConfirmDialog
      :open="Boolean(deletingStaff)"
      title="Hapus akun?"
      :message="deletingStaff ? `Akun ${deletingStaff.email} tidak bisa login lagi. ${deletingStaff.invitationCount} undangan miliknya tetap tersimpan, tetapi hanya terlihat oleh super admin.` : ''"
      confirm-label="Hapus Akun"
      danger
      :loading="deleting"
      @close="deletingStaff = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { formatAdminDate } from '~/utils/admin-format'

definePageMeta({ layout: 'admin', middleware: 'super-admin' })

interface Staff {
  id: string
  name: string
  email: string
  role: 'admin' | 'super_admin'
  isActive: boolean
  invitationCount: number
  lastLoginAt: string | null
}

const { adminFetch, user, errorMessage: getErrorMessage, errorFields } = useAdminApi()
const toast = useAdminToast()

const items = ref<Staff[]>([])
const loading = ref(true)
const errorMessage = ref('')
const formOpen = ref(false)
const saving = ref(false)
const editing = ref<Staff | null>(null)
const busyId = ref<string | null>(null)
const deletingStaff = ref<Staff | null>(null)
const deleting = ref(false)
const form = reactive({ name: '', email: '', password: '', role: 'admin' as Staff['role'] })

const editingSelf = computed(() => Boolean(editing.value) && editing.value?.id === user.value?.id)

function failure(error: unknown, fallback: string): string {
  return errorFields(error)[0]?.message ?? getErrorMessage(error, fallback)
}

async function load(): Promise<void> {
  errorMessage.value = ''

  try {
    const response = await adminFetch<{ ok: true, data: { items: Staff[] } }>('/api/v1/admin/staff')
    items.value = response.data.items
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat daftar admin.')
  }
  finally {
    loading.value = false
  }
}

function openCreate(): void {
  editing.value = null
  Object.assign(form, { name: '', email: '', password: '', role: 'admin' })
  formOpen.value = true
}

function openEdit(staff: Staff): void {
  editing.value = staff
  Object.assign(form, { name: staff.name, email: staff.email, password: '', role: staff.role })
  formOpen.value = true
}

async function submit(): Promise<void> {
  saving.value = true

  try {
    if (editing.value) {
      await adminFetch(`/api/v1/admin/staff/${editing.value.id}`, {
        method: 'PATCH',
        body: {
          name: form.name,
          ...(editingSelf.value ? {} : { role: form.role }),
          ...(form.password ? { password: form.password } : {}),
        },
      })
      toast.success('Akun diperbarui.')
    }
    else {
      await adminFetch('/api/v1/admin/staff', { method: 'POST', body: { ...form } })
      toast.success('Akun admin berhasil dibuat.')
    }

    formOpen.value = false
    await load()
  }
  catch (error) {
    toast.error(failure(error, 'Gagal menyimpan akun.'))
  }
  finally {
    saving.value = false
  }
}

async function toggleActive(staff: Staff): Promise<void> {
  busyId.value = staff.id

  try {
    await adminFetch(`/api/v1/admin/staff/${staff.id}`, { method: 'PATCH', body: { isActive: !staff.isActive } })
    toast.success(staff.isActive ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.')
    await load()
  }
  catch (error) {
    toast.error(failure(error, 'Gagal mengubah status akun.'))
  }
  finally {
    busyId.value = null
  }
}

async function confirmDelete(): Promise<void> {
  if (!deletingStaff.value) return
  deleting.value = true

  try {
    await adminFetch(`/api/v1/admin/staff/${deletingStaff.value.id}`, { method: 'DELETE' })
    toast.success('Akun dihapus.')
    deletingStaff.value = null
    await load()
  }
  catch (error) {
    toast.error(failure(error, 'Gagal menghapus akun.'))
  }
  finally {
    deleting.value = false
  }
}

onMounted(load)

useHead({ title: 'Kelola Admin' })
</script>
