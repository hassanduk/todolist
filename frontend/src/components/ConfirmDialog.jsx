import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ open, title, message, onCancel, onConfirm }) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-lg border border-white/10 bg-zinc-950 p-5 shadow-2xl">
        <div className="mb-4 flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-rose-500/10 text-rose-300">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-50">{title}</h2>
            <p className="mt-1 text-sm text-zinc-400">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            className="focus-ring rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
            onClick={onCancel}
            type="button"
          >
            Cancelar
          </button>
          <button
            className="focus-ring rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            onClick={onConfirm}
            type="button"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}
