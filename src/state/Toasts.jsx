import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check } from 'lucide-react';

const ToastContext = createContext(null);
const VISIBLE_MS = 2200;
const VISIBLE_WITH_ACTION_MS = 5000;
const EXIT_MS = 180;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((list) => list.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)));
    setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), EXIT_MS);
  }, []);

  const show = useCallback(
    (message, { tone = 'success', action = null } = {}) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((list) => [...list.slice(-2), { id, message, tone, action, leaving: false }]);
      timers.current.set(id, setTimeout(() => dismiss(id), action ? VISIBLE_WITH_ACTION_MS : VISIBLE_MS));
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            toast={toast}
            onAction={() => {
              toast.action.onClick();
              clearTimeout(timers.current.get(toast.id));
              dismiss(toast.id);
            }}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function Toast({ toast, onAction }) {
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const visible = entered && !toast.leaving;
  const Icon = toast.tone === 'error' ? AlertCircle : Check;

  return (
    <div
      className={`flex items-center gap-2.5 rounded-lg border border-line-strong bg-elevated py-2 pl-3 pr-4 text-[13px] font-medium text-fg shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)] transition-all duration-200 ease-out ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
      }`}
    >
      <Icon size={15} strokeWidth={2.25} className={toast.tone === 'error' ? 'text-danger' : 'text-accent'} aria-hidden />
      {toast.message}
      {toast.action && (
        <button
          type="button"
          onClick={onAction}
          className="pointer-events-auto -my-1 ml-1 rounded-md px-2 py-1 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/10"
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>.');
  return context;
}
