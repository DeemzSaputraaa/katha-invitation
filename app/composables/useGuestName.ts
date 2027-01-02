import { sanitizeGuestName } from '~/utils/azure-garden'

/**
 * Nama tamu dari tautan personal (`/budi-sinta?to=Bapak+Andi`).
 * Dipasang setelah hidrasi karena halaman demo diprerender tanpa query.
 */
export function useGuestName() {
  const route = useRoute()
  const guestName = ref('')

  onMounted(() => {
    watch(() => route.query.to ?? route.query.kepada, (value) => {
      guestName.value = sanitizeGuestName(value)
    }, { immediate: true })
  })

  return guestName
}
