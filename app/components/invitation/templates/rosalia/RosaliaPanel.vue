<template>
  <!--
    Panel kiri Rosalia — konsep "kartu undangan cetak":
    segel monogram melingkar, nama mempelai tegak, ornamen kembang, tanggal & venue.
    Dipakai identik di opening dan aside isi undangan (aturan PRD).
  -->
  <div class="rosalia-panel">
    <span class="panel-seal" aria-hidden="true">{{ monogram }}</span>
    <p class="panel-label">{{ data.invitationLabel }}</p>
    <p class="panel-names font-serif">
      <span>{{ data.couple.person1.name }}</span>
      <em>dan</em>
      <span>{{ data.couple.person2.name }}</span>
    </p>
    <svg class="panel-ornament" viewBox="0 0 64 64" fill="none" stroke="currentColor" aria-hidden="true">
      <g stroke-width="1.25">
        <ellipse cx="32" cy="32" rx="7" ry="21" />
        <ellipse cx="32" cy="32" rx="7" ry="21" transform="rotate(60 32 32)" />
        <ellipse cx="32" cy="32" rx="7" ry="21" transform="rotate(120 32 32)" />
        <circle cx="32" cy="32" r="3.5" />
      </g>
    </svg>
    <p class="panel-date font-serif">{{ data.dateLabel }}</p>
    <p class="panel-venue">{{ data.venue.name }}</p>
  </div>
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'

const props = defineProps<{ data: InvitationData }>()

const monogram = computed(() => {
  const a = (props.data.couple.person1.shortName ?? props.data.couple.person1.name).trim().charAt(0)
  const b = (props.data.couple.person2.shortName ?? props.data.couple.person2.name).trim().charAt(0)
  return `${a} & ${b}`
})
</script>

<style scoped>
.rosalia-panel {
  display: grid;
  place-items: center;
  width: 100%;
  max-width: 560px;
  min-height: min(78svh, 780px);
  margin: auto;
  padding: clamp(24px, 5vh, 64px) clamp(12px, 3vw, 48px);
  color: #fff6f9;
  text-align: center;
}
.panel-seal {
  display: grid;
  place-items: center;
  width: 92px;
  height: 92px;
  margin-bottom: 30px;
  border: 1px solid #f8c4da;
  border-radius: 999px;
  font-family: 'Fraunces', Georgia, serif;
  font-size: 26px;
  letter-spacing: 0.06em;
  color: #f8c4da;
  box-shadow: inset 0 0 0 6px rgba(248, 196, 218, 0.14);
}
.panel-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.34em;
  text-transform: uppercase;
  color: #f8c4da;
}
.panel-names {
  margin-top: 22px;
  font-size: clamp(34px, 4.6vw, 72px);
  font-weight: 500;
  line-height: 1.08;
  overflow-wrap: anywhere;
}
.panel-names span {
  display: block;
}
.panel-names em {
  display: block;
  margin: 10px 0;
  font-size: 0.42em;
  font-style: normal;
  letter-spacing: 0.42em;
  text-transform: uppercase;
  color: #f096be;
}
.panel-ornament {
  width: 54px;
  height: 54px;
  margin: 30px 0;
  color: #f096be;
}
.panel-date {
  font-size: clamp(17px, 1.6vw, 22px);
  font-style: normal;
  opacity: 0.92;
}
.panel-venue {
  margin-top: 14px;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #f8c4da;
}
@media (max-height: 640px) {
  .rosalia-panel {
    min-height: 90svh;
    padding-block: 16px;
  }
  .panel-seal {
    width: 72px;
    height: 72px;
    margin-bottom: 16px;
    font-size: 22px;
  }
  .panel-ornament {
    width: 40px;
    height: 40px;
    margin: 16px 0;
  }
}
</style>
