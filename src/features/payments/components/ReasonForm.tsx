import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import clsx from "clsx";

/** Confirmación con motivo obligatorio: queda guardado en la auditoría. */
export default function ReasonForm(props: {
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  isPending: boolean;
  error?: string | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const { title, children, confirmLabel, danger, isPending, error, onConfirm, onCancel } = props;
  const [reason, setReason] = useState("");
  const inputId = useId();
  const valid = reason.trim().length >= 3;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid && !isPending) onConfirm(reason.trim());
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-panel-200 bg-panel-50 p-3">
      <div className="text-sm font-semibold text-gray-900">{title}</div>
      {children ? <div className="text-sm text-gray-700">{children}</div> : null}
      <div>
        <label htmlFor={inputId} className="text-xs font-medium text-gray-600">
          Motivo (obligatorio)
        </label>
        <textarea
          id={inputId}
          autoFocus
          rows={2}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1 w-full rounded-lg border border-panel-200 bg-white px-3 py-2 text-sm outline-none focus:border-panel-800"
        />
      </div>
      {error ? (
        <div role="alert" className="text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-lg border border-panel-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-panel-50 disabled:opacity-50"
        >
          Volver
        </button>
        <button
          type="submit"
          disabled={!valid || isPending}
          className={clsx(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50",
            danger ? "bg-red-600 hover:bg-red-700" : "bg-panel-800 hover:bg-panel-900",
          )}
        >
          {isPending ? <Loader2 size={12} className="animate-spin" /> : null}
          {confirmLabel}
        </button>
      </div>
    </form>
  );
}
