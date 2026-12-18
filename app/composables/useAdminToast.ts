export interface AdminToast {
  id: number
  type: 'success' | 'error' | 'info'
  message: string
}

let nextToastId = 1

export function useAdminToast() {
  const toasts = useState<AdminToast[]>('admin-toasts', () => [])

  function remove(id: number): void {
    toasts.value = toasts.value.filter(toast => toast.id !== id)
  }

  function push(message: string, type: AdminToast['type'] = 'success', timeout = 4200): void {
    const id = nextToastId++
    toasts.value = [...toasts.value, { id, type, message }]

    if (import.meta.client) {
      window.setTimeout(() => remove(id), timeout)
    }
  }

  return {
    toasts,
    push,
    remove,
    success: (message: string) => push(message, 'success'),
    error: (message: string) => push(message, 'error'),
    info: (message: string) => push(message, 'info'),
  }
}
