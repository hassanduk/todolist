export function toISODate(date) {
  const normalized = new Date(date);
  normalized.setMinutes(normalized.getMinutes() - normalized.getTimezoneOffset());
  return normalized.toISOString().slice(0, 10);
}

export function todayISO() {
  return toISODate(new Date());
}

export function monthISO(isoDate) {
  return isoDate.slice(0, 7);
}

export function addDays(isoDate, amount) {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return toISODate(date);
}

export function formatLongDate(isoDate) {
  return new Intl.DateTimeFormat('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${isoDate}T12:00:00`));
}

export function formatMonth(isoMonth) {
  return new Intl.DateTimeFormat('es-CL', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${isoMonth}-01T12:00:00`));
}

export function addMonths(isoMonth, amount) {
  const date = new Date(`${isoMonth}-01T12:00:00`);
  date.setMonth(date.getMonth() + amount);
  return toISODate(date).slice(0, 7);
}
