import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

interface ToastItem {
  id: number
  message: string
  kind: 'error' | 'success'
}

interface ToastContextValue {
  showError: (message: string) => void
  showSuccess: (message: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const push = useCallback((message: string, kind: ToastItem['kind']) => {
    const id = nextId++
    setToasts((t) => [...t, { id, message, kind }])
    setTimeout(() => {
      setToasts((t) => t.filter((item) => item.id !== id))
    }, 5000)
  }, [])

  const showError = useCallback((message: string) => push(message, 'error'), [push])
  const showSuccess = useCallback((message: string) => push(message, 'success'), [push])

  return (
    <ToastContext.Provider value={{ showError, showSuccess }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className={[
              'pointer-events-auto max-w-sm rounded-xl border px-4 py-3 text-sm shadow-soft',
              t.kind === 'error'
                ? 'border-red-900 bg-red-950/90 text-red-200'
                : 'border-emerald-900 bg-emerald-950/90 text-emerald-200',
            ].join(' ')}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    // Outside the provider, degrade to a no-op rather than crashing the page.
    return { showError: () => {}, showSuccess: () => {} }
  }
  return ctx
}
