const dateFmt = new Intl.DateTimeFormat('es', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const weekdayFmt = new Intl.DateTimeFormat('es', { weekday: 'short', timeZone: 'UTC' });

export function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : dateFmt.format(d).replace('.', '');
}

export function fmtWeekday(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? '' : weekdayFmt.format(d).replace('.', '');
}

export const fmtTime = (t) => (t ?? '').slice(0, 5);

export function fmtDuration(min) {
  if (!min) return '';
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

export function fmtMoney(amount, currency) {
  const n = Number(amount);
  if (Number.isNaN(n)) return `${amount ?? ''} ${currency ?? ''}`.trim();
  return new Intl.NumberFormat('es', { style: 'currency', currency: currency || 'USD' }).format(n);
}
