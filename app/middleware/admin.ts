/**
 * Guard route admin. Session & role selalu divalidasi ke API session yang
 * membaca nilai dari database, bukan dari state client.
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

  if (session.role !== 'admin' && session.role !== 'super_admin') {
    return navigateTo('/?akses=ditolak')
  }
})
