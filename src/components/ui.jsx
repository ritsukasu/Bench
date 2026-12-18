import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyText } from '../lib/browser';
import { useToast } from '../state/Toasts';

const buttonVariants = {
  primary: 'bg-accent text-accent-fg hover:bg-accent/90 border border-transparent font-semibold',
  secondary: 'border border-line bg-surface text-fg hover:border-line-strong hover:bg-elevated',
  ghost: 'border border-transparent text-fg-secondary hover:bg-elevated hover:text-fg',
  danger: 'border border-danger/40 bg-danger/10 text-danger hover:bg-danger/15',
};

const buttonSizes = {
  sm: 'h-7 gap-1.5 rounded-md px-2.5 text-xs',
  md: 'h-8 gap-2 rounded-lg px-3 text-[13px]',
  lg: 'h-10 gap-2 rounded-lg px-4 text-sm',
};

export const Button = forwardRef(function Button({ variant = 'secondary', size = 'md', className = '', type = 'button', ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-40 ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`}
      {...props}
    />
  );
});

export const IconButton = forwardRef(function IconButton({ label, active = false, className = '', children, size = 'md', ...props }, ref) {
  const dimension = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-40 ${dimension} ${
        active ? 'border-accent/30 bg-accent/10 text-accent' : 'border-transparent text-fg-secondary hover:bg-elevated hover:text-fg'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export function Kbd({ children, className = '' }) {
  return <kbd className={`kbd ${className}`}>{children}</kbd>;
}

export function Segmented({ options, value, onChange, label, size = 'md' }) {
  const refs = useRef([]);
  const height = size === 'sm' ? 'h-7 text-xs' : 'h-8 text-[13px]';
  const onKeyDown = (event, index) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const last = options.length - 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : event.key === 'ArrowRight' ? (index === last ? 0 : index + 1) : index === 0 ? last : index - 1;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
      {options.map((option, index) => {
        const selected = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            ref={(element) => (refs.current[index] = element)}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 font-medium transition-colors duration-150 ease-out ${height} ${
              selected ? 'bg-elevated text-fg shadow-[inset_0_0_0_1px_var(--border-subtle)]' : 'text-fg-muted hover:text-fg'
            }`}
          >
            {Icon && <Icon size={14} aria-hidden />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({ checked, onChange, label, id }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 ease-out ${
        checked ? 'border-accent/40 bg-accent' : 'border-line-strong bg-elevated'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full shadow-sm transition-transform duration-150 ease-out ${
          checked ? 'translate-x-[18px] bg-accent-fg' : 'translate-x-[3px] bg-fg-secondary'
        }`}
      />
    </button>
  );
}

export function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-6 py-10 text-center">
      {Icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-fg-muted">
          <Icon size={20} aria-hidden />
        </div>
      )}
      <p className="text-sm font-semibold tracking-heading text-fg">{title}</p>
      {description && <p className="mt-1 max-w-xs text-[13px] leading-5 text-fg-muted">{description}</p>}
      {children && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  );
}

/** Two-step destructive action: first click arms, second click within 3s confirms. */
export function useArmedAction(action, timeout = 3000) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const handle = setTimeout(() => setArmed(false), timeout);
    return () => clearTimeout(handle);
  }, [armed, timeout]);
  const trigger = useCallback(() => {
    if (armed) {
      setArmed(false);
      action();
    } else setArmed(true);
  }, [armed, action]);
  return [armed, trigger, () => setArmed(false)];
}

export function useCopy() {
  const toast = useToast();
  const [copiedKey, setCopiedKey] = useState(null);
  useEffect(() => {
    if (!copiedKey) return undefined;
    const handle = setTimeout(() => setCopiedKey(null), 1400);
    return () => clearTimeout(handle);
  }, [copiedKey]);
  const copy = useCallback(
    async (text, { key = 'default', message = 'Copied to clipboard' } = {}) => {
      if (await copyText(text)) {
        setCopiedKey(key);
        toast(message);
      } else toast('Clipboard is blocked here — select and copy manually', { tone: 'error' });
    },
    [toast],
  );
  return { copy, copiedKey };
}

export function CopyButton({ text, label = 'Copy', message, variant = 'secondary', size = 'sm', showLabel = true, disabled }) {
  const { copy, copiedKey } = useCopy();
  const copied = copiedKey === 'default';
  const Icon = copied ? Check : Copy;
  if (!showLabel) {
    return (
      <IconButton label={copied ? 'Copied' : label} size={size} disabled={disabled} onClick={() => copy(text, { message })}>
        <Icon size={14} className={copied ? 'text-accent' : ''} aria-hidden />
      </IconButton>
    );
  }
  return (
    <Button variant={variant} size={size} disabled={disabled} onClick={() => copy(text, { message })}>
      <Icon size={13} className={copied && variant !== 'primary' ? 'text-accent' : ''} aria-hidden />
      <span className="min-w-[42px] text-left">{copied ? 'Copied' : label}</span>
    </Button>
  );
}

export function useMountTransition(open, duration = 180) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (open) {
      setMounted(true);
      const frame = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
      return () => cancelAnimationFrame(frame);
    }
    setVisible(false);
    const handle = setTimeout(() => setMounted(false), duration);
    return () => clearTimeout(handle);
  }, [open, duration]);
  return { mounted: open || mounted, visible };
}

export function PanelHeader({ title, children, leading }) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
      {leading}
      <h2 className="panel-title min-w-0 flex-1 truncate">{title}</h2>
      {children}
    </div>
  );
}

export function SearchField({ value, onChange, placeholder, inputRef, onKeyDown, label }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label ?? placeholder}</span>
      <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) {
            event.stopPropagation();
            onChange('');
          }
          onKeyDown?.(event);
        }}
        placeholder={placeholder}
        className="field h-8 pl-8 text-[13px] [&::-webkit-search-cancel-button]:hidden"
      />
    </label>
  );
}
