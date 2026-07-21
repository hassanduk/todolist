import { CheckCircle2, ClipboardList, ListTodo, Target } from 'lucide-react';
import ProgressBar from './ProgressBar';

const summaryItems = [
  ['total_tasks', 'Total tareas', ClipboardList],
  ['completed_tasks', 'Completadas', CheckCircle2],
  ['pending_tasks', 'Pendientes', ListTodo],
  ['subtasks', 'Subtareas', Target],
];

export default function DailySummary({ summary }) {
  const subtasksText = `${summary.completed_subtasks || 0}/${summary.total_subtasks || 0}`;

  return (
    <section className="rounded-lg border border-white/10 bg-zinc-900 p-5 shadow-soft">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-400">Avance del día</p>
          <p className="text-4xl font-bold text-zinc-50">{summary.day_progress_percentage || 0}%</p>
        </div>
        <div className="w-full sm:max-w-xs">
          <ProgressBar value={summary.day_progress_percentage || 0} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {summaryItems.map(([key, label, Icon]) => (
          <div key={key} className="rounded-lg border border-white/10 bg-zinc-950/60 p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-300">
              <Icon size={18} />
            </div>
            <p className="text-sm text-zinc-400">{label}</p>
            <p className="text-2xl font-bold text-zinc-50">
              {key === 'subtasks' ? subtasksText : summary[key] || 0}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
