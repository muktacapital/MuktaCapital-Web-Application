import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Textarea } from '../../../design-system';

interface EnterBusinessModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  onClose: () => void;
  /** Fail ho to throw karo: modal khula rahega */
  onConfirm: (reason: string) => Promise<void>;
}

const MIN_REASON_LENGTH = 5;

export default function EnterBusinessModal({
  title,
  description,
  confirmLabel = 'Continue',
  onClose,
  onConfirm,
}: EnterBusinessModalProps) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const trimmed = reason.trim();
  const isValid = trimmed.length >= MIN_REASON_LENGTH;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValid || submitting) return;

    setSubmitting(true);
    try {
      await onConfirm(trimmed);
    } catch {
      // Error ka toast axios dikha chuka hai
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60"
        onClick={submitting ? undefined : onClose}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="enter-business-title"
        className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 id="enter-business-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>

        <label htmlFor="reason" className="mb-1.5 mt-4 block text-sm font-medium text-slate-700 dark:text-slate-300" id="lblEnterBusinessModal72">
          Reason
        </label>
        <Textarea id="reason"
          autoFocus
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="e.g. Support ticket #123: trader cannot see orders"
          className="block w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">At least {MIN_REASON_LENGTH} characters.</p>

        <div className="mt-6 flex justify-end gap-3">
          <Button id="btnCancelSupportSession" variant="outline"
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </Button>
          <Button id="btnStartSupportSession"
            type="submit"
            disabled={!isValid || submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
            {confirmLabel}
          </Button>
        </div>
      </form>
    </div>
  );
}
