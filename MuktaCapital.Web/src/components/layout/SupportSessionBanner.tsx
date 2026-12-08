import { Eye, LogOut } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/useAuth';

const formatRemaining = (ms: number): string => {
  const totalSeconds = Math.max(Math.floor(ms / 1000), 0);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

export default function SupportSessionBanner() {
  // ⭐ Context se raw supportSession object (business.name, expiresAtUtc) aur endSupportSession lo
  const { supportSession, endSupportSession } = useAuth();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());

  const remaining = supportSession 
    ? new Date(supportSession.expiresAtUtc).getTime() - now 
    : 0;
  const exit = useCallback(async () => {
    const businessId = await endSupportSession();
    // AuthProvider endSupportSession businessId return karta hai
    navigate(businessId ? `/superadmin/businesses/${businessId}` : '/superadmin/businesses', {
      replace: true,
    });
  }, [endSupportSession, navigate]);

  // Timer har second update kare
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-expire: time khatam hone par apne aap exit
  useEffect(() => {
    if (supportSession && remaining <= 0) {
      void exit();
    }
  }, [supportSession, remaining, exit]);

  if (!supportSession) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-sm font-medium text-amber-950"
    >
      <span className="flex items-center gap-2">
        <Eye className="size-4" aria-hidden="true" />
        Viewing <strong>{supportSession.business.name}</strong> as Super Admin (read-only)
      </span>

      <span className="flex items-center gap-3">
        <span className="tabular-nums">Time left {formatRemaining(remaining)}</span>
        <button
          type="button"
          onClick={() => void exit()}
          className="inline-flex items-center gap-1.5 rounded-md bg-amber-950 px-3 py-1 text-amber-50 hover:bg-amber-900"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Exit
        </button>
      </span>
    </div>
  );
}
