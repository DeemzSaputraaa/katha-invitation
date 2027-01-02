<template>
  <div v-if="loading" class="space-y-4">
    <div class="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200" />
    <div class="h-[520px] animate-pulse rounded-2xl bg-white ring-1 ring-stone-200" />
  </div>

  <div v-else-if="loadError" class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
    <h2 class="font-serif text-xl font-semibold text-rose-700">Undangan tidak dapat dimuat</h2>
    <p class="mt-2 text-sm text-rose-600">{{ loadError }}</p>
    <NuxtLink to="/admin/invitations" class="mt-4 inline-flex rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white">Kembali ke daftar</NuxtLink>
  </div>

  <div v-else-if="invitation">
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div class="min-w-0">
        <p class="truncate font-serif text-lg font-semibold text-ink">{{ meta.title || 'Undangan' }}</p>
        <p class="mt-0.5 text-sm text-stone-500">/{{ meta.slug }} · {{ selectedTemplate?.name ?? invitation.template.name }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset" :class="invitationStatusClass(status)">
          {{ invitationStatusLabel(status) }}
        </span>
        <button type="button" class="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 shadow-sm transition hover:bg-stone-50" @click="openPreview">
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /></svg>
          Preview
        </button>
        <button type="button" class="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 shadow-sm transition hover:bg-stone-50 disabled:opacity-60" :disabled="saving" @click="saveDraft()">
          {{ saving ? 'Menyimpan…' : 'Simpan Draft' }}
        </button>
        <button v-if="status === 'published'" type="button" class="rounded-full border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50" :disabled="publishing" @click="unpublishDialog = true">
          Batalkan Publikasi
        </button>
        <button v-else type="button" class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep disabled:opacity-60" :disabled="publishing" @click="publishDialog = true">
          {{ publishing ? 'Mempublikasikan…' : 'Publikasikan' }}
        </button>
      </div>
    </div>

    <div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-white px-4 py-2.5 text-xs shadow-sm">
      <p v-if="dirty" class="flex items-center gap-1.5 font-semibold text-amber-600">
        <span class="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Ada perubahan belum disimpan. Undangan publik tidak berubah sampai dipublikasikan ulang.
      </p>
      <p v-else class="flex items-center gap-1.5 font-medium text-stone-400">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Semua perubahan tersimpan di draft.
      </p>
      <span class="text-[11px] text-stone-400">Terakhir diperbarui {{ formatAdminDate(invitation.updatedAt, true) }}</span>
    </div>

    <div class="grid gap-5 xl:grid-cols-[220px_1fr]">
      <nav class="h-fit overflow-x-auto rounded-2xl border border-stone-200/80 bg-white p-2 shadow-sm xl:sticky xl:top-[92px]" aria-label="Bagian editor">
        <div class="flex gap-1 xl:flex-col">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition xl:w-full"
            :class="activeTab === tab.id ? 'bg-brand text-white shadow-md shadow-brand/20' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'"
            @click="goToTab(tab.id)"
          >
            <span class="font-serif text-sm font-bold opacity-60">{{ tab.number }}</span>
            {{ tab.label }}
          </button>
        </div>
      </nav>

      <form class="min-w-0 space-y-5" @submit.prevent="saveDraft()">
        <!-- A. DATA MEMPELAI -->
        <section v-show="activeTab === 'couple'" class="space-y-5">
          <div class="admin-card p-5 sm:p-6">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="font-serif text-xl font-semibold text-ink">Identitas Undangan</h3>
                <p class="mt-1 text-xs text-stone-500">Label dan sapaan yang tampil pada cover undangan.</p>
              </div>
              <span class="text-[11px] font-medium text-stone-400"><span class="text-rose-500">*</span> Wajib diisi</span>
            </div>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label class="admin-label">Label undangan <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input v-model="form.invitationLabel" data-field="invitationLabel" maxlength="120" class="admin-input" :class="fieldError('couple', 'invitationLabel') ? '!border-rose-400' : ''" placeholder="The Wedding Of">
                <p v-if="fieldError('couple', 'invitationLabel')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'invitationLabel') }}</p>
              </div>
              <div>
                <label class="admin-label">Sapaan pembuka <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input v-model="form.greeting" data-field="greeting" maxlength="500" class="admin-input" :class="fieldError('couple', 'greeting') ? '!border-rose-400' : ''" placeholder="Assalamu’alaikum warahmatullahi wabarakatuh">
                <p v-if="fieldError('couple', 'greeting')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'greeting') }}</p>
              </div>
            </div>
          </div>

          <div class="grid gap-5 lg:grid-cols-2">
            <div class="admin-card p-5 sm:p-6">
              <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Mempelai pria</p>
              <div class="mt-4 space-y-4">
                <div>
                  <label class="admin-label">Nama lengkap <span class="text-rose-500" aria-hidden="true">*</span></label>
                  <input v-model="form.couple.person1.name" data-field="person1.name" maxlength="160" class="admin-input" :class="fieldError('couple', 'person1.name') ? '!border-rose-400' : ''" placeholder="Nama lengkap mempelai pria">
                  <p v-if="fieldError('couple', 'person1.name')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'person1.name') }}</p>
                </div>
                <div>
                  <label class="admin-label">Nama panggilan <span class="text-rose-500" aria-hidden="true">*</span></label>
                  <input v-model="form.couple.person1.shortName" data-field="person1.shortName" maxlength="80" class="admin-input" :class="fieldError('couple', 'person1.shortName') ? '!border-rose-400' : ''" placeholder="Nama panggilan">
                  <p v-if="fieldError('couple', 'person1.shortName')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'person1.shortName') }}</p>
                </div>
                <div>
                  <label class="admin-label">Jenis kelamin</label>
                  <select v-model="form.couple.person1.gender" class="admin-input">
                    <option value="">Ikuti urutan (default)</option>
                    <option value="pria">Pria</option>
                    <option value="wanita">Wanita</option>
                  </select>
                </div>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label class="admin-label">Nama ayah <span class="text-rose-500" aria-hidden="true">*</span></label>
                    <input v-model="form.couple.person1.fatherName" data-field="person1.fatherName" maxlength="160" class="admin-input" :class="fieldError('couple', 'person1.fatherName') ? '!border-rose-400' : ''" placeholder="Bpk. …">
                    <p v-if="fieldError('couple', 'person1.fatherName')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'person1.fatherName') }}</p>
                  </div>
                  <div>
                    <label class="admin-label">Nama ibu <span class="text-rose-500" aria-hidden="true">*</span></label>
                    <input v-model="form.couple.person1.motherName" data-field="person1.motherName" maxlength="160" class="admin-input" :class="fieldError('couple', 'person1.motherName') ? '!border-rose-400' : ''" placeholder="Ibu …">
                    <p v-if="fieldError('couple', 'person1.motherName')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'person1.motherName') }}</p>
                  </div>
                </div>
                <div>
                  <label class="admin-label">Instagram (opsional)</label>
                  <input v-model="form.couple.person1.instagram" maxlength="120" class="admin-input" placeholder="@namainstagram">
                </div>
                <AdminMediaField v-model="form.couple.person1.photo" label="Foto mempelai pria" kind="image" :invitation-id="id" />
              </div>
            </div>

            <div class="admin-card p-5 sm:p-6">
              <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Mempelai wanita</p>
              <div class="mt-4 space-y-4">
                <div>
                  <label class="admin-label">Nama lengkap <span class="text-rose-500" aria-hidden="true">*</span></label>
                  <input v-model="form.couple.person2.name" data-field="person2.name" maxlength="160" class="admin-input" :class="fieldError('couple', 'person2.name') ? '!border-rose-400' : ''" placeholder="Nama lengkap mempelai wanita">
                  <p v-if="fieldError('couple', 'person2.name')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'person2.name') }}</p>
                </div>
                <div>
                  <label class="admin-label">Nama panggilan <span class="text-rose-500" aria-hidden="true">*</span></label>
                  <input v-model="form.couple.person2.shortName" data-field="person2.shortName" maxlength="80" class="admin-input" :class="fieldError('couple', 'person2.shortName') ? '!border-rose-400' : ''" placeholder="Nama panggilan">
                  <p v-if="fieldError('couple', 'person2.shortName')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'person2.shortName') }}</p>
                </div>
                <div>
                  <label class="admin-label">Jenis kelamin</label>
                  <select v-model="form.couple.person2.gender" class="admin-input">
                    <option value="">Ikuti urutan (default)</option>
                    <option value="pria">Pria</option>
                    <option value="wanita">Wanita</option>
                  </select>
                </div>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label class="admin-label">Nama ayah <span class="text-rose-500" aria-hidden="true">*</span></label>
                    <input v-model="form.couple.person2.fatherName" data-field="person2.fatherName" maxlength="160" class="admin-input" :class="fieldError('couple', 'person2.fatherName') ? '!border-rose-400' : ''" placeholder="Bpk. …">
                    <p v-if="fieldError('couple', 'person2.fatherName')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'person2.fatherName') }}</p>
                  </div>
                  <div>
                    <label class="admin-label">Nama ibu <span class="text-rose-500" aria-hidden="true">*</span></label>
                    <input v-model="form.couple.person2.motherName" data-field="person2.motherName" maxlength="160" class="admin-input" :class="fieldError('couple', 'person2.motherName') ? '!border-rose-400' : ''" placeholder="Ibu …">
                    <p v-if="fieldError('couple', 'person2.motherName')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('couple', 'person2.motherName') }}</p>
                  </div>
                </div>
                <div>
                  <label class="admin-label">Instagram (opsional)</label>
                  <input v-model="form.couple.person2.instagram" maxlength="120" class="admin-input" placeholder="@namainstagram">
                </div>
                <AdminMediaField v-model="form.couple.person2.photo" label="Foto mempelai wanita" kind="image" :invitation-id="id" />
              </div>
            </div>
          </div>
        </section>

        <!-- B. AKAD NIKAH -->
        <section v-show="activeTab === 'akad'" class="admin-card p-5 sm:p-6">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="font-serif text-xl font-semibold text-ink">Informasi Akad Nikah</h3>
              <p class="mt-1 text-xs text-stone-500">Tanggal akad juga dipakai sebagai tanggal utama undangan bila Anda menekan tombol sinkron.</p>
            </div>
            <span class="text-[11px] font-medium text-stone-400"><span class="text-rose-500">*</span> Wajib diisi</span>
          </div>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label class="admin-label">Tanggal akad <span class="text-rose-500" aria-hidden="true">*</span></label>
              <input v-model="akad.date" data-field="akad.date" type="date" class="admin-input" :class="fieldError('akad', 'akad.date') ? '!border-rose-400' : ''" @change="syncMainDate">
              <p v-if="fieldError('akad', 'akad.date')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('akad', 'akad.date') }}</p>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="admin-label">Jam mulai <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input v-model="akad.startTime" data-field="akad.startTime" type="time" class="admin-input" :class="fieldError('akad', 'akad.startTime') ? '!border-rose-400' : ''">
                <p v-if="fieldError('akad', 'akad.startTime')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('akad', 'akad.startTime') }}</p>
              </div>
              <div>
                <label class="admin-label">Jam selesai</label>
                <input v-model="akad.endTime" type="time" class="admin-input">
              </div>
            </div>
            <div class="sm:col-span-2">
              <label class="admin-label">Nama lokasi <span class="text-rose-500" aria-hidden="true">*</span></label>
              <input v-model="akad.venue" data-field="akad.venue" maxlength="180" class="admin-input" :class="fieldError('akad', 'akad.venue') ? '!border-rose-400' : ''" placeholder="Masjid / gedung akad">
              <p v-if="fieldError('akad', 'akad.venue')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('akad', 'akad.venue') }}</p>
            </div>
            <div class="sm:col-span-2">
              <label class="admin-label">Alamat lokasi akad <span class="text-rose-500" aria-hidden="true">*</span></label>
              <textarea v-model="akad.address" data-field="akad.address" rows="3" maxlength="1000" class="admin-input resize-y" :class="fieldError('akad', 'akad.address') ? '!border-rose-400' : ''" placeholder="Alamat lengkap lokasi akad" />
              <p v-if="fieldError('akad', 'akad.address')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('akad', 'akad.address') }}</p>
            </div>
            <div class="sm:col-span-2">
              <label class="admin-label">Link Google Maps</label>
              <input v-model="akad.mapsUrl" type="url" maxlength="2000" class="admin-input" placeholder="https://maps.google.com/…">
            </div>
          </div>
          <button type="button" class="mt-4 inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-xs font-bold text-brand transition hover:bg-brand-soft" @click="syncMainDate">
            <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v6h6M20 20v-6h-6M5 10a7 7 0 0 1 12-3l3 3M19 14a7 7 0 0 1-12 3l-3-3" /></svg>
            Gunakan tanggal & jam akad untuk teks utama
          </button>
        </section>

        <!-- C. RESEPSI -->
        <section v-show="activeTab === 'resepsi'" class="admin-card p-5 sm:p-6">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="font-serif text-xl font-semibold text-ink">Informasi Resepsi</h3>
              <p class="mt-1 text-xs text-stone-500">Tampil sebagai kartu acara terpisah dari akad.</p>
            </div>
            <span class="text-[11px] font-medium text-stone-400"><span class="text-rose-500">*</span> Wajib diisi</span>
          </div>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label class="admin-label">Tanggal resepsi <span class="text-rose-500" aria-hidden="true">*</span></label>
              <input v-model="resepsi.date" data-field="resepsi.date" type="date" class="admin-input" :class="fieldError('resepsi', 'resepsi.date') ? '!border-rose-400' : ''">
              <p v-if="fieldError('resepsi', 'resepsi.date')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('resepsi', 'resepsi.date') }}</p>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="admin-label">Jam mulai <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input v-model="resepsi.startTime" data-field="resepsi.startTime" type="time" class="admin-input" :class="fieldError('resepsi', 'resepsi.startTime') ? '!border-rose-400' : ''">
                <p v-if="fieldError('resepsi', 'resepsi.startTime')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('resepsi', 'resepsi.startTime') }}</p>
              </div>
              <div>
                <label class="admin-label">Jam selesai</label>
                <input v-model="resepsi.endTime" type="time" class="admin-input">
              </div>
            </div>
            <div class="sm:col-span-2">
              <label class="admin-label">Nama lokasi <span class="text-rose-500" aria-hidden="true">*</span></label>
              <input v-model="resepsi.venue" data-field="resepsi.venue" maxlength="180" class="admin-input" :class="fieldError('resepsi', 'resepsi.venue') ? '!border-rose-400' : ''" placeholder="Gedung / taman resepsi">
              <p v-if="fieldError('resepsi', 'resepsi.venue')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('resepsi', 'resepsi.venue') }}</p>
            </div>
            <div class="sm:col-span-2">
              <label class="admin-label">Alamat lokasi resepsi <span class="text-rose-500" aria-hidden="true">*</span></label>
              <textarea v-model="resepsi.address" data-field="resepsi.address" rows="3" maxlength="1000" class="admin-input resize-y" :class="fieldError('resepsi', 'resepsi.address') ? '!border-rose-400' : ''" placeholder="Alamat lengkap lokasi resepsi" />
              <p v-if="fieldError('resepsi', 'resepsi.address')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('resepsi', 'resepsi.address') }}</p>
            </div>
            <div class="sm:col-span-2">
              <label class="admin-label">Link Google Maps</label>
              <input v-model="resepsi.mapsUrl" type="url" maxlength="2000" class="admin-input" placeholder="https://maps.google.com/…">
            </div>
          </div>
        </section>

        <!-- D. LOVE STORY -->
        <section v-show="activeTab === 'story'" class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="font-serif text-xl font-semibold text-ink">Love Story</h3>
              <p class="mt-1 text-xs text-stone-500">Susun perjalanan pasangan secara kronologis. Gunakan tombol panah untuk mengurutkan.</p>
            </div>
            <button type="button" class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white" @click="addStory">
              <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
              Tambah Cerita
            </button>
          </div>

          <div v-if="form.story.length === 0" class="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-10 text-center">
            <p class="text-sm font-medium text-stone-500">Belum ada cerita. Tambahkan momen pertama perjalanan pasangan.</p>
          </div>

          <article v-for="(story, index) in form.story" :key="index" class="admin-card p-5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">Cerita {{ index + 1 }}</span>
              <div class="flex items-center gap-1">
                <button type="button" class="rounded-full p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === 0" aria-label="Naikkan cerita" @click="moveItem(form.story, index, -1)">
                  <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6" /></svg>
                </button>
                <button type="button" class="rounded-full p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === form.story.length - 1" aria-label="Turunkan cerita" @click="moveItem(form.story, index, 1)">
                  <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                </button>
                <button type="button" class="rounded-full p-1.5 text-rose-400 hover:bg-rose-50" aria-label="Hapus cerita" @click="form.story.splice(index, 1)">
                  <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13" /></svg>
                </button>
              </div>
            </div>
            <div class="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label class="admin-label">Judul</label>
                <input v-model="story.title" maxlength="160" class="admin-input" placeholder="Pertama Bertemu">
              </div>
              <div>
                <label class="admin-label">Tanggal / tahun</label>
                <input v-model="story.year" maxlength="40" class="admin-input" placeholder="2019">
              </div>
              <div class="sm:col-span-2">
                <label class="admin-label">Deskripsi</label>
                <textarea v-model="story.text" rows="3" maxlength="4000" class="admin-input resize-y" placeholder="Ceritakan momen ini…" />
              </div>
              <div v-if="mediaCapabilities.storyPhotos" class="sm:col-span-2">
                <AdminMediaField v-model="story.photo" label="Foto cerita (opsional)" kind="image" :invitation-id="id" />
              </div>
            </div>
          </article>
        </section>

        <!-- E. REKENING & HADIAH -->
        <section v-show="activeTab === 'gift'" class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="font-serif text-xl font-semibold text-ink">Rekening & Hadiah</h3>
              <p class="mt-1 text-xs text-stone-500">Rekening tampil dengan tombol salin pada undangan.</p>
            </div>
            <button type="button" class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white" @click="form.gifts.push({ bank: '', number: '', name: '' })">
              <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
              Tambah Rekening
            </button>
          </div>

          <div v-if="form.gifts.length === 0" class="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-8 text-center text-sm text-stone-500">
            Belum ada rekening. Undangan tetap dapat dipublikasikan tanpa amplop digital.
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div v-for="(gift, index) in form.gifts" :key="index" class="admin-card p-5">
              <div class="mb-3 flex items-center justify-between">
                <span class="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">Rekening {{ index + 1 }}</span>
                <button type="button" class="rounded-full p-1.5 text-rose-400 hover:bg-rose-50" aria-label="Hapus rekening" @click="form.gifts.splice(index, 1)">
                  <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13" /></svg>
                </button>
              </div>
              <div class="space-y-3">
                <div>
                  <label class="admin-label">Nama bank</label>
                  <input v-model="gift.bank" maxlength="120" class="admin-input" placeholder="Bank BCA">
                </div>
                <div>
                  <label class="admin-label">Nomor rekening</label>
                  <input v-model="gift.number" maxlength="60" class="admin-input" placeholder="123 456 7890">
                </div>
                <div>
                  <label class="admin-label">Nama pemilik</label>
                  <input v-model="gift.name" maxlength="160" class="admin-input" placeholder="Nama sesuai rekening">
                </div>
              </div>
            </div>
          </div>

          <div class="admin-card p-5 sm:p-6">
            <h4 class="font-serif text-lg font-semibold text-ink">Alamat Pengiriman Hadiah</h4>
            <p class="mt-1 text-xs text-stone-500">Opsional; tampil untuk tamu yang ingin mengirim hadiah fisik.</p>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label class="admin-label">Nama penerima</label>
                <input v-model="form.giftAddress.name" maxlength="160" class="admin-input" placeholder="Nama penerima">
              </div>
              <div>
                <label class="admin-label">Nomor telepon</label>
                <input v-model="form.giftAddress.phone" maxlength="40" class="admin-input" placeholder="0812…">
              </div>
              <div class="sm:col-span-2">
                <label class="admin-label">Alamat lengkap</label>
                <textarea v-model="form.giftAddress.address" rows="3" maxlength="1000" class="admin-input resize-y" placeholder="Alamat pengiriman hadiah" />
              </div>
            </div>
          </div>
        </section>

        <!-- F. GALERI -->
        <section v-show="activeTab === 'gallery'" class="space-y-5">
          <div class="admin-card p-5 sm:p-6">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="font-serif text-xl font-semibold text-ink">Foto Utama &amp; Background</h3>
                <p class="mt-1 text-xs text-stone-500">
                  Foto yang tampil di cover, hero, dan penutup undangan. Hanya field yang didukung template
                  <strong>{{ selectedTemplate?.name ?? invitation.template.name }}</strong> yang ditampilkan.
                </p>
              </div>
            </div>

            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <AdminMediaField
                v-model="form.coverImage"
                label="Foto cover utama"
                kind="image"
                hint="Dipakai sebagai cover undangan dan fallback foto lain."
                :invitation-id="id"
              />
              <AdminMediaField
                v-if="mediaCapabilities.heroBackground"
                v-model="form.heroImage"
                label="Foto background hero"
                kind="image"
                hint="Kosongkan untuk memakai latar bawaan template."
                :invitation-id="id"
              />
              <AdminMediaField
                v-if="mediaCapabilities.leftCoverImage"
                v-model="form.leftCoverImage"
                label="Foto cover kiri (panel opening)"
                kind="image"
                hint="Kosongkan untuk memakai foto cover utama."
                :invitation-id="id"
              />
              <AdminMediaField
                v-if="mediaCapabilities.backgroundVideo"
                :model-value="form.backgroundVideo ?? ''"
                label="Video latar"
                kind="video"
                hint="Diputar berulang tanpa suara. Ideal: mp4 tegak, di bawah 10 MB. Kosongkan untuk memakai foto cover."
                :invitation-id="id"
                @update:model-value="form.backgroundVideo = $event"
              />
              <AdminMediaField
                v-if="mediaCapabilities.closingImage"
                v-model="form.closingImage"
                label="Foto penutup (closing)"
                kind="image"
                hint="Kosongkan untuk memakai foto cover utama."
                :invitation-id="id"
              />
            </div>
          </div>

          <div class="admin-card p-5 sm:p-6">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 class="font-serif text-xl font-semibold text-ink">Galeri Foto <span class="text-rose-500" aria-hidden="true">*</span></h3>
                <p class="mt-1 text-xs text-stone-500">Minimal 1 foto wajib diunggah. Foto pertama / bertanda bintang menjadi foto utama undangan.</p>
              </div>
              <div class="flex items-center gap-2">
                <input ref="galleryInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple class="hidden" @change="handleGalleryUpload">
                <button type="button" class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-60" :disabled="galleryUploading > 0" @click="galleryInput?.click()">
                  {{ galleryUploading ? `Mengunggah ${galleryUploading}…` : 'Unggah Foto' }}
                </button>
              </div>
            </div>

            <div
              v-if="form.gallery.length === 0"
              data-field="gallery"
              class="mt-5 rounded-xl border border-dashed px-5 py-12 text-center"
              :class="fieldError('gallery', 'gallery') ? 'border-rose-400 bg-rose-50/40' : 'border-stone-300 bg-stone-50/50'"
            >
              <p class="text-sm font-medium" :class="fieldError('gallery', 'gallery') ? 'text-rose-600' : 'text-stone-500'">
                {{ fieldError('gallery', 'gallery') || 'Belum ada foto galeri.' }}
              </p>
              <p class="mt-1 text-xs text-stone-400">Gunakan foto beresolusi baik, maksimal 8 MB per foto.</p>
            </div>

            <div v-else class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <figure v-for="(photo, index) in form.gallery" :key="photo.src + index" class="group relative overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                <img :src="photo.src" :alt="photo.alt" class="aspect-[4/3] w-full object-cover">
                <span v-if="form.coverImage === photo.src" class="absolute left-2 top-2 rounded-full bg-brand px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-white">Foto utama</span>
                <figcaption class="space-y-2 bg-white p-2">
                  <input v-model="photo.alt" maxlength="255" class="w-full rounded-lg border border-stone-200 px-2 py-1.5 text-[11px] outline-none focus:border-brand" placeholder="Deskripsi foto">
                  <div class="flex items-center justify-between gap-1">
                    <div class="flex items-center gap-0.5">
                      <button type="button" class="rounded p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === 0" aria-label="Geser ke kiri" @click="moveItem(form.gallery, index, -1)">
                        <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                      </button>
                      <button type="button" class="rounded p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === form.gallery.length - 1" aria-label="Geser ke kanan" @click="moveItem(form.gallery, index, 1)">
                        <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                      </button>
                    </div>
                    <div class="flex items-center gap-0.5">
                      <button type="button" class="rounded p-1.5 text-amber-500 hover:bg-amber-50" aria-label="Jadikan foto utama" @click="setPrimaryPhoto(index)">
                        <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" :fill="form.coverImage === photo.src ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" /></svg>
                      </button>
                      <button type="button" class="rounded p-1.5 text-stone-400 hover:bg-stone-100" aria-label="Ganti foto" @click="triggerReplace(index)">
                        <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v6h6M20 20v-6h-6M5 10a7 7 0 0 1 12-3l3 3M19 14a7 7 0 0 1-12 3l-3-3" /></svg>
                      </button>
                      <button type="button" class="rounded p-1.5 text-rose-400 hover:bg-rose-50" aria-label="Hapus foto" @click="removePhoto(index)">
                        <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13" /></svg>
                      </button>
                    </div>
                  </div>
                </figcaption>
              </figure>
            </div>

            <input ref="replaceInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" class="hidden" @change="handleReplacePhoto">
          </div>
        </section>

        <!-- G. VIDEO -->
        <section v-show="activeTab === 'video'" class="space-y-5">
          <div class="admin-card p-5 sm:p-6">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 class="font-serif text-xl font-semibold text-ink">Video</h3>
                <p class="mt-1 text-xs text-stone-500">Unggah file video atau tempel link. Pilih satu video yang ditampilkan pada undangan.</p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <input ref="videoInput" type="file" accept="video/mp4,video/webm,video/quicktime,video/ogg" class="hidden" @change="handleVideoUpload">
                <button type="button" class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-60" :disabled="videoUploading" @click="videoInput?.click()">
                  {{ videoUploading ? 'Mengunggah…' : 'Unggah Video' }}
                </button>
                <button type="button" class="rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-600" @click="addVideoLink">
                  Tambah Link
                </button>
              </div>
            </div>

            <div v-if="!form.videos?.length" class="mt-5 rounded-xl border border-dashed border-stone-300 bg-stone-50/50 px-5 py-10 text-center text-sm text-stone-500">
              Belum ada video. Template tetap tampil normal tanpa section video.
            </div>

            <div v-else class="mt-5 space-y-4">
              <article v-for="(video, index) in form.videos" :key="index" class="rounded-xl border border-stone-200 p-4">
                <div class="flex items-center justify-between gap-2">
                  <label class="flex items-center gap-2 text-xs font-bold text-stone-600">
                    <input v-model.number="form.activeVideoIndex" type="radio" :value="index" class="h-4 w-4 accent-[#c9480f]">
                    Tampilkan video ini
                  </label>
                  <div class="flex items-center gap-1">
                    <button type="button" class="rounded p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === 0" aria-label="Naikkan video" @click="moveItem(form.videos, index, -1)">
                      <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6" /></svg>
                    </button>
                    <button type="button" class="rounded p-1.5 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === form.videos.length - 1" aria-label="Turunkan video" @click="moveItem(form.videos, index, 1)">
                      <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                    <button type="button" class="rounded p-1.5 text-rose-400 hover:bg-rose-50" aria-label="Hapus video" @click="removeVideo(index)">
                      <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13" /></svg>
                    </button>
                  </div>
                </div>
                <div class="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label class="admin-label">Judul video</label>
                    <input v-model="video.title" maxlength="180" class="admin-input" placeholder="Prewedding film">
                  </div>
                  <div>
                    <label class="admin-label">Jenis</label>
                    <select v-model="video.type" class="admin-input">
                      <option value="upload">Upload</option>
                      <option value="link">Link</option>
                    </select>
                  </div>
                  <div class="sm:col-span-2">
                    <AdminMediaField v-model="video.src" label="Sumber video" kind="video" hint="File video maks 64 MB atau URL video http(s)." :invitation-id="id" />
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- H. UCAPAN TAMU (RSVP) -->
        <section v-show="activeTab === 'rsvp'">
          <AdminRsvpPanel :invitation-id="id" :active="activeTab === 'rsvp'" />
        </section>

        <!-- I. BAGIKAN -->
        <section v-if="activeTab === 'share'">
          <AdminGuestLinksPanel
            :invitation-id="id"
            :slug="invitation.slug"
            :couple="coupleLabel"
            :published="status === 'published'"
          />
        </section>

        <!-- J. PENGATURAN -->
        <section v-show="activeTab === 'settings'" class="space-y-5">
          <div class="admin-card p-5 sm:p-6">
            <h3 class="font-serif text-xl font-semibold text-ink">Pengaturan Undangan</h3>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label class="admin-label">Judul internal <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input v-model="meta.title" data-field="meta.title" maxlength="180" class="admin-input" :class="fieldError('settings', 'meta.title') ? '!border-rose-400' : ''" placeholder="Budi & Sinta">
                <p v-if="fieldError('settings', 'meta.title')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('settings', 'meta.title') }}</p>
              </div>
              <div>
                <label class="admin-label">Slug / URL <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input v-model="meta.slug" data-field="meta.slug" maxlength="120" pattern="[a-z0-9]+(-[a-z0-9]+)*" class="admin-input" :class="fieldError('settings', 'meta.slug') ? '!border-rose-400' : ''" placeholder="budi-sinta">
                <p v-if="fieldError('settings', 'meta.slug')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('settings', 'meta.slug') }}</p>
              </div>
              <div>
                <label class="admin-label">Template <span class="text-rose-500" aria-hidden="true">*</span></label>
                <select v-model="meta.templateId" data-field="meta.templateId" class="admin-input" :class="fieldError('settings', 'meta.templateId') ? '!border-rose-400' : ''">
                  <option v-for="template in templates" :key="template.id" :value="template.id">{{ template.name }} — {{ template.component }}</option>
                </select>
                <p v-if="fieldError('settings', 'meta.templateId')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('settings', 'meta.templateId') }}</p>
              </div>
              <div>
                <label class="admin-label">Tanggal kedaluwarsa</label>
                <input v-model="meta.expiresAt" type="date" class="admin-input">
              </div>
              <div>
                <label class="admin-label">Status</label>
                <div class="flex h-[42px] items-center rounded-xl border border-stone-200 bg-stone-50 px-3.5">
                  <span class="inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset" :class="invitationStatusClass(status)">{{ invitationStatusLabel(status) }}</span>
                  <span class="ml-2 text-[11px] text-stone-400">diatur lewat tombol publikasi</span>
                </div>
              </div>
              <div>
                <label class="admin-label">Musik latar</label>
                <select :value="form.musicUrl" class="admin-input" @change="form.musicUrl = ($event.target as HTMLSelectElement).value">
                  <option value="">Tanpa musik</option>
                  <option v-for="preset in ADMIN_MUSIC_PRESETS" :key="preset.value" :value="preset.value">{{ preset.label }}</option>
                </select>
              </div>
              <div class="sm:col-span-2">
                <AdminMediaField v-model="form.musicUrl" label="Atau unggah musik sendiri" kind="audio" :invitation-id="id" />
              </div>
            </div>
          </div>

          <div class="admin-card p-5 sm:p-6">
            <h3 class="font-serif text-lg font-semibold text-ink">Teks Undangan</h3>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label class="admin-label">Label tanggal (tampil) <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input v-model="form.dateLabel" data-field="dateLabel" maxlength="160" class="admin-input" :class="fieldError('settings', 'dateLabel') ? '!border-rose-400' : ''" placeholder="Sabtu, 24 Oktober 2026">
                <p v-if="fieldError('settings', 'dateLabel')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('settings', 'dateLabel') }}</p>
              </div>
              <div>
                <label class="admin-label">Tanggal singkat <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input v-model="form.shortDateLabel" data-field="shortDateLabel" maxlength="80" class="admin-input" :class="fieldError('settings', 'shortDateLabel') ? '!border-rose-400' : ''" placeholder="24 . 10 . 2026">
                <p v-if="fieldError('settings', 'shortDateLabel')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('settings', 'shortDateLabel') }}</p>
              </div>
              <div class="sm:col-span-2">
                <label class="admin-label">Countdown (tanggal & jam) <span class="text-rose-500" aria-hidden="true">*</span></label>
                <input :value="toDateTimeInput(form.countdownTo)" data-field="countdownTo" type="datetime-local" class="admin-input" :class="fieldError('settings', 'countdownTo') ? '!border-rose-400' : ''" @input="form.countdownTo = localInputToIso(($event.target as HTMLInputElement).value)">
                <p v-if="fieldError('settings', 'countdownTo')" class="mt-1 text-[11px] font-medium text-rose-600">{{ fieldError('settings', 'countdownTo') }}</p>
              </div>
              <div class="sm:col-span-2">
                <label class="admin-label">Paragraf pembuka</label>
                <textarea :value="form.opening.join('\n\n')" rows="3" maxlength="4000" class="admin-input resize-y" placeholder="Paragraf pembuka undangan…" @input="form.opening = splitParagraphs(($event.target as HTMLTextAreaElement).value)" />
              </div>
              <div class="sm:col-span-2">
                <label class="admin-label">Paragraf penutup</label>
                <textarea :value="form.closing.join('\n\n')" rows="3" maxlength="4000" class="admin-input resize-y" placeholder="Paragraf penutup undangan…" @input="form.closing = splitParagraphs(($event.target as HTMLTextAreaElement).value)" />
              </div>
              <div>
                <label class="admin-label">Sumber ayat / kutipan</label>
                <input v-model="form.verse.source" maxlength="160" class="admin-input" placeholder="Q.S. Ar-Rum : 21">
              </div>
              <div>
                <label class="admin-label">Teks ayat / kutipan</label>
                <input v-model="form.verse.text" maxlength="2000" class="admin-input" placeholder="Kutipan inspiratif…">
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-800">
            <strong>Perubahan draft tidak langsung tayang.</strong> Tombol <em>Simpan Draft</em> hanya memperbarui versi kerja. Undangan publik baru berubah setelah <em>Publikasikan</em> ditekan.
          </div>
        </section>

        <div class="admin-card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 shadow-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="currentTabIndex === 0"
            @click="goPrevTab"
          >
            <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6" /></svg>
            Sebelumnya
          </button>

          <p class="text-xs font-medium text-stone-500">
            Bagian <span class="font-bold text-ink">{{ currentTab.number }}</span> dari {{ tabs[tabs.length - 1]?.number }} · {{ currentTab.label }}
          </p>

          <button
            v-if="currentTabIndex < tabs.length - 1"
            type="button"
            class="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep"
            @click="goNextTab"
          >
            Selanjutnya
            <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
          </button>
          <button
            v-else
            type="button"
            class="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep disabled:opacity-60"
            :disabled="saving"
            @click="saveSettingsStep"
          >
            {{ saving ? 'Menyimpan…' : 'Simpan Draft' }}
          </button>
        </div>
      </form>
    </div>

    <AdminConfirmDialog
      :open="publishDialog"
      title="Publikasikan undangan?"
      message="Draft terbaru akan disimpan dan disalin menjadi versi publik. Pastikan data mempelai, acara, dan foto utama sudah benar."
      confirm-label="Publikasikan"
      :loading="publishing"
      @close="publishDialog = false"
      @confirm="confirmPublish"
    />

    <AdminConfirmDialog
      :open="unpublishDialog"
      title="Batalkan publikasi?"
      message="Undangan tidak lagi dapat diakses publik. Draft dan snapshot konten tetap tersimpan dan dapat dipublikasikan kembali."
      confirm-label="Batalkan Publikasi"
      danger
      :loading="publishing"
      @close="unpublishDialog = false"
      @confirm="confirmUnpublish"
    />
  </div>
</template>

<script setup lang="ts">
import type {
  AdminInvitationContent,
  AdminInvitationDetail,
  AdminTemplate,
} from '~/types/admin'
import { ADMIN_MUSIC_PRESETS } from '~/data/admin'
import { getTemplateMediaCapabilities } from '~/utils/template-media'
import {
  formatAdminDate,
  invitationStatusClass,
  invitationStatusLabel,
  toDateTimeInput,
} from '~/utils/admin-format'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const route = useRoute()
const id = String(route.params.id ?? '')
const { adminFetch, uploadMedia: uploadMediaRaw, errorMessage: getErrorMessage, errorFields } = useAdminApi()

/**
 * Semua upload dari editor ditautkan ke undangan yang sedang diedit sehingga
 * media terisolasi per undangan (ownership check di server memakai `id` ini).
 */
function uploadMedia(file: File) {
  return uploadMediaRaw(file, { invitationId: id })
}

const toast = useAdminToast()

const tabs = [
  { id: 'couple', number: 'A', label: 'Data Mempelai' },
  { id: 'akad', number: 'B', label: 'Akad Nikah' },
  { id: 'resepsi', number: 'C', label: 'Resepsi' },
  { id: 'story', number: 'D', label: 'Love Story' },
  { id: 'gift', number: 'E', label: 'Rekening & Hadiah' },
  { id: 'gallery', number: 'F', label: 'Galeri Foto' },
  { id: 'video', number: 'G', label: 'Video' },
  { id: 'rsvp', number: 'H', label: 'Ucapan Tamu' },
  { id: 'share', number: 'I', label: 'Bagikan' },
  { id: 'settings', number: 'J', label: 'Pengaturan' },
] as const

type TabId = (typeof tabs)[number]['id']

const loading = ref(true)
const loadError = ref('')
const saving = ref(false)
const publishing = ref(false)
const dirty = ref(false)
const activeTab = ref<TabId>('couple')
const attemptedTabs = reactive<Partial<Record<TabId, boolean>>>({})
const invitation = ref<AdminInvitationDetail | null>(null)
const templates = ref<AdminTemplate[]>([])
const form = ref<AdminInvitationContent>(blankContent())
const status = ref<AdminInvitationDetail['status']>('draft')
const publishDialog = ref(false)
const unpublishDialog = ref(false)
const galleryInput = ref<HTMLInputElement | null>(null)
const replaceInput = ref<HTMLInputElement | null>(null)
const videoInput = ref<HTMLInputElement | null>(null)
const galleryUploading = ref(0)
const videoUploading = ref(false)
const replacingIndex = ref<number | null>(null)
let savedSnapshot = ''

const meta = reactive({
  title: '',
  slug: '',
  templateId: '',
  expiresAt: '',
})

const akad = computed(() => form.value.events[0] as AdminInvitationContent['events'][number])
const resepsi = computed(() => form.value.events[1] as AdminInvitationContent['events'][number])
const coupleLabel = computed(() => [form.value.couple.person1, form.value.couple.person2]
  .map(person => person.shortName || person.name)
  .filter(Boolean)
  .join(' & '))
const selectedTemplate = computed(() => templates.value.find(template => template.id === meta.templateId) ?? null)
const mediaCapabilities = computed(() =>
  getTemplateMediaCapabilities(selectedTemplate.value?.component ?? invitation.value?.template.component),
)
const currentTabIndex = computed(() => Math.max(0, tabs.findIndex(tab => tab.id === activeTab.value)))
const currentTab = computed(() => tabs[currentTabIndex.value] ?? tabs[0])

function getStepValidationErrors(tabId: TabId): Record<string, string> {
  const errors: Record<string, string> = {}

  if (tabId === 'couple') {
    if (!form.value.invitationLabel.trim()) errors.invitationLabel = 'Label undangan wajib diisi.'
    if (!form.value.greeting.trim()) errors.greeting = 'Sapaan pembuka wajib diisi.'
    if (!form.value.couple.person1.name.trim()) errors['person1.name'] = 'Nama lengkap mempelai pria wajib diisi.'
    if (!form.value.couple.person1.shortName.trim()) errors['person1.shortName'] = 'Nama panggilan mempelai pria wajib diisi.'
    if (!form.value.couple.person1.fatherName?.trim()) errors['person1.fatherName'] = 'Nama ayah mempelai pria wajib diisi.'
    if (!form.value.couple.person1.motherName?.trim()) errors['person1.motherName'] = 'Nama ibu mempelai pria wajib diisi.'
    if (!form.value.couple.person2.name.trim()) errors['person2.name'] = 'Nama lengkap mempelai wanita wajib diisi.'
    if (!form.value.couple.person2.shortName.trim()) errors['person2.shortName'] = 'Nama panggilan mempelai wanita wajib diisi.'
    if (!form.value.couple.person2.fatherName?.trim()) errors['person2.fatherName'] = 'Nama ayah mempelai wanita wajib diisi.'
    if (!form.value.couple.person2.motherName?.trim()) errors['person2.motherName'] = 'Nama ibu mempelai wanita wajib diisi.'
  }
  else if (tabId === 'akad') {
    if (!akad.value.date.trim()) errors['akad.date'] = 'Tanggal akad wajib diisi.'
    if (!akad.value.startTime?.trim()) errors['akad.startTime'] = 'Jam mulai akad wajib diisi.'
    if (!akad.value.venue.trim()) errors['akad.venue'] = 'Nama lokasi akad wajib diisi.'
    if (!akad.value.address.trim()) errors['akad.address'] = 'Alamat lokasi akad wajib diisi.'
  }
  else if (tabId === 'resepsi') {
    if (!resepsi.value.date.trim()) errors['resepsi.date'] = 'Tanggal resepsi wajib diisi.'
    if (!resepsi.value.startTime?.trim()) errors['resepsi.startTime'] = 'Jam mulai resepsi wajib diisi.'
    if (!resepsi.value.venue.trim()) errors['resepsi.venue'] = 'Nama lokasi resepsi wajib diisi.'
    if (!resepsi.value.address.trim()) errors['resepsi.address'] = 'Alamat lokasi resepsi wajib diisi.'
  }
  else if (tabId === 'gallery') {
    if (form.value.gallery.length === 0) {
      errors.gallery = 'Minimal 1 foto galeri wajib diunggah sebagai foto utama undangan.'
    }
  }
  else if (tabId === 'settings') {
    if (!meta.title.trim()) errors['meta.title'] = 'Judul internal wajib diisi.'
    const slug = meta.slug.trim().toLowerCase()
    if (!slug) {
      errors['meta.slug'] = 'Slug / URL wajib diisi.'
    }
    else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      errors['meta.slug'] = 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.'
    }
    if (!meta.templateId) errors['meta.templateId'] = 'Template wajib dipilih.'
    if (!form.value.dateLabel.trim()) errors.dateLabel = 'Label tanggal wajib diisi.'
    if (!form.value.shortDateLabel.trim()) errors.shortDateLabel = 'Tanggal singkat wajib diisi.'
    if (!form.value.countdownTo || Number.isNaN(Date.parse(form.value.countdownTo))) {
      errors.countdownTo = 'Countdown wajib diisi dengan tanggal & jam yang valid.'
    }
  }

  return errors
}

