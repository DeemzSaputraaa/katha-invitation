<template>
  <div class="min-h-screen bg-paper text-ink antialiased">
    <AdminSidebar :open="sidebarOpen" @close="sidebarOpen = false" />

    <div class="min-h-screen lg:pl-[270px]">
      <AdminHeader @toggle-sidebar="sidebarOpen = !sidebarOpen" />

      <main class="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <slot />
      </main>
    </div>

    <AdminToastHost />
  </div>
</template>

<script setup lang="ts">
import { landingFontLinkTags } from '~/utils/invitation-fonts'

const route = useRoute()
const sidebarOpen = ref(false)

watch(() => route.fullPath, () => {
  sidebarOpen.value = false
})

// Dashboard admin memakai tipografi platform (Fraunces + Manrope).
useHead({ link: landingFontLinkTags() })
</script>
