import { ArrowLeft, ChevronRight, Eye, LogOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROLES, getHomePath } from '../../lib/roles';
import { useAuth } from '../../store/useAuth';
import { Button } from '../ui/primitives';

const formatRemaining = (ms: number): string => {
  const totalSeconds = Math.max(Math.floor(ms / 1000), 0);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

export default function SupportSessionBanner() {
  const { supportSession, supportStack, superAdminName, endSupportSession, exitSupportSessions } = useAuth();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());
  const leavingRef = useRef(false);

  const isUserLevel = supportStack.length > 1;
  const businessId = supportSession?.business.id;
  const remaining = supportSession ? new Date(supportSession.expiresAtUtc).getTime() - now : 0;

  // Exit: saare sessions band, Super Admin ke us business ke page par wapas
  const exitToSuperAdmin = useCallback(async () => {
    if (!businessId || leavingRef.current) return;
    leavingRef.current = true;

    await exitSupportSessions();
    navigate(`/superadmin/businesses/${businessId}`, { replace: true });
  }, [businessId, exitSupportSessions, navigate]);

  // Back to business: sirf user ka session band, business ka Admin view bana rahe
  const backToBusiness = useCallback(async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;

    await endSupportSession();
    leavingRef.current = false;
    navigate(getHomePath(ROLES.Admin) ?? '/admin/dashboard', { replace: true });
  }, [endSupportSession, navigate]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Time khatam: apne aap Super Admin par wapas
  useEffect(() => {
    if (supportSession && remaining <= 0) {
      void exitToSuperAdmin();
    }
  }, [supportSession, remaining, exitToSuperAdmin]);

  if (!supportSession) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-sm font-medium text-amber-950 dark:bg-amber-900 dark:text-amber-100"
    >
      <span className="flex flex-wrap items-center gap-x-1.5">
        <Eye className="size-4" aria-hidden="true" />
        <span>Super Admin{superAdminName ? ` ${superAdminName}` : ''}</span>
        <ChevronRight className="size-4" aria-hidden="true" />
        <strong>{supportSession.business.name}</strong>

        {isUserLevel && (
          <>
            <ChevronRight className="size-4" aria-hidden="true" />
            <strong>{supportSession.user.fullName}</strong>
            <span>({supportSession.user.role})</span>
          </>
        )}
      </span>

      <span className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">Time left {formatRemaining(remaining)}</span>

        {isUserLevel && (
          <Button
            id="btnSupportBackToBusiness"
            variant="outline"
            type="button"
            onClick={() => void backToBusiness()}
            className="h-8 border-amber-950 px-3 py-1 text-amber-950 hover:bg-amber-400 dark:border-amber-200 dark:text-amber-50 dark:hover:bg-amber-800"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to business
          </Button>
        )}

        <Button
          id="btnSupportExit"
          variant="danger"
          type="button"
          onClick={() => void exitToSuperAdmin()}
          className="h-8 bg-amber-950 px-3 py-1 text-amber-50 hover:bg-amber-900 dark:bg-amber-100 dark:text-amber-950 dark:hover:bg-amber-200"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Exit
        </Button>
      </span>
    </div>
  );
}
