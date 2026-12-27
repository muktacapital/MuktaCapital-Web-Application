/** Central UI sizing and semantic color tokens. */
export const tokens = {
  color: { brand: 'indigo', positive: 'emerald', negative: 'rose', warning: 'amber', neutral: 'slate' },
  typography: { body: 'text-sm', caption: 'text-xs', heading: 'text-2xl font-semibold', label: 'text-sm font-medium' },
  spacing: { page: 'p-4 sm:p-6', section: 'space-y-6', controlGap: 'gap-3' },
  size: { control: 'h-10', icon: 20 },
  radius: { control: 'rounded-lg', card: 'rounded-2xl' },
  border: 'border border-slate-200 dark:border-slate-800',
  surface: 'bg-white dark:bg-slate-900',
  focus: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950',
} as const;
