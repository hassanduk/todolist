import { LogOut, Settings, UserCircle } from 'lucide-react';

export default function Header({ user, onEditProfile, onLogout }) {
  return (
    <header className="border-b border-white/10 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <img
            alt="TaskJoy"
            className="h-12 w-40 shrink-0 object-cover object-center sm:w-48"
            src="/branding/header.png"
          />
          <div>
            <h1 className="sr-only">TaskJoy</h1>
            <p className="text-sm text-zinc-400">Tareas, subtareas y avance por fecha</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <UserCircle size={17} />
              <span className="truncate">{user.name}</span>
            </div>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>
          </div>
          <button
            className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 text-zinc-200 hover:bg-zinc-800"
            onClick={onEditProfile}
            title="Editar usuario"
            type="button"
          >
            <Settings size={18} />
          </button>
          <button
            className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 text-zinc-200 hover:bg-zinc-800"
            onClick={onLogout}
            title="Cerrar sesión"
            type="button"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
