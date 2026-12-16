import { useEffect, useRef } from "react";
import { STATUS } from "../lib/format";
import Icon from "./Icon";

export function Spinner({ className = "" }) {
  return (
    <span
      className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function PageLoader({ text = "Loading…" }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted">
      <Spinner className="h-8 w-8 text-amber" />
      <p>{text}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center gap-4 p-8 text-center">
      <p className="text-lg">😕 {message || "Something went wrong."}</p>
      {onRetry && (
        <button className="btn btn-outline" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon = "folder", title, text, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 border-dashed p-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-amber/30 bg-amber/5 text-amber">
        <Icon name={icon} size={26} />
      </span>
      <h3 className="font-display text-xl font-bold">{title}</h3>
      {text && <p className="max-w-sm text-muted">{text}</p>}
      {action}
    </div>
  );
}

export function StatusBadge({ status, published = true }) {
  if (!published)
    return (
      <span className="inline-flex items-center rounded-full border border-line-light px-2.5 py-0.5 text-xs font-semibold text-muted">
        Draft
      </span>
    );
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${s?.badge || ""}`}>
      {s?.label || status}
    </span>
  );
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border transition disabled:opacity-50 ${
        checked ? "border-amber bg-amber" : "border-line-light bg-navy"
      }`}
    >
      <span
        className={`inline-block h-6 w-6 rounded-full shadow transition-transform ${
          checked ? "translate-x-7 bg-ink" : "translate-x-1 bg-line-light"
        }`}
      />
    </button>
  );
}

export function ProgressBar({ value }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-navy">
      <div className="h-full rounded-full bg-amber transition-[width]" style={{ width: `${value}%` }} />
    </div>
  );
}

/** Simple accessible modal dialog. */
export function Modal({ open, onClose, children, labelledBy }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(92vw,440px)] rounded-2xl border border-line bg-card p-0 text-white shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      {open && <div className="p-6">{children}</div>}
    </dialog>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = "Yes", cancelLabel = "Cancel", danger, busy, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} labelledBy="confirm-title">
      <h2 id="confirm-title" className="font-display text-2xl font-bold">
        {title}
      </h2>
      {message && <p className="mt-2 text-muted">{message}</p>}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button className="btn btn-outline" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          className={`btn ${danger ? "bg-red-500 text-white hover:bg-red-400" : "btn-primary"}`}
          onClick={onConfirm}
          disabled={busy}
          autoFocus
        >
          {busy && <Spinner />} {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div>
      {label && (
        <label className="label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {error ? <p className="error">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}
