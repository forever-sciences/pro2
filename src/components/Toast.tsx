"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastTone = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  push: (toast: { title: string; description?: string; tone?: ToastTone }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<ToastTone, { icon: ReactNode; ring: string }> = {
  success: { icon: <CheckCircle2 size={16} className="text-ok" />, ring: "border-ok/25" },
  error: { icon: <XCircle size={16} className="text-bad" />, ring: "border-bad/25" },
  warning: { icon: <AlertTriangle size={16} className="text-warn" />, ring: "border-warn/25" },
  info: { icon: <Info size={16} className="text-accent" />, ring: "border-accent/25" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback<ToastContextValue["push"]>(
    ({ title, description, tone = "info" }) => {
      const id = ++idRef.current;
      setItems((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      setTimeout(() => remove(id), 4200);
    },
    [remove],
  );

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[min(360px,calc(100vw-2.5rem))] flex-col gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex animate-fade-in items-start gap-2.5 rounded-lg border bg-[#0d151f]/95 px-3.5 py-3 shadow-xl backdrop-blur ${toneStyles[item.tone].ring}`}
          >
            <div className="mt-0.5 shrink-0">{toneStyles[item.tone].icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-ink">{item.title}</p>
              {item.description ? (
                <p className="mt-0.5 break-words text-[11.5px] text-muted">
                  {item.description}
                </p>
              ) : null}
            </div>
            <button
              onClick={() => remove(item.id)}
              className="rounded p-0.5 text-muted hover:text-ink"
              aria-label="关闭提示"
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast 必须在 ToastProvider 内使用");
  return ctx;
}
