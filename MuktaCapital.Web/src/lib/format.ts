const hasTimeZone = (iso: string): boolean => /(Z|[+-]\d{2}:\d{2})$/.test(iso);

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
});

export const formatDateTime = (iso: string): string => {
  const normalized = hasTimeZone(iso) ? iso : `${iso}Z`;
  return dateTimeFormatter.format(new Date(normalized));
};