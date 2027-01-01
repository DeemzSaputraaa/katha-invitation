<!-- Port dari source asli Amalia & Fajar (Next.js). CSS: app/assets/css/amalia-fajar.css -->
<template>
  <div ref="root" class="tpl-amalia-fajar">
    <main v-if="!cover.opened.value" class="cover-bg af-cover w-full h-[100dvh] overflow-hidden flex flex-col items-center justify-center" :class="{ 'is-leaving': cover.opening.value }">
      <div class="floral-doors-container fixed inset-0 z-50 flex pointer-events-none">
        <div v-for="side in ['left', 'right']" :key="side" class="w-1/2 h-full bg-[var(--color-navy)] relative flex items-center overflow-hidden" :class="side === 'left' ? 'af-door-left justify-end shadow-[10px_0_30px_rgba(0,0,0,0.5)]' : 'af-door-right justify-start shadow-[-10px_0_30px_rgba(0,0,0,0.5)]'">
          <div class="absolute top-1/2 h-[38vw] w-[38vw] max-h-[180px] max-w-[180px] -translate-y-1/2 text-[var(--color-gold)] opacity-90 flex items-center justify-center md:h-[60vw] md:w-[60vw] md:max-h-[300px] md:max-w-[300px]" :class="side === 'left' ? 'right-[-19vw] md:right-[-150px]' : 'left-[-19vw] md:left-[-150px]'">
            <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="2" class="w-full h-full drop-shadow-2xl">
              <path d="M100 10 Q140 50 190 100 Q140 150 100 190 Q60 150 10 100 Q60 50 100 10 Z" />
              <path d="M100 30 Q125 65 160 100 Q125 135 100 170 Q75 135 40 100 Q75 65 100 30 Z" stroke-width="1" opacity="0.6" />
              <circle cx="100" cy="100" r="35" stroke-width="1" stroke-dasharray="4 4" />
              <path d="M100 65 C120 65 135 80 135 100 C135 120 120 135 100 135 C80 135 65 120 65 100 C65 80 80 65 100 65 Z" stroke-width="0.5" opacity="0.4" />
            </svg>
          </div>
        </div>
      </div>
      <div class="watercolor-overlay" />
      <AmaliaParticles />
      <div class="vignette absolute inset-0 z-[1]" />
      <div class="absolute left-1/2 top-[45%] z-10 flex w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center px-6 text-center md:top-[44%] lg:top-[48%]">
        <div class="af-stagger relative mb-2 h-[33rem] w-full max-w-[24rem] md:h-[37rem] md:max-w-[28rem]">
          <p class="absolute left-1/2 top-36 z-30 -translate-x-1/2 whitespace-nowrap font-sans text-sm font-bold uppercase tracking-[0.3em] text-[var(--color-navy-muted)] md:top-40 md:text-base">Walimatul Ursy</p>
          <div class="absolute inset-x-0 top-24 z-10 flex justify-center px-4 md:top-28">
            <svg class="af-logo h-auto w-full max-w-[20rem] md:max-w-[24rem]" viewBox="0 0 1080 1080" role="img" :aria-label="`${first} & ${second}, ${data.shortDateLabel}`">
              <g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round">
                <path d="M34 522C40 486 100 478 170 492S300 540 380 512" />
                <path d="M700 512C780 476 850 500 930 522S1045 522 1056 488" />
              </g>
              <text class="af-logo__initials" x="540" y="540" text-anchor="middle">{{ initials }}</text>
              <text class="af-logo__names" x="550" y="742" text-anchor="middle">{{ first }} &amp; {{ second }}</text>
              <text class="af-logo__date" x="547" y="840" text-anchor="middle">{{ data.shortDateLabel }}</text>
            </svg>
          </div>
          <div class="absolute left-1/2 top-[23.75rem] z-30 flex w-full -translate-x-1/2 flex-col items-center md:top-[27.25rem]">
            <p class="mb-1 font-sans text-[10px] tracking-[0.2em] uppercase text-[var(--color-navy)] md:text-xs">Kepada Yth. Bapak/Ibu/Saudara/i</p>
            <div class="mb-3 flex min-h-[3rem] items-center justify-center"><h2 class="px-4 font-serif text-3xl font-bold break-words text-[var(--color-navy)] drop-shadow-sm md:text-4xl">{{ guestName }}</h2></div>
            <button type="button" class="btn-wedding btn-pulse-ring mx-auto h-[28px] w-62 px-12 bg-[var(--color-navy)] hover:bg-[var(--color-navy-light)] text-white font-sans font-semibold text-[12px] tracking-[0.2em] uppercase rounded-2xl transition-all duration-500 flex items-center justify-center gap-2 shadow-md" @click="cover.open">Buka Undangan</button>
          </div>
        </div>
      </div>
    </main>

    <div class="relative w-full min-h-screen overflow-x-hidden" :inert="!cover.opened.value">
      <div class="fixed inset-0 z-0 pointer-events-none"><AmaliaParticles /></div>

      <section class="af-hero-section relative z-10 flex h-[100svh] min-h-[560px] flex-col items-center overflow-hidden text-center">
        <div class="watercolor-overlay" />
        <div class="af-hero-text relative z-20 flex w-full shrink-0 flex-col items-center px-5">
          <div class="af-hero flex flex-col items-center">
            <p class="mb-2 font-sans text-[10px] uppercase tracking-[0.28em] text-[var(--color-navy-muted)] sm:text-xs md:mb-3 md:text-sm">We Invite You To Celebrate</p>
            <p class="font-sans text-xs uppercase tracking-[0.18em] text-[var(--color-gold-dark)] sm:text-sm md:text-base">Walimatul Ursy</p>
          </div>
          <h1 class="af-hero break-words px-2 py-2 font-script text-[clamp(3.2rem,14vw,6rem)] leading-[1.15] text-shimmer drop-shadow-sm">{{ first }} &amp; {{ second }}</h1>
          <div class="af-hero ornament-divider mx-auto w-[60%] max-w-[200px] md:w-[50%]"><span class="h-1.5 w-1.5 rounded-full bg-[var(--color-gold)] opacity-80" /></div>
        </div>
        <div class="pointer-events-none relative z-10 mt-4 min-h-0 w-full flex-1">
          <img v-if="data.coverImage" :src="data.coverImage" alt="Foto mempelai" class="af-hero-photo">
        </div>
      </section>

      <section class="scroll-section relative z-10 flex items-center justify-center overflow-visible px-7 pb-10 sm:px-8 sm:pb-12 md:px-10 md:pb-14 lg:pb-[5.5rem]" style="padding-top: 9rem">
        <div class="pointer-events-none absolute inset-0 z-0 af-fixed-bg" />
        <div class="pointer-events-none absolute bottom-0 right-0 z-[11] h-[5rem] w-[4rem] rounded-tl-[2rem] bg-[var(--color-navy)] sm:h-[6rem] sm:w-[4.75rem] md:h-[8rem] md:w-[6rem] lg:hidden" />
        <div class="relative z-20 mx-auto flex w-full -translate-y-10 flex-col items-center gap-10 py-4 sm:-translate-y-12 sm:gap-12 sm:py-6 md:-translate-y-14 md:gap-14 md:py-8 lg:-translate-y-16 lg:gap-16 lg:py-10">
          <div class="w-full max-w-[23.5rem] px-1 sm:max-w-[24.5rem] sm:px-3 md:max-w-[26rem] md:px-4 lg:max-w-[54rem] lg:px-6 xl:max-w-[58rem]">
            <div class="af-paper relative mx-auto flex min-h-[26rem] w-full max-w-[26rem] flex-col items-center justify-center overflow-hidden rounded-[2rem] text-center shadow-lg sm:max-w-[23rem] md:max-w-[26rem] lg:min-h-[38rem] lg:max-w-none" style="padding: 2rem">
              <div class="pointer-events-none absolute inset-y-0 left-[-2.05rem] z-0 flex items-center sm:left-[-1.05rem] md:left-[-1.15rem] lg:left-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto object-contain opacity-70"></div>
              <div class="pointer-events-none absolute inset-y-0 right-[-2.05rem] z-0 flex items-center sm:right-[-1.05rem] md:right-[-1.15rem] lg:right-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto scale-x-[-1] object-contain opacity-70"></div>
              <div class="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center justify-center px-12 py-4 sm:px-14 sm:py-6 md:px-16 md:py-8 lg:min-h-full lg:flex-1 lg:justify-center lg:px-14 lg:pt-14 lg:pb-8 xl:px-20">
                <p class="reveal-item mb-3 font-sans text-[10px] uppercase tracking-[0.3em] text-[var(--color-navy-muted)] sm:text-xs md:mb-4 md:text-sm">The Bride &amp; Groom</p>
                <h2 class="reveal-item mb-4 text-center font-script text-[clamp(2.5rem,13vw,5.5rem)] leading-none text-[var(--color-navy)] sm:mb-5 md:mb-8">Mempelai</h2>
                <p class="reveal-item max-w-[14rem] px-3 text-center font-serif text-[clamp(1rem,3.5vw,1.3rem)] leading-snug text-[var(--color-navy-muted)] sm:max-w-[18rem] sm:px-4 md:max-w-3xl md:px-2">{{ data.opening.join(' ') }}</p>
                <div class="h-8 sm:h-10 md:h-20" />
                <div class="grid w-full max-w-4xl px-2 pb-3 justify-items-center gap-y-8 sm:px-3 sm:gap-y-10 sm:pb-4 md:px-0 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-x-12 md:gap-y-16 md:pb-6 lg:max-w-[48rem] lg:gap-x-8 xl:max-w-[52rem]">
                  <template v-for="(person, i) in couple" :key="i">
                    <div v-if="i === 1" class="reveal-item flex items-center justify-center md:flex"><span class="font-script text-5xl leading-none text-[var(--color-navy)] sm:text-6xl md:text-[5.5rem] lg:text-[7rem]">&amp;</span></div>
                    <div class="reveal-item">
                      <div class="couple-card flex w-full max-w-[20rem] flex-col items-center px-5 py-3 text-center sm:max-w-[22rem] sm:px-6 md:px-8">
                        <h3 class="mb-3 pt-2 pb-1 font-script text-[clamp(2.75rem,8vw,4rem)] leading-[1.08] md:mb-4 text-[var(--color-navy)]">{{ person.short }}</h3>
                        <p class="mb-3 font-serif text-[clamp(1.45rem,3.5vw,1.8rem)] font-semibold leading-snug text-[var(--color-navy)]">{{ person.name }}</p>
                        <p class="max-w-[20rem] font-sans text-sm leading-relaxed sm:max-w-[22rem] md:text-base text-[var(--color-navy-muted)]">{{ person.parents }}</p>
                      </div>
                    </div>
                  </template>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="scroll-section relative z-20 flex w-full flex-col items-center overflow-visible px-6 sm:px-8 md:px-10" style="padding-top: 3.5rem; padding-bottom: 5.5rem">
        <div class="pointer-events-none absolute inset-0 z-0 af-fixed-bg" />
        <div class="pointer-events-none absolute -left-11 top-0 z-30 -translate-y-1/2 sm:-left-13 md:-left-15 lg:-left-[4.25rem]"><img :src="`${asset}/spray.webp`" alt="" class="h-auto w-[11rem] object-contain sm:w-[12rem] md:w-[14rem] lg:w-[15.5rem]"></div>
        <div class="pointer-events-none absolute -right-11 top-0 z-30 -translate-y-1/2 scale-x-[-1] sm:-right-13 md:-right-15 lg:-right-[4.25rem]"><img :src="`${asset}/spray.webp`" alt="" class="h-auto w-[11rem] object-contain sm:w-[12rem] md:w-[14rem] lg:w-[15.5rem]"></div>
        <div class="relative z-20 mx-auto flex w-full max-w-5xl flex-col items-center">
          <p class="reveal-item mb-3 font-sans text-[10px] uppercase tracking-[0.3em] text-[var(--color-gold-light)]/80 sm:text-xs md:text-sm">Save The Date</p>
          <h2 class="reveal-item mb-4 text-center font-script text-[clamp(2.5rem,13vw,5rem)] leading-none text-white md:mb-6">Detail Acara</h2>
          <p class="reveal-item max-w-[18rem] text-center font-serif text-[clamp(1rem,3.5vw,1.3rem)] leading-snug text-white/80 sm:max-w-[22rem] md:max-w-2xl">Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir pada acara:</p>
          <div aria-hidden="true" class="h-8 w-full shrink-0 sm:h-9 md:h-10 lg:h-12" />
          <div class="flex w-full flex-col items-center gap-5 sm:gap-5 md:gap-6 lg:gap-8">
            <div class="reveal-item flex w-full justify-center">
              <div class="w-full max-w-[23.5rem] px-1 sm:max-w-[24.5rem] sm:px-3 md:max-w-[26rem] md:px-4 lg:max-w-[1000px] lg:px-6">
                <div class="af-paper relative flex min-h-[5rem] w-full items-center justify-center overflow-hidden rounded-[2rem] px-4 py-5 shadow-lg sm:min-h-[5.5rem] sm:px-5 sm:py-6 md:px-6 lg:min-h-[6.2rem] lg:px-8 lg:py-7">
                  <div class="grid grid-cols-4 gap-3 sm:gap-4 lg:gap-5" role="timer">
                    <div v-for="unit in countdown" :key="unit.label" class="flex h-[3.2rem] w-[4.1rem] flex-col items-center justify-center rounded-[1rem] bg-[var(--color-navy)] px-2 text-center shadow-sm sm:h-[3.6rem] sm:w-[4.65rem] lg:h-[4.1rem] lg:w-[5.25rem]">
                      <span class="font-serif text-[1.5rem] font-bold leading-none text-white sm:text-[1.7rem] lg:text-[1.95rem]">{{ unit.value }}</span>
                      <span class="mt-1.5 font-sans text-[8px] uppercase tracking-[0.2em] text-white/90 sm:text-[9px] lg:text-[10px]">{{ unit.label }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="reveal-item flex w-full flex-col items-center justify-center">
              <div class="mx-auto grid w-full max-w-[23.5rem] justify-items-center gap-5 px-1 py-4 sm:max-w-[24.5rem] sm:px-3 md:max-w-[26rem] md:px-4 md:py-6 lg:max-w-[1000px] lg:grid-cols-5 lg:gap-8 lg:px-6 lg:py-8">
                <div class="af-paper relative mx-auto flex min-h-[26rem] w-full max-w-[26rem] flex-col items-center justify-center overflow-hidden rounded-[2rem] text-center shadow-lg sm:max-w-[23rem] lg:col-span-2 lg:min-h-[48rem] lg:max-w-none xl:min-h-0" style="padding: 2rem">
                  <div class="pointer-events-none absolute inset-y-0 left-[-0.85rem] z-0 flex items-center sm:left-[-1rem] md:left-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto object-contain opacity-70"></div>
                  <div class="pointer-events-none absolute inset-y-0 right-[-0.85rem] z-0 flex items-center sm:right-[-1rem] md:right-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto scale-x-[-1] object-contain opacity-70"></div>
                  <div class="relative z-10 flex w-full flex-col items-center justify-center">
                    <div class="af-date" :aria-label="data.dateLabel">
                      <span class="af-date__day">{{ Number(eventDate.day) || '' }}</span>
                      <span class="af-date__month font-script">{{ eventDate.month }}</span>
                      <span class="af-date__year">{{ eventDate.year }}</span>
                    </div>
                  </div>
                  <div class="relative z-10 mt-5 w-full sm:mt-6">
                    <div class="flex w-full flex-col items-center justify-center gap-3 sm:gap-4">
                      <div v-for="event in data.events" :key="event.title" class="flex flex-col items-center">
                        <p class="font-serif text-[1rem] font-bold tracking-wide text-[var(--color-navy)] sm:text-[1.1rem]">{{ event.title }}</p>
                        <p class="-mt-1 font-sans text-[9px] tracking-widest text-[var(--color-navy-muted)] sm:text-[10px]">{{ event.time }}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="af-paper relative mx-auto flex min-h-[26rem] w-full max-w-[26rem] flex-col items-center justify-start gap-6 overflow-hidden rounded-[2rem] text-center shadow-lg sm:max-w-[23rem] lg:col-span-3 lg:max-w-none" style="padding: 1.5rem">
                  <div class="pointer-events-none absolute inset-y-0 left-[-0.85rem] z-0 flex items-center sm:left-[-1rem] md:left-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto object-contain opacity-70"></div>
                  <div class="pointer-events-none absolute inset-y-0 right-[-0.85rem] z-0 flex items-center sm:right-[-1rem] md:right-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto scale-x-[-1] object-contain opacity-70"></div>
                  <div class="relative z-10 w-full px-8 text-center sm:px-10 md:px-12">
                    <p class="mb-2 font-sans text-[9px] uppercase tracking-[0.26em] text-[var(--color-navy-muted)] sm:mb-2 sm:text-[10px]">Lokasi Acara</p>
                    <p class="font-serif text-[1rem] font-semibold leading-snug text-[var(--color-navy)] sm:text-[1.15rem]">{{ data.venue.name }}</p>
                    <p class="mt-1 px-3 font-sans text-[0.78rem] leading-relaxed text-[var(--color-navy-muted)] sm:mt-1.5 sm:px-5 sm:text-[0.84rem] md:px-8">{{ data.venue.address }}</p>
                  </div>
                  <div class="relative z-10 h-[165px] w-[calc(100%-4.5rem)] overflow-hidden rounded-[1.25rem] border border-[var(--color-navy)]/10 shadow-inner sm:h-[200px] sm:w-[calc(100%-5.5rem)] md:w-[calc(100%-6.5rem)]">
                    <iframe :src="mapsEmbedUrl" width="100%" height="100%" style="border: 0; min-height: 160px" loading="lazy" referrerpolicy="no-referrer-when-downgrade" class="h-full w-full" title="Peta lokasi acara" />
                  </div>
                  <div class="relative z-10 w-[calc(100%-4.5rem)] sm:w-[calc(100%-5.5rem)] md:w-[calc(100%-6.5rem)]">
                    <a :href="mapsUrl" target="_blank" rel="noopener noreferrer" class="group flex min-h-[24px] w-full items-center justify-center rounded-2xl bg-[var(--color-navy)] px-5 py-2 shadow-md transition-all hover:opacity-90"><span class="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-white">Buka Maps</span></a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div style="background-color: #ffffff; padding-block: 56px">
        <section class="scroll-section relative z-10 flex w-full flex-col items-center overflow-hidden px-4 py-16 sm:px-8 sm:py-18 md:px-10 md:py-20" style="background-color: #ffffff">
          <AmaliaParticles />
          <div class="relative z-20 w-full max-w-2xl text-center wishes-header">
            <h2 class="reveal-item mb-3 pt-5 font-script text-[clamp(2.5rem,10vw,5rem)] leading-[1.3] text-[var(--color-navy)]">Ucapan &amp; Doa</h2>
            <p class="reveal-item font-sans text-sm text-gray-600 sm:text-base">Berikan ucapan harapan dan do'a kepada kedua mempelai</p>
          </div>
          <div class="relative z-20 grid w-full max-w-[23.5rem] gap-8 sm:max-w-[24.5rem] md:max-w-[44rem] md:grid-cols-2 md:gap-10 lg:max-w-5xl">
            <div class="af-paper af-card w-full wishes-desktop-card">
              <div class="pointer-events-none absolute inset-y-0 z-0 flex items-center left-[-0.75rem] sm:left-[-0.9rem] md:left-[-1rem] lg:left-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto object-contain opacity-70"></div>
              <div class="pointer-events-none absolute inset-y-0 z-0 flex items-center right-[-0.75rem] sm:right-[-0.9rem] md:right-[-1rem] lg:right-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto scale-x-[-1] object-contain opacity-70"></div>
              <div class="relative z-10 wishes-desktop-inner flex flex-1 flex-col" style="padding: 32px">
                <h3 class="mb-1 text-center font-serif text-xl font-bold text-[var(--color-navy)]">Kirim Ucapan</h3>
                <p class="mb-4 text-center font-sans text-sm text-gray-500">{{ wishes.summary.value.total }} Comments</p>
                <div class="grid grid-cols-2 gap-4 wishes-counter">
                  <div class="flex flex-col items-center justify-center rounded-2xl border border-green-100 bg-green-50" style="padding-block: 12px"><span class="text-2xl font-bold text-green-700">{{ wishes.summary.value.hadir }}</span><span class="mt-1 font-sans text-xs font-medium text-green-600">Hadir</span></div>
                  <div class="flex flex-col items-center justify-center rounded-2xl border border-red-100 bg-red-50" style="padding-block: 12px"><span class="text-2xl font-bold text-red-700">{{ wishes.summary.value.tidakHadir }}</span><span class="mt-1 font-sans text-xs font-medium text-red-600">Tidak Hadir</span></div>
                </div>
                <form class="wishes-form-gap" @submit.prevent="wishes.send">
                  <input v-model="wishes.form.name" aria-label="Nama" placeholder="Nama" maxlength="120" required class="w-full rounded-xl border-none bg-gray-100 font-sans text-base text-gray-800 placeholder-gray-500 outline-none transition focus:ring-2 focus:ring-[var(--color-navy)] wishes-input">
                  <textarea v-model="wishes.form.message" aria-label="Ucapan" placeholder="Ucapan" rows="4" maxlength="1000" required class="w-full resize-none rounded-xl border-none bg-gray-100 font-sans text-base text-gray-800 placeholder-gray-500 outline-none transition focus:ring-2 focus:ring-[var(--color-navy)] wishes-textarea" />
                  <select v-model="wishes.form.attendance" aria-label="Konfirmasi Kehadiran" required class="w-full rounded-xl border-none bg-gray-100 font-sans text-base text-gray-800 outline-none transition focus:ring-2 focus:ring-[var(--color-navy)] wishes-input">
                    <option value="" disabled>Konfirmasi Kehadiran</option><option value="hadir">✓ Hadir</option><option value="tidak_hadir">✕ Tidak Hadir</option>
                  </select>
                  <p v-if="wishes.error.value" role="alert" class="text-center font-sans text-xs text-red-500">{{ wishes.error.value }}</p>
                  <p v-if="wishes.sent.value" role="status" class="text-center font-sans text-xs font-medium text-green-600">✓ Ucapan terkirim, terima kasih!</p>
                  <button type="submit" :disabled="wishes.submitting.value" class="flex w-full items-center justify-center rounded-xl bg-[#343e4f] font-sans text-base font-bold text-white transition hover:bg-[#2b3342] disabled:opacity-50 wishes-button">{{ wishes.submitting.value ? 'Mengirim...' : 'Kirim' }}</button>
                </form>
              </div>
            </div>
            <div class="af-paper af-card w-full wishes-desktop-card">
              <div class="pointer-events-none absolute inset-y-0 z-0 flex items-center left-[-1.4rem] sm:left-[-1.55rem] md:left-[-1.7rem] lg:left-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto object-contain opacity-70"></div>
              <div class="pointer-events-none absolute inset-y-0 z-0 flex items-center right-[-1.4rem] sm:right-[-1.55rem] md:right-[-1.7rem] lg:right-[-1.25rem]"><img :src="`${asset}/side.webp`" alt="" class="h-full min-h-[16rem] w-auto scale-x-[-1] object-contain opacity-70"></div>
              <div class="relative z-10 wishes-desktop-inner flex min-h-0 flex-1 flex-col" style="padding: 32px">
                <h3 class="mb-6 text-center font-serif text-xl font-bold text-[var(--color-navy)]">Ucapan &amp; Doa</h3>
                <p v-if="wishes.loading.value" class="text-center font-sans text-sm text-gray-400">Memuat ucapan...</p>
                <p v-else-if="!wishes.items.value.length" class="flex flex-1 items-center justify-center font-sans text-sm text-gray-400">Belum ada ucapan. Jadilah yang pertama!</p>
                <div v-else class="wishes-list-scroll af-list flex min-h-0 flex-col overflow-y-auto pr-3">
                  <div v-for="(item, i) in wishes.items.value" :key="item.id" class="flex items-center gap-4 py-7" :class="{ 'border-b border-gray-100': i !== wishes.items.value.length - 1 }">
                    <div class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-600 font-serif text-sm font-bold text-white shadow-sm">{{ item.guestName.charAt(0).toUpperCase() }}</div>
                    <div class="flex flex-1 flex-col justify-center">
                      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span class="font-sans text-sm font-bold text-gray-800">- {{ item.guestName }}</span>
                        <span class="font-sans text-[11px] font-semibold" :class="item.attendance === 'hadir' ? 'text-green-600' : 'text-red-600'">{{ item.attendance === 'hadir' ? '✓ Hadir' : '✕ Tidak Hadir' }}</span>
                      </div>
                      <p class="mt-2 font-sans text-sm leading-relaxed text-gray-600">{{ item.message }}</p>
                      <p class="mt-2 font-sans text-[11px] text-gray-400">{{ timeAgo(item.createdAt) }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section class="scroll-section relative z-10 mt-8 flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-4 py-0 text-center sm:mt-10 sm:px-8 sm:py-0 md:mt-12 md:min-h-[100dvh] md:px-10 md:py-0">
        <div class="pointer-events-none absolute inset-0 z-0 af-fixed-bg" />
        <div class="flex h-full min-h-[100svh] w-full items-center md:min-h-[100dvh]">
          <div class="relative flex h-full min-h-[100svh] w-full items-center justify-center overflow-hidden px-6 py-16 sm:px-8 sm:py-18 md:min-h-[100dvh] md:px-10 md:py-20">
            <div class="absolute inset-0 z-0 bg-gradient-to-t from-black/50 to-transparent" />
            <div class="af-closing-fade" />
            <div class="relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center">
              <div v-if="data.closingImage" class="reveal-item closing-bike-wrap mb-6 w-full max-w-[14rem] sm:mb-8 sm:max-w-[16rem] md:max-w-[18rem]">
                <span class="closing-wind-streak closing-wind-streak-1" /><span class="closing-wind-streak closing-wind-streak-2" /><span class="closing-wind-streak closing-wind-streak-3" />
                <img :src="data.closingImage" alt="Foto mempelai" class="closing-bike h-auto w-full object-contain">
              </div>
              <p v-for="line in data.closing" :key="line" class="reveal-item mb-6 max-w-[22rem] font-serif text-[clamp(1rem,3.5vw,1.3rem)] leading-relaxed text-white/80 sm:mb-8 sm:max-w-[26rem] md:max-w-[56rem] md:text-[1.4rem]">{{ line }}</p>
              <p class="reveal-item mb-8 font-sans text-sm tracking-widest text-[var(--color-gold-light)] sm:text-base">Wassalamu'alaikum Wr. Wb.</p>
              <h2 class="reveal-item mb-4 font-script text-[clamp(3.5rem,12vw,7rem)] leading-none text-white drop-shadow-md">Terima Kasih</h2>
              <p class="reveal-item mt-6 font-sans text-xs uppercase tracking-[0.4em] text-white/60 sm:mt-10 sm:text-sm">Keluarga {{ first }} &amp; {{ second }}</p>
            </div>
            <div class="pointer-events-none absolute bottom-0 left-0 z-10 w-[8rem] scale-x-[-1] opacity-70 sm:w-[12rem] md:w-[16rem]"><img :src="`${asset}/corner.webp`" alt="" class="h-auto w-full object-contain"></div>
            <div class="pointer-events-none absolute bottom-0 right-0 z-10 w-[8rem] opacity-70 sm:w-[12rem] md:w-[16rem]"><img :src="`${asset}/corner.webp`" alt="" class="h-auto w-full object-contain"></div>
          </div>
        </div>
      </section>

      <InvitationFooter bg-color="#122630" bg-color-deep="#0c1c24" text-color="#fbfbfc" accent-color="#ffe4f0" wa-icon-color="#fbfbfc" :template-name="templateName" />
    </div>

    <div v-if="cover.opened.value && music.track.value" class="fixed right-3 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-5 sm:bottom-5">
      <div v-if="menuOpen" class="mr-1 w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.4rem] border border-white/15 bg-[#161616]/95 py-4 text-left shadow-[0_14px_30px_rgba(0,0,0,0.35)] backdrop-blur-md sm:mr-0">
        <p class="px-5 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55">Pilih Lagu</p>
        <div class="mt-1 px-5">
          <p class="font-sans text-sm font-semibold leading-tight text-white/85">{{ music.track.value.title }}</p>
          <p class="mt-0.5 text-[11px] leading-tight text-white/60">{{ music.track.value.artist }}</p>
        </div>
        <div class="mt-4 flex flex-col gap-3 px-3">
          <button v-for="(track, i) in music.tracks.value" :key="track.src" type="button" class="flex items-start gap-3 rounded-2xl px-4 py-3 text-left transition" :class="i === music.index.value ? 'bg-white text-[#1a2430]' : 'bg-white/8 text-white hover:bg-white/12'" @click="music.select(i); menuOpen = false">
            <span class="min-w-0 flex-1 pr-2"><span class="block font-sans text-sm font-semibold leading-tight">{{ track.title }}</span><span class="mt-1 block text-[11px] leading-tight" :class="i === music.index.value ? 'text-[#4b5a6f]' : 'text-white/60'">{{ track.artist }}</span></span>
            <span class="shrink-0 self-center pl-1 text-[10px] font-semibold uppercase tracking-[0.14em]">{{ i === music.index.value && music.playing.value ? 'Aktif' : 'Putar' }}</span>
          </button>
        </div>
        <div class="mt-4 px-3"><button type="button" class="flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/6 px-4 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-white/10" @click="music.toggle">{{ music.playing.value ? 'Jeda Lagu' : 'Putar Lagu Terpilih' }}</button></div>
      </div>
      <button type="button" aria-label="Pilih lagu" :aria-expanded="menuOpen" class="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-[#161616] shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-transform duration-300 hover:scale-105" @click="menuOpen = !menuOpen">
        <span class="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#252525] shadow-inner">
          <span v-if="music.playing.value" class="flex items-center gap-[3px]"><span class="h-3.5 w-[3px] rounded-full bg-white" /><span class="h-3.5 w-[3px] rounded-full bg-white" /></span>
          <span v-else class="ml-0.5 block h-0 w-0 border-y-[7px] border-y-transparent border-l-[11px] border-l-white" />
        </span>
      </button>
    </div>
    <audio :ref="el => { music.audio.value = el as HTMLAudioElement }" :src="music.track.value?.src" loop preload="auto" @play="music.playing.value = true" @pause="music.playing.value = false" />
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import AmaliaParticles from './amalia-fajar/Particles.vue'
import InvitationFooter from '../sections/InvitationFooter.vue'

const props = withDefaults(defineProps<{ data: InvitationData; templateName?: string }>(), { templateName: 'Blossom Gate' })
const data = computed(() => props.data)
const { first, second, slug, guestName, countdown, eventDate, mapsUrl, mapsEmbedUrl, parentsOf } = useRecreatedTemplate(() => props.data)
const music = useTemplateMusic(() => props.data)
// Pintu floral terbuka saat sampul tampil; durasi ini untuk teks menghilang setelah tombol ditekan.
const cover = useTemplateCover(() => void music.play(), 1100)
const wishes = useTemplateWishes(() => props.data, () => slug.value)
const asset = '/images/templates/amalia-fajar'
const initials = computed(() => `${first.value.charAt(0)}${second.value.charAt(0)}`.toLowerCase())
const menuOpen = ref(false)

const couple = computed(() => ([props.data.couple.person1, props.data.couple.person2]).map((person, i) => {
  const parents = parentsOf(person, i === 0 ? 'wanita' : 'pria')
  return { name: person.name, short: person.shortName || person.name, parents: `${parents.relation} ${parents.names}`.trim() }
}))

const root = ref<HTMLElement | null>(null)
const rise = { opacity: 0, transform: 'translateY(50px)' }
useScrollTweens(root, [
  { selector: '.reveal-item', from: rise, duration: 800, delay: i => (i % 4) * 120, easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)' },
])
</script>

<style>
.tpl-amalia-fajar { color: var(--color-navy); font-family: var(--font-sans); background: linear-gradient(180deg, #fff 0%, #fff9fc 100%); }
.tpl-amalia-fajar .af-cover { position: fixed; inset: 0; z-index: 80; background: linear-gradient(180deg, #fff 0%, #fff9fc 100%); transition: opacity .8s ease .3s, transform .8s ease .3s; }
.tpl-amalia-fajar .af-cover.is-leaving { opacity: 0; transform: scale(1.05); pointer-events: none; }
.tpl-amalia-fajar .af-door-left { animation: af-door-left 2s cubic-bezier(.65, 0, .35, 1) .5s forwards; }
.tpl-amalia-fajar .af-door-right { animation: af-door-right 2s cubic-bezier(.65, 0, .35, 1) .5s forwards; }
.tpl-amalia-fajar .floral-doors-container { animation: af-hide 0s linear 2.5s forwards; }
@keyframes af-door-left { to { transform: translateX(-100%); } }
@keyframes af-door-right { to { transform: translateX(100%); } }
@keyframes af-hide { to { visibility: hidden; } }
@keyframes af-rise { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: none; } }
.tpl-amalia-fajar .af-stagger { animation: af-rise 1.2s ease-out 1.2s both; }
.tpl-amalia-fajar .af-cover.is-leaving .af-stagger { animation: none; opacity: 0; transform: translateY(-30px); transition: all .6s ease-in; }
.tpl-amalia-fajar .af-hero { animation: af-rise 1s ease-out .3s both; }
.tpl-amalia-fajar .af-paper { background-image: linear-gradient(rgba(255, 255, 255, .15), rgba(255, 255, 255, .15)), url('/images/templates/amalia-fajar/paper.webp'); background-position: center; background-size: cover; }
.tpl-amalia-fajar .af-fixed-bg { background-image: linear-gradient(rgba(18, 38, 48, .88), rgba(18, 38, 48, .88)), url('/images/templates/amalia-fajar/background.webp'); background-position: center; background-size: cover; background-attachment: fixed; }
.tpl-amalia-fajar .af-card { position: relative; display: flex; flex-direction: column; overflow: hidden; border: 1px solid #dbe4ea; border-radius: 32px; box-shadow: 0 16px 40px rgba(15, 23, 42, .05); }
.tpl-amalia-fajar .af-list { max-height: 34rem; }
/* Pengganti gambar logo & tanggal statis pada website asli. */
.tpl-amalia-fajar .af-logo { color: #111; }
.tpl-amalia-fajar .af-logo text { fill: currentColor; font-family: 'Amalia Sans', sans-serif; }
.tpl-amalia-fajar .af-logo .af-logo__initials { font-family: 'Amalia Script', cursive; font-size: 400px; }
.tpl-amalia-fajar .af-logo .af-logo__names { font-size: 66px; letter-spacing: 20px; text-transform: uppercase; }
.tpl-amalia-fajar .af-logo .af-logo__date { font-size: 44px; letter-spacing: 14px; }
.tpl-amalia-fajar .af-hero-text { padding-top: min(34svh, 18rem); }
.tpl-amalia-fajar .af-hero-photo { position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: auto; height: auto; max-width: min(100%, 38rem); max-height: 100%; border-radius: 999px 999px 0 0; }
.tpl-amalia-fajar .af-closing-fade { position: absolute; inset: auto 0 0; height: 30%; background: linear-gradient(transparent, #122630); pointer-events: none; }
@media (min-width: 768px) { .tpl-amalia-fajar .af-hero-text { padding-top: 10svh; } }
.tpl-amalia-fajar .af-date { display: flex; flex-direction: column; align-items: center; line-height: 1; color: #000; text-shadow: 0 6px 12px rgba(0, 0, 0, .12); }
.tpl-amalia-fajar .af-date__day { font: 700 7rem/1 'Amalia Cormorant', serif; }
.tpl-amalia-fajar .af-date__month { font-size: 4.5rem; color: var(--color-navy); margin-top: -1.6rem; }
.tpl-amalia-fajar .af-date__year { font: 700 3rem/1 'Amalia Cormorant', serif; letter-spacing: .06em; }
</style>
