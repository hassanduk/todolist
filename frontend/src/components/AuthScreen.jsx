import { LogIn, UserPlus } from 'lucide-react';
import { useState } from 'react';

export default function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register';

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await onLogin({
        mode,
        payload: isRegister
          ? form
          : { email: form.email, password: form.password },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#111315] px-4 py-8">
      <section className="w-full max-w-md rounded-lg border border-white/10 bg-zinc-900 p-5 shadow-soft">
        <div className="mb-5 flex items-center gap-3">
          <img
            alt="TaskJoy"
            className="h-11 w-11 shrink-0 rounded-lg object-cover"
            src="/branding/title.png"
          />
          <div>
            <h1 className="text-xl font-bold text-zinc-50">TaskJoy</h1>
            <p className="text-sm text-zinc-400">Acceso personal a tus tareas</p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-lg border border-white/10 bg-zinc-950 p-1">
          <button
            className={`focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold ${!isRegister ? 'bg-emerald-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'}`}
            onClick={() => setMode('login')}
            type="button"
          >
            <LogIn size={17} />
            Ingresar
          </button>
          <button
            className={`focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold ${isRegister ? 'bg-emerald-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'}`}
            onClick={() => setMode('register')}
            type="button"
          >
            <UserPlus size={17} />
            Registro
          </button>
        </div>

        <form className="space-y-4" onSubmit={submit}>
          {isRegister && (
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-zinc-300">Nombre</span>
              <input
                className="focus-ring h-11 w-full rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
                onChange={(event) => updateField('name', event.target.value)}
                required
                type="text"
                value={form.name}
              />
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-zinc-300">Email</span>
            <input
              className="focus-ring h-11 w-full rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
              onChange={(event) => updateField('email', event.target.value)}
              required
              type="email"
              value={form.email}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-zinc-300">Contraseña</span>
            <input
              className="focus-ring h-11 w-full rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
              minLength={6}
              onChange={(event) => updateField('password', event.target.value)}
              required
              type="password"
              value={form.password}
            />
          </label>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-sm font-medium text-rose-200">
              {error}
            </div>
          )}

          <button
            className="focus-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={loading}
            type="submit"
          >
            {isRegister ? <UserPlus size={17} /> : <LogIn size={17} />}
            {loading ? 'Procesando...' : isRegister ? 'Crear cuenta' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  );
}