const activeStepErrors = computed(() => getStepValidationErrors(activeTab.value))

function fieldError(tabId: TabId, key: string): string {
  if (!attemptedTabs[tabId]) return ''
  return tabId === activeTab.value
    ? (activeStepErrors.value[key] ?? '')
    : (getStepValidationErrors(tabId)[key] ?? '')
}

async function scrollToFirstError(errors: Record<string, string>): Promise<void> {
  await nextTick()
  const firstKey = Object.keys(errors)[0]
  if (!firstKey) return
  const target = document.querySelector<HTMLElement>(`[data-field="${firstKey}"]`)
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    target.focus?.({ preventScroll: true })
  }
}

function validateStep(tabId: TabId): boolean {
  const errors = getStepValidationErrors(tabId)
  if (Object.keys(errors).length === 0) return true

  attemptedTabs[tabId] = true
  const tab = tabs.find(item => item.id === tabId)
  toast.error(
    tab
      ? `Lengkapi semua kolom wajib (*) pada bagian ${tab.number}. ${tab.label} sebelum melanjutkan.`
      : 'Lengkapi semua kolom wajib (*) sebelum melanjutkan.',
  )
  void scrollToFirstError(errors)
  return false
}

function goToTab(targetId: TabId): void {
  const targetIndex = tabs.findIndex(tab => tab.id === targetId)
  if (targetIndex < 0) return

  if (targetIndex <= currentTabIndex.value) {
    activeTab.value = targetId
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }

  for (let i = currentTabIndex.value; i < targetIndex; i += 1) {
    const step = tabs[i]
    if (!step) continue
    const errors = getStepValidationErrors(step.id)
    if (Object.keys(errors).length > 0) {
      activeTab.value = step.id
      validateStep(step.id)
      return
    }
  }

  activeTab.value = targetId
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function goPrevTab(): void {
  const prev = tabs[currentTabIndex.value - 1]
  if (!prev) return
  activeTab.value = prev.id
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function goNextTab(): void {
  const next = tabs[currentTabIndex.value + 1]
  if (!next) return
  if (!validateStep(activeTab.value)) return
  activeTab.value = next.id
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function saveSettingsStep(): Promise<void> {
  if (!validateStep('settings')) return
  await saveDraft()
}

watch(form, () => {
  if (!loading.value) {
    dirty.value = JSON.stringify(form.value) !== savedSnapshot
  }
}, { deep: true })

function blankEvent(title: string): AdminInvitationContent['events'][number] {
  return {
    title,
    date: '',
    time: '',
    startTime: '',
    endTime: '',
    venue: '',
    address: '',
    mapsUrl: '',
  }
}

function blankContent(): AdminInvitationContent {
  return {
    greeting: '',
    invitationLabel: 'The Wedding Of',
    couple: {
      person1: { name: '', shortName: '', gender: '', parents: '', fatherName: '', motherName: '', instagram: '', photo: '' },
      person2: { name: '', shortName: '', gender: '', parents: '', fatherName: '', motherName: '', instagram: '', photo: '' },
    },
    coverImage: '',
    leftCoverImage: '',
    heroImage: '',
    heroSlides: [],
    closingImage: '',
    musicUrl: '',
    musicTracks: [],
    dateLabel: '',
    shortDateLabel: '',
    countdownTo: '',
    venue: { name: '', address: '', mapsUrl: '' },
    events: [blankEvent('Akad Nikah'), blankEvent('Resepsi')],
    story: [],
    gallery: [],
    videos: [],
    activeVideoIndex: 0,
    gifts: [],
    verse: { source: '', text: '' },
    giftAddress: { name: '', phone: '', address: '' },
    opening: [''],
    closing: [''],
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function normalizeLoaded(content: AdminInvitationContent): AdminInvitationContent {
  const base = blankContent()
  const merged: AdminInvitationContent = {
    ...base,
    ...clone(content),
    couple: {
      person1: { ...base.couple.person1, ...content.couple?.person1 },
      person2: { ...base.couple.person2, ...content.couple?.person2 },
    },
    venue: { ...base.venue, ...content.venue },
    events: [
      { ...base.events[0]!, ...(content.events?.[0] ?? {}) },
      { ...base.events[1]!, ...(content.events?.[1] ?? {}) },
    ],
    heroSlides: clone(content.heroSlides ?? []),
    musicTracks: clone(content.musicTracks ?? []),
    story: clone(content.story ?? []).map(story => ({ ...story, photo: story.photo ?? '' })),
    gallery: clone(content.gallery ?? []),
    videos: clone(content.videos ?? []),
    gifts: clone(content.gifts ?? []),
    verse: { ...base.verse!, ...content.verse },
    giftAddress: { ...base.giftAddress!, ...content.giftAddress },
    opening: content.opening?.length ? clone(content.opening) : [''],
    closing: content.closing?.length ? clone(content.closing) : [''],
  }

  return merged
}

function markClean(): void {
  savedSnapshot = JSON.stringify(form.value)
  dirty.value = false
}

async function load(): Promise<void> {
  loading.value = true
  loadError.value = ''

  try {
    const [detailResponse, templateResponse] = await Promise.all([
      adminFetch<{ ok: true, data: AdminInvitationDetail }>(`/api/v1/admin/invitations/${id}`),
      adminFetch<{ ok: true, data: { items: AdminTemplate[] } }>('/api/v1/admin/templates'),
    ])

    templates.value = templateResponse.data.items
    const detail = detailResponse.data
    invitation.value = detail
    status.value = detail.status
    form.value = normalizeLoaded(detail.draftContent)
    Object.assign(meta, {
      title: detail.title,
      slug: detail.slug,
      templateId: detail.template.id,
      expiresAt: detail.expiresAt ? detail.expiresAt.slice(0, 10) : '',
    })
    markClean()
  }
  catch (error) {
    loadError.value = getErrorMessage(error, 'Gagal memuat detail undangan.')
  }
  finally {
    loading.value = false
  }
}

function localInputToIso(value: string): string {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

function splitParagraphs(value: string): string[] {
  return value.split(/\n{2,}/).map(line => line.trim()).filter(Boolean)
}

function composeParents(person: { fatherName?: string, motherName?: string }): string {
  const father = person.fatherName?.trim()
  const mother = person.motherName?.trim()

  if (father && mother) return `Putra/Putri dari Bpk. ${father} & Ibu ${mother}`
  if (father) return `Putra/Putri dari Bpk. ${father}`
  if (mother) return `Putra/Putri dari Ibu ${mother}`
  return ''
}

function formatDateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00+07:00`)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

function formatShortDateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00+07:00`)
  if (Number.isNaN(date.getTime())) return ''
  const parts = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).formatToParts(date)
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? ''
  return `${get('day')} . ${get('month')} . ${get('year')}`
}

function syncMainDate(): void {
  const date = akad.value.date
  if (!date) return

  form.value.dateLabel = formatDateLabel(date)
  form.value.shortDateLabel = formatShortDateLabel(date)
  const startTime = akad.value.startTime || '08:00'

  if (akad.value.startTime && !akad.value.endTime) {
    akad.value.endTime = ''
  }

  const parsed = new Date(`${date}T${startTime}:00+07:00`)
  if (!Number.isNaN(parsed.getTime())) {
    form.value.countdownTo = parsed.toISOString()
  }
}

function composeEventTime(event: { startTime?: string, endTime?: string, time: string }): string {
  const start = event.startTime?.trim()
  const end = event.endTime?.trim()
  if (start && end) return `${start} – ${end}`
  if (start) return start
  return event.time?.trim() ?? ''
}

function buildContent(): AdminInvitationContent {
  const content = clone(form.value)
  content.couple.person1.parents = composeParents(content.couple.person1)
  content.couple.person2.parents = composeParents(content.couple.person2)
  content.events = content.events.map(event => ({ ...event, time: composeEventTime(event) }))
  content.gallery = content.gallery.filter(item => item.src)
  content.story = content.story
    .map(item => ({
      ...item,
      photo: mediaCapabilities.value.storyPhotos ? (item.photo ?? '') : '',
    }))
    .filter(item => item.title || item.text || item.photo)
  content.videos = (content.videos ?? []).filter(item => item.src)
  content.heroSlides = content.gallery.slice(0, 5).map(item => ({ src: item.src, alt: item.alt }))
  // Field yang tidak didukung desain template dikosongkan agar tidak ada
  // pengaturan tersimpan yang tidak pernah dirender.
  content.leftCoverImage = mediaCapabilities.value.leftCoverImage ? (content.leftCoverImage || '') : ''
  content.heroImage = mediaCapabilities.value.heroBackground ? (content.heroImage || '') : ''
  content.backgroundVideo = mediaCapabilities.value.backgroundVideo ? (content.backgroundVideo || '') : ''
  content.closingImage = mediaCapabilities.value.closingImage
    ? (content.closingImage || content.coverImage)
    : ''
  content.activeVideoIndex = Math.min(
    Math.max(0, Number(content.activeVideoIndex) || 0),
    Math.max(0, (content.videos?.length ?? 0) - 1),
  )

  if (content.events[0]) {
    content.venue = {
      name: content.events[0].venue || content.events[0].address,
      address: content.events[0].address,
      mapsUrl: content.events[0].mapsUrl || '',
    }
  }

  return content
}

function eventDateIso(): string | null {
  if (!akad.value.date) return null
  const start = akad.value.startTime || '00:00'
  const date = new Date(`${akad.value.date}T${start}:00+07:00`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

async function saveDraft(options: { silent?: boolean } = {}): Promise<boolean> {
  saving.value = true

  try {
    const response = await adminFetch<{ ok: true, data: AdminInvitationDetail }>(`/api/v1/admin/invitations/${id}`, {
      method: 'PATCH',
      body: {
        title: meta.title.trim(),
        slug: meta.slug.trim().toLowerCase(),
        templateId: meta.templateId,
        expiresAt: meta.expiresAt || null,
        eventDate: eventDateIso(),
        draftContent: buildContent(),
      },
    })

    const detail = response.data
    invitation.value = detail
    status.value = detail.status
    form.value = normalizeLoaded(detail.draftContent)
    Object.assign(meta, {
      title: detail.title,
      slug: detail.slug,
      templateId: detail.template.id,
      expiresAt: detail.expiresAt ? detail.expiresAt.slice(0, 10) : '',
    })
    markClean()

    if (!options.silent) {
      toast.success('Draft berhasil disimpan. Undangan publik belum berubah.')
    }

    return true
  }
  catch (error) {
    const fields = errorFields(error)
    toast.error(fields[0]?.message ?? getErrorMessage(error, 'Gagal menyimpan draft.'))
    return false
  }
  finally {
    saving.value = false
  }
}

async function confirmPublish(): Promise<void> {
  publishing.value = true

  try {
    const saved = await saveDraft({ silent: true })

    if (!saved) {
      publishDialog.value = false
      return
    }

    const response = await adminFetch<{ ok: true, data: AdminInvitationDetail }>(`/api/v1/admin/invitations/${id}/publish`, {
      method: 'POST',
    })

    invitation.value = response.data
    status.value = response.data.status
    form.value = normalizeLoaded(response.data.draftContent)
    markClean()
    publishDialog.value = false
    toast.success('Undangan berhasil dipublikasikan.')
  }
  catch (error) {
    const fields = errorFields(error)
    toast.error(fields[0]?.message ?? getErrorMessage(error, 'Gagal mempublikasikan undangan.'))
  }
  finally {
    publishing.value = false
  }
}

async function confirmUnpublish(): Promise<void> {
  publishing.value = true

  try {
    const response = await adminFetch<{ ok: true, data: AdminInvitationDetail }>(`/api/v1/admin/invitations/${id}/unpublish`, {
      method: 'POST',
    })

    invitation.value = response.data
    status.value = response.data.status
    unpublishDialog.value = false
    toast.success('Publikasi dibatalkan. Undangan tidak lagi dapat diakses publik.')
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal membatalkan publikasi.'))
  }
  finally {
    publishing.value = false
  }
}

function openPreview(): void {
  const template = selectedTemplate.value ?? invitation.value?.template
  const payload = {
    id,
    title: meta.title || 'Preview Undangan',
    template: {
      slug: template?.slug ?? '',
      name: template?.name ?? '',
      component: template?.component ?? 'aurelia',
      theme: selectedTemplate.value?.defaultThemeConfig ?? invitation.value?.template.theme ?? {},
    },
    content: buildContent(),
  }

  // localStorage (bukan sessionStorage) karena tab preview dibuka dengan
  // `noopener`, sehingga tidak menerima salinan sessionStorage dari tab editor.
  localStorage.setItem(`katha-preview-${id}`, JSON.stringify(payload))
  window.open(`/admin/invitations/${id}/preview`, '_blank', 'noopener')
}

function addStory(): void {
  form.value.story.push({ year: '', title: '', text: '', photo: '' })
}

function moveItem<T>(items: T[], index: number, direction: number): void {
  const target = index + direction
  if (target < 0 || target >= items.length) return
  const [item] = items.splice(index, 1)
  if (item !== undefined) items.splice(target, 0, item)
}

async function handleGalleryUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''

  if (files.length === 0) return
  galleryUploading.value = files.length
  let compressedCount = 0

  for (const file of files) {
    try {
      const asset = await uploadMedia(file)
      form.value.gallery.push({ src: asset.url, alt: asset.originalName })
      if (!form.value.coverImage) {
        form.value.coverImage = asset.url
        moveItem(form.value.gallery, form.value.gallery.length - 1, -form.value.gallery.length + 1)
      }
      if (asset.mimeType === 'image/webp' && file.type !== 'image/webp') {
        compressedCount += 1
      }
    }
    catch (error) {
      toast.error(getErrorMessage(error, `Gagal mengunggah ${file.name}.`))
    }
    finally {
      galleryUploading.value -= 1
    }
  }

  toast.success(
    compressedCount > 0
      ? `Foto galeri ditambahkan (${compressedCount} foto dikompres ke WebP).`
      : 'Foto galeri ditambahkan.',
  )
}

function setPrimaryPhoto(index: number): void {
  const photo = form.value.gallery[index]
  if (!photo) return
  form.value.coverImage = photo.src
  moveItem(form.value.gallery, index, -index)
}

function removePhoto(index: number): void {
  const photo = form.value.gallery[index]
  form.value.gallery.splice(index, 1)

  if (photo && form.value.coverImage === photo.src) {
    form.value.coverImage = form.value.gallery[0]?.src ?? ''
  }
}

function triggerReplace(index: number): void {
  replacingIndex.value = index
  replaceInput.value?.click()
}

async function handleReplacePhoto(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  const index = replacingIndex.value
  replacingIndex.value = null

  if (!file || index === null) return

  try {
    const asset = await uploadMedia(file)
    const old = form.value.gallery[index]
    if (!old) return
    const wasCover = form.value.coverImage === old.src
    old.src = asset.url
    old.alt = asset.originalName

    if (wasCover) {
      form.value.coverImage = asset.url
    }

    toast.success('Foto berhasil diganti.')
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal mengganti foto.'))
  }
}

function addVideoLink(): void {
  if (!form.value.videos) form.value.videos = []
  form.value.videos.push({ src: '', title: '', type: 'link' })
  form.value.activeVideoIndex = form.value.videos.length - 1
}

async function handleVideoUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''

  if (!file) return
  videoUploading.value = true

  try {
    const asset = await uploadMedia(file)
    if (!form.value.videos) form.value.videos = []
    form.value.videos.push({ src: asset.url, title: file.name, type: 'upload' })
    form.value.activeVideoIndex = form.value.videos.length - 1
    toast.success('Video berhasil diunggah.')
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal mengunggah video.'))
  }
  finally {
    videoUploading.value = false
  }
}

function removeVideo(index: number): void {
  form.value.videos?.splice(index, 1)
  const count = form.value.videos?.length ?? 0
  if ((form.value.activeVideoIndex ?? 0) >= count) {
    form.value.activeVideoIndex = Math.max(0, count - 1)
  }
}

onBeforeRouteLeave(() => {
  if (dirty.value && !window.confirm('Ada perubahan yang belum disimpan. Tinggalkan halaman ini?')) {
    return false
  }

  return true
})

onMounted(load)

useHead({ title: 'Editor Undangan' })
</script>
