
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
} from 'lucide-react';

import { z } from 'zod';
import { useAuth } from '../../../store/useAuth';
import { loginUser } from '../api/authApi';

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
  const { isAuthenticated, login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);

  const redirectTo =
    (location.state as LocationState | null)?.from?.pathname ??
    '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const auth = await loginUser(values);
      login(auth);
      navigate(redirectTo, { replace: true });
    } catch {
      // Error toast handled by axios interceptor
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-4 py-10">

      {/* Background Decorations */}
      <div className="fixed top-0 left-0 w-72 h-72 bg-indigo-500/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-80 h-80 bg-purple-500/20 blur-[120px] rounded-full pointer-events-none" />

      {/* Login Card */}
      <div className="relative w-full max-w-md">

        <div className="bg-white rounded-3xl shadow-2xl shadow-black/30 p-7 sm:p-10">

          {/* Logo / Brand */}
          <div className="flex justify-center mb-7">
            <div className="w-16 h-16 flex items-center justify-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
              <ShieldCheck size={34} className="text-white" />
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Welcome Back
            </h1>

            <p className="text-sm text-slate-500 mt-2">
              Login to your MuktaCapital account
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Email Address
              </label>

              <div className={`relative flex items-center rounded-xl border transition-all ${
                errors.email
                  ? 'border-red-400 focus-within:ring-2 focus-within:ring-red-100'
                  : 'border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100'
              }`}>
                <Mail
                  size={19}
                  className="absolute left-4 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  {...register('email')}
                  className="w-full py-3.5 pl-12 pr-4 rounded-xl outline-none text-sm text-slate-800 placeholder:text-slate-400 bg-transparent"
                />
              </div>

              {errors.email && (
                <p className="text-xs text-red-500 mt-2">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label
                  htmlFor="password"
                  className="text-sm font-semibold text-slate-700"
                >
                  Password
                </label>
              </div>

              <div className={`relative flex items-center rounded-xl border transition-all ${
                errors.password
                  ? 'border-red-400 focus-within:ring-2 focus-within:ring-red-100'
                  : 'border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100'
              }`}>
                <LockKeyhole
                  size={19}
                  className="absolute left-4 text-slate-400"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                  className="w-full py-3.5 pl-12 pr-12 rounded-xl outline-none text-sm text-slate-800 placeholder:text-slate-400 bg-transparent"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 text-slate-400 hover:text-indigo-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {errors.password && (
                <p className="text-xs text-red-500 mt-2">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Logging in...
                </>
              ) : (
                <>
                  Login to Account
                  <ArrowRight size={19} />
                </>
              )}
            </button>

          </form>

          {/* Register Link */}
          <div className="mt-7 text-center">
            <p className="text-sm text-slate-500">
              New here?{' '}
              <Link
                to="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                Create an account
              </Link>
            </p>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs text-center text-slate-400">
              © {new Date().getFullYear()} MuktaCapital. All rights reserved.
            </p>
          </div>

        </div>

        {/* Bottom Text */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Secure Login • Protected Authentication
        </p>

      </div>
    </div>
  );
}
