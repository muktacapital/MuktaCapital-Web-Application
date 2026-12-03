import { Link } from 'react-router-dom';
import { useAuth } from '../../../store/useAuth';

export default function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Access denied</h1>
        <p className="auth-subtitle">
          {user
            ? `Your role (${user.role}) does not have permission to open this page.`
            : 'You do not have permission to open this page.'}
        </p>
        <Link to="/dashboard">Back to dashboard</Link>
      </div>
    </div>
  );
}