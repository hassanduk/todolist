import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { addMonths, formatMonth, monthISO, todayISO } from '../utils/date';

const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function progressClass(progress, hasTasks) {
  if (!hasTasks) {
    return 'border-white/10 bg-zinc-950/60 text-zinc-500';
  }

  if (progress >= 100) {
    return 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100';
  }

  if (progress >= 70) {
    return 'border-cyan-400/40 bg-cyan-500/15 text-cyan-100';
  }

  if (progress >= 35) {
    return 'border-amber-400/40 bg-amber-500/15 text-amber-100';
  }

  return 'border-rose-400/40 bg-rose-500/15 text-rose-100';
}

export default function CompletionCalendar({ selectedDate, onSelectDate }) {
  const [month, setMonth] = useState(monthISO(selectedDate));
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const calendarDays = useMemo(() => {
    if (days.length === 0) {
      return [];
    }

    const firstWeekday = days[0].weekday;
    return [
      ...Array.from({ length: firstWeekday - 1 }, (_, index) => ({ type: 'empty', key: `empty-${index}` })),
      ...days.map((day) => ({ type: 'day', key: day.date, ...day })),
    ];
  }, [days]);

  useEffect(() => {
    setMonth(monthISO(selectedDate));
  }, [selectedDate]);

  useEffect(() => {
    let ignore = false;

    async function loadCalendar() {
      setLoading(true);
      setError('');
      try {
        const data = await api.getCalendar({ month });
        if (!ignore) {
          setDays(data.days);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadCalendar();

    return () => {
      ignore = true;
    };
  }, [month]);

  return (
    <section className="rounded-lg border border-white/10 bg-zinc-900 p-4 shadow-soft">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-400">Calendario de cumplimiento</p>
          <h2 className="text-2xl font-bold capitalize text-zinc-50">{formatMonth(month)}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="focus-ring grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            onClick={() => setMonth((current) => addMonths(current, -1))}
            title="Mes anterior"
            type="button"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="focus-ring inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-700"
            onClick={() => setMonth(monthISO(todayISO()))}
            type="button"
          >
            <CalendarDays size={17} />
            Mes actual
          </button>
          <button
            className="focus-ring grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            onClick={() => setMonth((current) => addMonths(current, 1))}
            title="Mes siguiente"
            type="button"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-sm font-medium text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((day) => (
          <div key={day} className="px-0.5 text-center text-[11px] font-bold uppercase text-zinc-500 sm:px-1 sm:text-xs">
            {day}
          </div>
        ))}

        {calendarDays.map((item) => {
          if (item.type === 'empty') {
            return <div key={item.key} className="min-h-20 rounded-lg border border-transparent sm:min-h-24" />;
          }

          const progress = item.summary.day_progress_percentage || 0;
          const totalTasks = item.summary.total_tasks || 0;
          const isSelected = item.date === selectedDate;
          const hasTasks = totalTasks > 0;

          return (
            <button
              key={item.key}
              className={`focus-ring min-h-20 rounded-lg border p-1.5 text-left transition hover:-translate-y-0.5 hover:border-emerald-300/50 sm:min-h-24 sm:p-2 ${progressClass(progress, hasTasks)} ${isSelected ? 'ring-2 ring-emerald-400' : ''}`}
              onClick={() => onSelectDate(item.date)}
              type="button"
            >
              <span className="block text-sm font-bold">{item.day}</span>
              <span className="mt-2 block text-xl font-black leading-none sm:text-2xl">{progress}%</span>
              <span className="mt-2 block text-[11px] font-semibold text-zinc-400 sm:text-xs">
                {totalTasks} tarea{totalTasks === 1 ? '' : 's'}
              </span>
            </button>
          );
        })}
      </div>

      {loading && (
        <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-zinc-400">
          <RefreshCw className="animate-spin" size={16} />
          Cargando calendario...
        </div>
      )}
    </section>
  );
}
