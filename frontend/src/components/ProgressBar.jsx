export default function ProgressBar({ value, size = 'md' }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  const height = size === 'sm' ? 'h-2' : 'h-3';

  return (
    <div className={`w-full overflow-hidden rounded-full bg-zinc-800 ${height}`}>
      <div
        className="h-full rounded-full bg-emerald-500 transition-all duration-500 ease-out"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}
