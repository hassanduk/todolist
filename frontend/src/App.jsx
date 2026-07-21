import { CalendarDays, ListTodo, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import ConfirmDialog from './components/ConfirmDialog';
import CompletionCalendar from './components/CompletionCalendar';
import DailySummary from './components/DailySummary';
import DateNavigator from './components/DateNavigator';
import Header from './components/Header';
import ProfileDialog from './components/ProfileDialog';
import TodoCard from './components/TodoCard';
import TodoForm from './components/TodoForm';
import { api } from './services/api';
import { launchTaskConfetti } from './utils/confetti';
import { todayISO } from './utils/date';

const emptySummary = {
  total_tasks: 0,
  completed_tasks: 0,
  pending_tasks: 0,
  day_progress_percentage: 0,
  completed_subtasks: 0,
  total_subtasks: 0,
};

export default function App() {
  const shouldCarryPendingOnInitialLoad = useRef(true);
  const [activeView, setActiveView] = useState('daily');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [filters, setFilters] = useState({ status: 'all', priority: 'all' });
  const [todos, setTodos] = useState([]);
  const [summary, setSummary] = useState(emptySummary);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [formState, setFormState] = useState({ open: false, todo: null });
  const [profileOpen, setProfileOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadTodos = useCallback(async ({ keepScroll = false } = {}) => {
    if (!user) {
      return;
    }

    const scrollTop = keepScroll ? window.scrollY : null;
    setLoading(true);
    setError('');
    try {
      const carryPending = shouldCarryPendingOnInitialLoad.current && selectedDate === todayISO();
      shouldCarryPendingOnInitialLoad.current = false;
      const data = await api.getTodos({ date: selectedDate, ...filters, carryPending });
      setTodos(data.todos);
      setSummary(data.summary);
      if (scrollTop !== null) {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: scrollTop, left: 0, behavior: 'auto' });
        });
      }
    } catch (err) {
      if (err.message === 'Debes iniciar sesión.') {
        setUser(null);
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, selectedDate, user]);

  useEffect(() => {
    async function loadSession() {
      try {
        const data = await api.me();
        setUser(data.user);
      } catch {
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    }

    loadSession();
  }, []);

  useEffect(() => {
    if (user) {
      loadTodos();
    }
  }, [loadTodos]);

  const handleAuth = async ({ mode, payload }) => {
    const data = mode === 'register'
      ? await api.register(payload)
      : await api.login(payload);
    shouldCarryPendingOnInitialLoad.current = true;
    setUser(data.user);
    setError('');
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setTodos([]);
      setSummary(emptySummary);
      shouldCarryPendingOnInitialLoad.current = true;
    }
  };

  const updateProfile = async (payload) => {
    const data = await api.updateProfile(payload);
    setUser(data.user);
    setToast('Usuario actualizado');
    window.setTimeout(() => setToast(''), 2600);
  };

  const celebrateIfNeeded = (beforeProgress, updatedTodo) => {
    if (beforeProgress < 100 && updatedTodo?.progress_percentage === 100) {
      launchTaskConfetti();
      setToast('¡Tarea completada!');
      window.setTimeout(() => setToast(''), 2600);
    }
  };

  const refreshAfter = async (action, beforeProgress = 0) => {
    const updatedTodo = await action();
    celebrateIfNeeded(beforeProgress, updatedTodo);
    await loadTodos({ keepScroll: true });
  };

  const saveTodo = async (payload) => {
    const beforeProgress = formState.todo?.progress_percentage || 0;
    try {
      await refreshAfter(
        () => formState.todo
          ? api.updateTodo(formState.todo.id, payload)
          : api.createTodo(payload),
        beforeProgress,
      );
      setFormState({ open: false, todo: null });
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTodo = async () => {
    try {
      await api.deleteTodo(deleteTarget.id);
      setDeleteTarget(null);
      await loadTodos({ keepScroll: true });
    } catch (err) {
      setError(err.message);
    }
  };

  const completeTodo = async (todo) => {
    try {
      await refreshAfter(() => api.completeTodo(todo.id), todo.progress_percentage);
    } catch (err) {
      setError(err.message);
    }
  };

  const updateStatus = async (todo, status) => {
    try {
      await refreshAfter(
        () => api.updateTodo(todo.id, {
          title: todo.title,
          description: todo.description || '',
          task_date: todo.task_date,
          priority: todo.priority,
          status,
        }),
        todo.progress_percentage,
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const subtaskHandlers = {
    onAdd: async (todoId, title) => {
      const todo = todos.find((item) => item.id === todoId);
      try {
        await refreshAfter(() => api.createSubtask({ todo_id: todoId, title }), todo?.progress_percentage || 0);
      } catch (err) {
        setError(err.message);
      }
    },
    onToggle: async (subtask) => {
      const todo = todos.find((item) => item.id === subtask.todo_id);
      try {
        await refreshAfter(() => api.toggleSubtask(subtask.id), todo?.progress_percentage || 0);
      } catch (err) {
        setError(err.message);
      }
    },
    onUpdate: async (subtask, title) => {
      try {
        await api.updateSubtask(subtask.id, { title, sort_order: subtask.sort_order });
        await loadTodos({ keepScroll: true });
      } catch (err) {
        setError(err.message);
      }
    },
    onDelete: async (subtask) => {
      try {
        await api.deleteSubtask(subtask.id);
        await loadTodos({ keepScroll: true });
      } catch (err) {
        setError(err.message);
      }
    },
    onMove: async (subtasks, index, direction) => {
      const current = subtasks[index];
      const target = subtasks[index + direction];
      if (!current || !target) {
        return;
      }

      try {
        await api.moveSubtask(current.id, target.sort_order);
        await api.moveSubtask(target.id, current.sort_order);
        await loadTodos({ keepScroll: true });
      } catch (err) {
        setError(err.message);
      }
    },
  };

  const openDateDetail = (date) => {
    setSelectedDate(date);
    setActiveView('daily');
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  };

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#111315] px-4 text-zinc-400">
        Cargando sesión...
      </main>
    );
  }

  if (!user) {
    return <AuthScreen onLogin={handleAuth} />;
  }

  return (
    <div className="min-h-screen bg-[#111315]">
      <Header user={user} onEditProfile={() => setProfileOpen(true)} onLogout={logout} />
      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6">
        <section className="flex rounded-lg border border-white/10 bg-zinc-900 p-1 shadow-soft">
          <button
            className={`focus-ring inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold sm:flex-none ${activeView === 'daily' ? 'bg-emerald-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'}`}
            onClick={() => setActiveView('daily')}
            type="button"
          >
            <ListTodo size={17} />
            Detalle diario
          </button>
          <button
            className={`focus-ring inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold sm:flex-none ${activeView === 'calendar' ? 'bg-emerald-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'}`}
            onClick={() => setActiveView('calendar')}
            type="button"
          >
            <CalendarDays size={17} />
            Calendario
          </button>
        </section>

        {activeView === 'calendar' ? (
          <CompletionCalendar selectedDate={selectedDate} onSelectDate={openDateDetail} />
        ) : (
          <>
            <DateNavigator selectedDate={selectedDate} onChange={setSelectedDate} />
            <DailySummary summary={summary} />

            <section className="flex flex-col gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4 shadow-soft lg:flex-row lg:items-center lg:justify-between">
              <div className="grid gap-3 sm:grid-cols-2 lg:w-auto">
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-zinc-300">Estado</span>
                  <select
                    className="focus-ring h-10 w-full rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
                    value={filters.status}
                    onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
                  >
                    <option value="all">Todos</option>
                    <option value="pending">Pendiente</option>
                    <option value="in_progress">En progreso</option>
                    <option value="completed">Completada</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-zinc-300">Prioridad</span>
                  <select
                    className="focus-ring h-10 w-full rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
                    value={filters.priority}
                    onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value }))}
                  >
                    <option value="all">Todas</option>
                    <option value="low">Baja</option>
                    <option value="medium">Media</option>
                    <option value="high">Alta</option>
                  </select>
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  className="focus-ring inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-4 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
                  onClick={loadTodos}
                  type="button"
                >
                  <RefreshCw size={17} />
                  Recargar
                </button>
                <button
                  className="focus-ring inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                  onClick={() => setFormState({ open: true, todo: null })}
                  type="button"
                >
                  <Plus size={17} />
                  Nueva tarea
                </button>
              </div>
            </section>

            {toast && (
              <div className="fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-lg bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 shadow-2xl">
                {toast}
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-4 text-sm font-medium text-rose-200">
                {error}
              </div>
            )}

            {loading ? (
              <div className="rounded-lg border border-white/10 bg-zinc-900 p-8 text-center text-zinc-400 shadow-soft">
                Cargando tareas...
              </div>
            ) : todos.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-700 bg-zinc-900 p-8 text-center shadow-soft">
                <p className="text-lg font-bold text-zinc-50">No hay tareas para esta fecha.</p>
                <p className="mt-1 text-sm text-zinc-400">Crea una tarea principal para empezar a medir avance.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {todos.map((todo) => (
                  <TodoCard
                    key={todo.id}
                    todo={todo}
                    onEdit={(item) => setFormState({ open: true, todo: item })}
                    onDelete={setDeleteTarget}
                    onComplete={completeTodo}
                    onStatusChange={updateStatus}
                    subtaskHandlers={subtaskHandlers}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <TodoForm
        open={formState.open}
        selectedDate={selectedDate}
        todo={formState.todo}
        onClose={() => setFormState({ open: false, todo: null })}
        onSubmit={saveTodo}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar tarea"
        message={`Se eliminará "${deleteTarget?.title || ''}" junto con sus subtareas.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteTodo}
      />
      <ProfileDialog
        open={profileOpen}
        user={user}
        onClose={() => setProfileOpen(false)}
        onSubmit={updateProfile}
      />
    </div>
  );
}
