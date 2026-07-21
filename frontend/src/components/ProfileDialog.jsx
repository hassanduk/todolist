import { KeyRound, Save, UserCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const emptyPasswords = {
  current_password: '',
  new_password: '',
  confirm_password: '',
};

export default function ProfileDialog({ open, user, onClose, onSubmit }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    ...emptyPasswords,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        ...emptyPasswords,
      });
      setError('');
    }
  }, [open, user]);

  if (!open) {
    return null;
  }

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-4 py-6">
      <section className="w-full max-w-lg rounded-lg border border-white/10 bg-zinc-900 p-5 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-600 text-white">
              <UserCircle size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-50">Mi usuario</h2>
              <p className="text-sm text-zinc-400">Datos de acceso de la cuenta</p>
            </div>
          </div>
          <button
            className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-zinc-300 hover:bg-zinc-800"
            onClick={onClose}
            title="Cerrar"
            type="button"
          >
            <X size={18} />
          </button>
        </div>

        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>

          <div className="rounded-lg border border-white/10 bg-zinc-950/70 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-zinc-100">
              <KeyRound size={17} />
              Cambiar contraseña
            </div>
            <div className="grid gap-3">
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-zinc-300">Contraseña actual</span>
                <input
                  className="focus-ring h-11 w-full rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
                  onChange={(event) => updateField('current_password', event.target.value)}
                  type="password"
                  value={form.current_password}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-zinc-300">Nueva contraseña</span>
                  <input
                    className="focus-ring h-11 w-full rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
                    minLength={6}
                    onChange={(event) => updateField('new_password', event.target.value)}
                    type="password"
                    value={form.new_password}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-zinc-300">Confirmar contraseña</span>
                  <input
                    className="focus-ring h-11 w-full rounded-lg border border-white/10 bg-zinc-800 px-3 text-sm text-zinc-100"
                    minLength={6}
                    onChange={(event) => updateField('confirm_password', event.target.value)}
                    type="password"
                    value={form.confirm_password}
                  />
                </label>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-sm font-medium text-rose-200">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              className="focus-ring h-10 rounded-lg border border-white/10 px-4 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
              onClick={onClose}
              type="button"
            >
              Cancelar
            </button>
            <button
              className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={saving}
              type="submit"
            >
              <Save size={17} />
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
