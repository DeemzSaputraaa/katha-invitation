import type { AdminMediaAsset, AdminUserSession } from '~/types/admin'
import type { MediaCompressionInfo } from '~/composables/useMediaUpload'

interface ApiEnvelope<T> {
  ok: true
  data: T
}

interface SessionPayload {
  user: AdminUserSession
  csrfToken: string
}

interface LoginPayload extends SessionPayload {
  session: { expiresAt: string }
}

interface ApiErrorPayload {
  code?: string
  message?: string
  fields?: Array<{ path: string, message: string }>
}

function getApiError(error: unknown): ApiErrorPayload | null {
  if (!error || typeof error !== 'object') {
    return null
  }

  const data = (error as { data?: unknown }).data

  if (!data || typeof data !== 'object') {
    return null
  }

  const envelope = data as { data?: { error?: ApiErrorPayload }, error?: ApiErrorPayload }
  return envelope.data?.error ?? envelope.error ?? null
}

export function useAdminApi() {
  const user = useState<AdminUserSession | null>('admin-user', () => null)
  const csrfToken = useState<string | null>('admin-csrf', () => null)
  const sessionLoaded = useState<boolean>('admin-session-loaded', () => false)

  /**
   * Request session yang sedang berjalan. Dipakai untuk menggabungkan
   * pemanggilan bersamaan (mis. dua middleware berurutan) menjadi satu
   * request saja. Hanya di client, agar tidak bocor antar-request SSR.
   */
  let inFlightSession: Promise<AdminUserSession | null> | null = null

  async function loadSession(force = false): Promise<AdminUserSession | null> {
    if (!force && sessionLoaded.value) {
      return user.value
    }

    if (import.meta.client && inFlightSession) {
      return inFlightSession
    }

    const request = (async (): Promise<AdminUserSession | null> => {
      try {
        const response = await $fetch<ApiEnvelope<SessionPayload>>('/api/v1/auth/session', {
          credentials: 'same-origin',
        })

        user.value = response.data.user
        csrfToken.value = response.data.csrfToken
        return user.value
      }
      catch {
        user.value = null
        csrfToken.value = null
        return null
      }
      finally {
        sessionLoaded.value = true
      }
    })()

    if (!import.meta.client) {
      return request
    }

    inFlightSession = request

    try {
      return await request
    }
    finally {
      if (inFlightSession === request) {
        inFlightSession = null
      }
    }
  }

  async function ensureCsrfToken(): Promise<string> {
    if (csrfToken.value) {
      return csrfToken.value
    }

    const session = await loadSession(true)

    if (!session || !csrfToken.value) {
      throw new Error('Session admin tidak ditemukan.')
    }

    return csrfToken.value
  }

  async function adminFetch<T>(
    url: string,
    options: Parameters<typeof $fetch<T>>[1] = {},
  ): Promise<T> {
    const method = String(options.method ?? 'GET').toUpperCase()
    const headers: Record<string, string> = { ...(options.headers as Record<string, string> | undefined) }

    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      headers['X-CSRF-Token'] = await ensureCsrfToken()
    }

    return $fetch<T>(url, {
      ...options,
      credentials: 'same-origin',
      headers,
    })
  }

  async function login(email: string, password: string): Promise<AdminUserSession> {
    const response = await $fetch<ApiEnvelope<LoginPayload>>('/api/v1/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: { email, password },
    })

    user.value = response.data.user
    csrfToken.value = response.data.csrfToken
    sessionLoaded.value = true
    return response.data.user
  }

  async function logout(): Promise<void> {
    try {
      await adminFetch('/api/v1/auth/logout', { method: 'POST' })
    }
    catch {
      // Logout tetap membersihkan state lokal walaupun session server sudah tidak valid.
    }

    user.value = null
    csrfToken.value = null
    sessionLoaded.value = false
  }

  async function uploadMedia(
    file: File,
    options: {
      invitationId?: string | null
      onProgress?: (percent: number) => void
      onCompress?: (state: 'start' | 'done', info: MediaCompressionInfo | null) => void
    } = {},
  ): Promise<AdminMediaAsset> {
    const { upload } = useMediaUpload()
    return await upload({
      file,
      invitationId: options.invitationId,
      onProgress: options.onProgress,
      onCompress: options.onCompress,
    })
  }

  function errorMessage(error: unknown, fallback = 'Terjadi kesalahan. Silakan coba lagi.'): string {
    // Error jaringan/storage (bukan dari API) tidak punya `data`.
    if (error instanceof Error && !('data' in error) && error.message) {
      return error.message
    }

    return getApiError(error)?.message ?? fallback
  }

  function errorFields(error: unknown): Array<{ path: string, message: string }> {
    return getApiError(error)?.fields ?? []
  }

  return {
    user,
    csrfToken,
    sessionLoaded,
    loadSession,
    adminFetch,
    ensureCsrfToken,
    login,
    logout,
    uploadMedia,
    errorMessage,
    errorFields,
  }
}
