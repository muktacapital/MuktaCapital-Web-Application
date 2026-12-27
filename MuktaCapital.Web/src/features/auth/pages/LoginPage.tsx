import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../../../store/useAuth';
import { loginUser } from '../api/authApi';
import FormField from '../../../components/ui/FormField';
import SubmitButton from '../../../components/ui/SubmitButton';
import AuthLayout from '../../../components/layout/AuthLayout';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface LocationState {
  from?: { pathname: string };
}

export default function LoginPage() {
  const { isAuthenticated,user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // ProtectedRoute ne jis page se bheja tha, login ke baad wahin wapas
  const redirectTo = (location.state as LocationState | null)?.from?.pathname ?? '/dashboard';

  const {register,handleSubmit,formState: { errors, isSubmitting },} = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  if (isAuthenticated) {
  const targetPath =user?.role === 'SuperAdmin' ? '/superadmin/businesses'
      : redirectTo;
  return <Navigate to={targetPath} replace />;
}

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const auth = await loginUser(values);
      login(auth);
      navigate(redirectTo, { replace: true });
    } catch {
      // Error ka toast axios interceptor pehle hi dikha chuka hai
    }
  };

  return (
    <AuthLayout
      title="Login"
      subtitle="Welcome back to MuktaCapital."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField
          label="Email"
          id="txtLoginEmail"
          icon={Mail}
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <FormField
          label="Password"
          id="txtLoginPassword"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <SubmitButton id="btnLoginSubmit" loading={isSubmitting} loadingText="Logging in...">
          Login
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
