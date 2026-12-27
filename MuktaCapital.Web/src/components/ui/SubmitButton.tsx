import { LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

interface SubmitButtonProps {
  id?: string | null;
  loading: boolean;
  loadingText: string;
  children: ReactNode;
}

export default function SubmitButton({ id, loading, loadingText, children }: SubmitButtonProps) {
  return (
    <button
      id={id ?? undefined}
      type="submit"
      disabled={loading}
      className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
      {loading ? loadingText : children}
    </button>
  );
}
