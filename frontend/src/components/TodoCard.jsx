import { CheckCircle2, ChevronDown, ChevronUp, Clock3, Edit3, Trash2 } from 'lucide-react';
import { useState } from 'react';
import ProgressBar from './ProgressBar';
import SubtaskList from './SubtaskList';

const statusMeta = {
  pending: ['Pendiente', 'bg-amber-500/10 text-amber-200 border-amber-400/30'],
  in_progress: ['En progreso', 'bg-cyan-500/10 text-cyan-200 border-cyan-400/30'],
  completed: ['Completada', 'bg-emerald-500/10 text-emerald-200 border-emerald-400/30'],
};

const priorityMeta = {
  low: ['Baja', 'bg-zinc-700/50 text-zinc-200 border-zinc-600'],
  medium: ['Media', 'bg-violet-500/10 text-violet-200 border-violet-400/30'],
  high: ['Alta', 'bg-rose-500/10 text-rose-200 border-rose-400/30'],
};

export default function TodoCard({
  todo,
  onEdit,
  onDelete,
  onComplete,
  onStatusChange,
  subtaskHandlers,
}) {
  const [expanded, setExpanded] = useState(true);
  const [statusLabel, statusClass] = statusMeta[todo.status] || statusMeta.pending;
  const [priorityLabel, priorityClass] = priorityMeta[todo.priority] || priorityMeta.medium;
  const durationLabel = `${todo.duration_business_days || 1} día${todo.duration_business_days === 1 ? '' : 's'} hábil${todo.duration_business_days === 1 ? '' : 'es'}`;

  return (
    <article className="rounded-lg border border-white/10 bg-zinc-900 p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-white/20 hover:shadow-lg">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass}`}>{statusLabel}</span>
            <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${priorityClass}`}>{priorityLabel}</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-zinc-800/80 px-2.5 py-1 text-xs font-semibold text-zinc-300">
              <Clock3 size={13} />
              {durationLabel}
            </span>
          </div>
          <h3 className="break-words text-lg font-bold text-zinc-50">{todo.title}</h3>
          {todo.description && <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-400">{todo.description}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-emerald-300 hover:bg-emerald-500/10"
            onClick={() => onComplete(todo)}
            title="Completar tarea"
            type="button"
          >
            <CheckCircle2 size={18} />
          </button>
          <button
            className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-zinc-300 hover:bg-zinc-800"
            onClick={() => onEdit(todo)}
            title="Editar tarea"
            type="button"
          >
            <Edit3 size={18} />
          </button>
          <button
            className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-rose-300 hover:bg-rose-500/10"
            onClick={() => onDelete(todo)}
            title="Eliminar tarea"
            type="button"
          >
            <Trash2 size={18} />
          </button>
          <button
            className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-zinc-300 hover:bg-zinc-800"
            onClick={() => setExpanded((current) => !current)}
            title={expanded ? 'Ocultar subtareas' : 'Ver subtareas'}
            type="button"
          >
            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium text-zinc-400">
              Subtareas {todo.completed_subtasks}/{todo.total_subtasks}
            </span>
            <span className="font-bold text-zinc-50">{todo.progress_percentage}%</span>
          </div>
          <ProgressBar value={todo.progress_percentage} />
        </div>
        <select
          className="focus-ring h-10 rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
          value={todo.status}
          onChange={(event) => onStatusChange(todo, event.target.value)}
        >
          <option value="pending">Pendiente</option>
          <option value="in_progress">En progreso</option>
          <option value="completed">Completada</option>
        </select>
      </div>

      {expanded && <SubtaskList todo={todo} {...subtaskHandlers} />}
    </article>
  );
}
