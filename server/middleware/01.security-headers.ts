/**
 * Menambahkan header keamanan dasar pada seluruh endpoint `/api/*`.
 */
export default defineEventHandler((event) => {
  if (event.path !== '/api' && !event.path.startsWith('/api/')) {
    return
  }

  setResponseHeaders(event, {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
  })
})
