import { Check, ChevronDown, ChevronUp, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';

export default function SubtaskList({
  todo,
  onAdd,
  onToggle,
  onUpdate,
  onDelete,
  onMove,
}) {
  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const submitNew = (event) => {
    event.preventDefault();
    if (!newTitle.trim()) {
      return;
    }
    onAdd(todo.id, newTitle.trim());
    setNewTitle('');
  };

  const startEdit = (subtask) => {
    setEditingId(subtask.id);
    setEditingTitle(subtask.title);
  };

  const saveEdit = (subtask) => {
    if (!editingTitle.trim()) {
      return;
    }
    onUpdate(subtask, editingTitle.trim());
    setEditingId(null);
  };

  return (
    <div className="mt-4 border-t border-white/10 pt-4">
      <form className="mb-3 flex gap-2" onSubmit={submitNew}>
        <input
          className="focus-ring min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500"
          placeholder="Agregar subtarea"
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
        />
        <button
          className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
          title="Agregar subtarea"
          type="submit"
        >
          <Plus size={18} />
        </button>
      </form>

      <div className="space-y-2">
        {todo.subtasks.length === 0 && (
          <p className="rounded-lg bg-zinc-950/60 p-3 text-sm text-zinc-400">Aún no hay subtareas.</p>
        )}
        {todo.subtasks.map((subtask, index) => {
          const isEditing = editingId === subtask.id;
          return (
            <div
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-950/50 p-2 transition hover:border-white/20"
              key={subtask.id}
            >
              <button
                className={`focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition ${
                  subtask.is_completed
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : 'border-zinc-600 text-zinc-400 hover:bg-zinc-800'
                }`}
                onClick={() => onToggle(subtask)}
                title="Marcar subtarea"
                type="button"
              >
                {subtask.is_completed && <Check size={16} />}
              </button>

              {isEditing ? (
                <input
                  className="focus-ring min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-800 px-2 py-1 text-sm text-zinc-100"
                  value={editingTitle}
                  onChange={(event) => setEditingTitle(event.target.value)}
                />
              ) : (
                <span className={`min-w-0 flex-1 text-sm ${subtask.is_completed ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                  {subtask.title}
                </span>
              )}

              <button
                className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-800 disabled:opacity-40"
                disabled={index === 0}
                onClick={() => onMove(todo.subtasks, index, -1)}
                title="Subir"
                type="button"
              >
                <ChevronUp size={16} />
              </button>
              <button
                className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-800 disabled:opacity-40"
                disabled={index === todo.subtasks.length - 1}
                onClick={() => onMove(todo.subtasks, index, 1)}
                title="Bajar"
                type="button"
              >
                <ChevronDown size={16} />
              </button>

              {isEditing ? (
                <>
                  <button
                    className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-emerald-300 hover:bg-emerald-500/10"
                    onClick={() => saveEdit(subtask)}
                    title="Guardar"
                    type="button"
                  >
                    <Save size={16} />
                  </button>
                  <button
                    className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-800"
                    onClick={() => setEditingId(null)}
                    title="Cancelar"
                    type="button"
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <button
                  className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-800"
                  onClick={() => startEdit(subtask)}
                  title="Editar"
                  type="button"
                >
                  <Edit3 size={16} />
                </button>
              )}

              <button
                className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-rose-300 hover:bg-rose-500/10"
                onClick={() => onDelete(subtask)}
                title="Eliminar"
                type="button"
              >
                <Trash2 size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
