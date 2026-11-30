import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from "lucide-react";

export type ToastTone = "info" | "success" | "warning" | "error";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
}

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

interface FeedbackContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export const useFeedback = (): FeedbackContextValue => {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error("useFeedback must be used within a FeedbackProvider");
  }
  return ctx;
};

export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null
  );
  const timersRef = useRef<Map<string, number>>(new Map());
  const pendingConfirmRef = useRef<PendingConfirm | null>(null);

  pendingConfirmRef.current = pendingConfirm;

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const resolveConfirm = useCallback((confirmed: boolean) => {
    setPendingConfirm((current) => {
      if (current) {
        current.resolve(confirmed);
      }
      return null;
    });
  }, []);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      setPendingConfirm((existing) => {
        if (existing) {
          existing.resolve(false);
        }
        return {
          ...options,
          resolve,
        };
      });
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && pendingConfirmRef.current) {
        resolveConfirm(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [resolveConfirm]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const getToneStyles = (tone: ToastTone) => {
    switch (tone) {
      case "success":
        return {
          border: "border-emerald-500/40",
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
        };
      case "warning":
        return {
          border: "border-amber-500/40",
          icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
        };
      case "error":
        return {
          border: "border-red-500/50",
          icon: <XCircle className="w-4 h-4 text-red-400 shrink-0" />,
        };
      default:
        return {
          border: "border-zinc-700",
          icon: <Info className="w-4 h-4 text-zinc-300 shrink-0" />,
        };
    }
  };

  return (
    <FeedbackContext.Provider value={{ showToast, confirm }}>
      {children}

      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[110] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const styles = getToneStyles(toast.tone);
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className={`pointer-events-auto flex items-start gap-3 px-4 py-3 bg-[#141414] border ${styles.border} rounded-sm shadow-2xl text-xs text-zinc-100`}
              >
                <div className="mt-0.5">{styles.icon}</div>
                <p className="flex-1 leading-relaxed font-sans">{toast.message}</p>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="text-zinc-500 hover:text-white transition-colors p-0.5"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {pendingConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => resolveConfirm(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.15 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="feedback-confirm-title"
              className="w-full max-w-md bg-[#121212] border border-[#2a2a2a] rounded-sm p-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <h3
                id="feedback-confirm-title"
                className="text-base font-bold text-white tracking-tight mb-2"
              >
                {pendingConfirm.title}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-6">
                {pendingConfirm.message}
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => resolveConfirm(false)}
                  className="px-4 py-2 text-xs font-medium text-zinc-300 bg-[#1a1a1a] border border-[#2a2a2a] rounded-sm hover:text-white hover:border-zinc-500 transition-colors"
                >
                  {pendingConfirm.cancelLabel || "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={() => resolveConfirm(true)}
                  className={`px-4 py-2 text-xs font-semibold text-white rounded-sm transition-colors ${
                    pendingConfirm.tone === "danger"
                      ? "bg-[#ef4444] hover:bg-red-600"
                      : "bg-emerald-600 hover:bg-emerald-500"
                  }`}
                >
                  {pendingConfirm.confirmLabel || "Confirm"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </FeedbackContext.Provider>
  );
};
