export function formatAdminDate(value: string | Date | null | undefined, withTime = false): string {
  if (!value) {
    return '—'
  }

  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

export function formatAdminBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B'
  }

  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** index

  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

export function formatAdminPrice(price: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price)
}

export function invitationStatusLabel(status: string): string {
  switch (status) {
    case 'published':
      return 'Publik'
    case 'draft':
      return 'Draft'
    case 'archived':
      return 'Arsip'
    case 'expired':
      return 'Kedaluwarsa'
    default:
      return status
  }
}

export function invitationStatusClass(status: string): string {
  switch (status) {
    case 'published':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    case 'draft':
      return 'bg-amber-50 text-amber-700 ring-amber-200'
    case 'expired':
      return 'bg-rose-50 text-rose-700 ring-rose-200'
    default:
      return 'bg-stone-100 text-stone-600 ring-stone-200'
  }
}

export function toDateInput(value: string | null | undefined): string {
  if (!value) {
    return ''
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return date.toISOString().slice(0, 10)
}

export function toDateTimeInput(value: string | null | undefined): string {
  if (!value) {
    return ''
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}
