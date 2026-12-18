/**
 * Guard khusus halaman super admin. Backend tetap menjadi pengaman utama;
 * middleware ini hanya mencegah akses UI oleh role lain.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) {
    return
  }

  const { loadSession } = useAdminApi()
  const session = await loadSession(true)

  if (!session) {
    return navigateTo(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
  }

  if (session.role !== 'super_admin') {
    return navigateTo('/admin?akses=ditolak')
  }
})
