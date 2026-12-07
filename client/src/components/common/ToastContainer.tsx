import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Clock, Info, X } from 'lucide-react';
import { useUiStore } from '../../store/useUiStore';

export function ToastContainer() {
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);

  return (
    <div
      className="pointer-events-none fixed bottom-20 right-4 z-[70] flex w-full max-w-sm flex-col gap-2 sm:bottom-5"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const borderClass =
            toast.variant === 'success'
              ? 'border-lime-400/50'
              : toast.variant === 'warning'
                ? 'border-amber-400/50'
                : toast.variant === 'timer'
                  ? 'border-cyan-400/70 shadow-glow-cyan'
                  : 'border-violet-400/40';

          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'warning'
                ? AlertTriangle
                : toast.variant === 'timer'
                  ? Clock
                  : Info;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              className={`pointer-events-auto sq-panel-solid border p-4 shadow-xl ${borderClass} ${
                toast.variant === 'timer' ? 'ring-2 ring-cyan-400/30' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {toast.description}
                    </p>
                  )}
                  {toast.actions && toast.actions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {toast.actions.map((action) => (
                        <button
                          key={action.label}
                          type="button"
                          onClick={() => {
                            action.onClick();
                            dismissToast(toast.id);
                          }}
                          className="rounded-lg bg-violet-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-violet-500"
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="rounded-md p-1 text-slate-400 hover:text-slate-200"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
