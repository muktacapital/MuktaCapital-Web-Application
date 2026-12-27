import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../store/useAuth';
import AuthLayout from '../../../components/layout/AuthLayout';

export default function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <AuthLayout  title="Access denied"
  subtitle={
    user
      ? `Your role (${user.role}) does not have permission to open this page.`
      : 'You do not have permission to open this page.'
  }
    >
      <div className="flex flex-col items-start gap-4">
        <ShieldAlert className="size-10 text-red-500" aria-hidden="true" />
        <Link
          id="btnUnauthorizedBackToDashboard"
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to dashboard
        </Link>
      </div>
    </AuthLayout>
  );
}
