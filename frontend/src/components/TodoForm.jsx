import { X } from 'lucide-react';
import { useEffect, useState } from 'react';

const emptyForm = {
  title: '',
  description: '',
  task_date: '',
  status: 'pending',
  priority: 'medium',
};

export default function TodoForm({ open, selectedDate, todo, onClose, onSubmit }) {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setForm(todo ? {
      title: todo.title,
      description: todo.description || '',
      task_date: todo.task_date,
      status: todo.status,
      priority: todo.priority,
    } : { ...emptyForm, task_date: selectedDate });
  }, [todo, selectedDate, open]);

  if (!open) {
    return null;
  }

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/60">
      <form
        className="h-full w-full max-w-lg overflow-y-auto border-l border-white/10 bg-zinc-950 p-5 shadow-2xl sm:p-6"
        onSubmit={handleSubmit}
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-emerald-300">{todo ? 'Editar tarea' : 'Nueva tarea'}</p>
            <h2 className="text-2xl font-bold text-zinc-50">{todo ? todo.title : 'Crear tarea'}</h2>
          </div>
          <button
            className="focus-ring grid h-10 w-10 place-items-center rounded-lg border border-white/10 text-zinc-300 hover:bg-zinc-800"
            onClick={onClose}
            title="Cerrar"
            type="button"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-zinc-300">Título</span>
            <input
              className="focus-ring w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-zinc-100"
              required
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-zinc-300">Descripción</span>
            <textarea
              className="focus-ring min-h-28 w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-zinc-100"
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-zinc-300">Fecha</span>
              <input
                className="focus-ring w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-zinc-100"
                required
                type="date"
                value={form.task_date}
                onChange={(event) => updateField('task_date', event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-zinc-300">Estado</span>
              <select
                className="focus-ring w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-zinc-100"
                value={form.status}
                onChange={(event) => updateField('status', event.target.value)}
              >
                <option value="pending">Pendiente</option>
                <option value="in_progress">En progreso</option>
                <option value="completed">Completada</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-zinc-300">Prioridad</span>
              <select
                className="focus-ring w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-zinc-100"
                value={form.priority}
                onChange={(event) => updateField('priority', event.target.value)}
              >
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-2">
          <button
            className="focus-ring rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
            onClick={onClose}
            type="button"
          >
            Cancelar
          </button>
          <button
            className="focus-ring rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            type="submit"
          >
            Guardar tarea
          </button>
        </div>
      </form>
    </div>
  );
}
