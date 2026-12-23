
const hasTimeZone = (iso: string): boolean =>
  /(Z|[+-]\d{2}:\d{2})$/i.test(iso);

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
});

export const formatDateTime = (iso?: string | null): string => {
  if (!iso || !iso.trim()) return '-';

  const normalized = hasTimeZone(iso) ? iso : `${iso}Z`;
  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) return '-';

  return dateTimeFormatter.format(date);
};
