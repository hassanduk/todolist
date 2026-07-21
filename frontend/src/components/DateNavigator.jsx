import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, formatLongDate, todayISO } from '../utils/date';

export default function DateNavigator({ selectedDate, onChange }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium text-zinc-400">Fecha seleccionada</p>
        <p className="text-lg font-semibold capitalize text-zinc-50">{formatLongDate(selectedDate)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-zinc-800 text-zinc-200 transition hover:bg-zinc-700"
          onClick={() => onChange(addDays(selectedDate, -1))}
          title="Día anterior"
          type="button"
        >
          <ChevronLeft size={18} />
        </button>
        <label className="flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-zinc-800 px-3 text-zinc-200 focus-within:ring-2 focus-within:ring-emerald-400">
          <CalendarDays size={18} />
          <input
            className="bg-transparent text-sm outline-none"
            type="date"
            value={selectedDate}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
        <button
          className="focus-ring h-10 rounded-lg border border-white/10 bg-zinc-800 px-4 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700"
          onClick={() => onChange(todayISO())}
          type="button"
        >
          Hoy
        </button>
        <button
          className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-zinc-800 text-zinc-200 transition hover:bg-zinc-700"
          onClick={() => onChange(addDays(selectedDate, 1))}
          title="Día siguiente"
          type="button"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}
