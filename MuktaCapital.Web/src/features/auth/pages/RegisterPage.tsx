
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, Navigate, useNavigate,} from 'react-router-dom';
import { User, Mail, LockKeyhole, Eye, EyeOff, ArrowRight,
  LoaderCircle, ShieldCheck, UserPlus,} from 'lucide-react';

import { z } from 'zod';

import { registerUser } from '../api/authApi';
import { useAuth } from '../../../store/useAuth';

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.'),

    email: z
      .string()
      .trim()
      .min(1, 'Email is required.')
      .email('Enter a valid email address.'),

    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.'),

    confirmPassword: z
      .string()
      .min(1, 'Please confirm your password.'),
  })
  .refine(
    (values) => values.password === values.confirmPassword,
    {
      message: 'Passwords do not match.',
      path: ['confirmPassword'],
    }
  );

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const auth = await registerUser({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });

      login(auth);
      toast.success('Account created successfully.');
      navigate('/dashboard', { replace: true });
    } catch {
      // Error toast handled by axios interceptor
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-4 py-10">

      {/* Background Decorations */}
      <div className="fixed top-0 left-0 w-72 h-72 bg-indigo-500/20 blur-[120px] rounded-full pointer-events-none" />

      <div className="fixed bottom-0 right-0 w-80 h-80 bg-purple-500/20 blur-[120px] rounded-full pointer-events-none" />

      {/* Register Card */}
      <div className="relative w-full max-w-md">

        <div className="bg-white rounded-3xl shadow-2xl shadow-black/30 p-7 sm:p-10">

          {/* Logo */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 flex items-center justify-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
              <UserPlus size={32} className="text-white" />
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Create Account
            </h1>

            <p className="text-sm text-slate-500 mt-2">
              Register to start using MuktaCapital
            </p>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >

            {/* Full Name */}
            <div>
              <label
                htmlFor="fullName"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Full Name
              </label>

              <div className={`relative flex items-center rounded-xl border transition-all ${
                errors.fullName
                  ? 'border-red-400'
                  : 'border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100'
              }`}>
                <User
                  size={19}
                  className="absolute left-4 text-slate-400"
                />

                <input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  autoComplete="name"
                  aria-invalid={!!errors.fullName}
                  {...register('fullName')}
                  className="w-full py-3.5 pl-12 pr-4 rounded-xl outline-none text-sm text-slate-800 placeholder:text-slate-400 bg-transparent"
                />
              </div>

              {errors.fullName && (
                <p className="text-xs text-red-500 mt-2">
                  {errors.fullName.message}
                </p>
              )}
            </div>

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
                  ? 'border-red-400'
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
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Password
              </label>

              <div className={`relative flex items-center rounded-xl border transition-all ${
                errors.password
                  ? 'border-red-400'
                  : 'border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100'
              }`}>
                <LockKeyhole
                  size={19}
                  className="absolute left-4 text-slate-400"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  aria-invalid={!!errors.password}
                  {...register('password')}
                  className="w-full py-3.5 pl-12 pr-12 rounded-xl outline-none text-sm text-slate-800 placeholder:text-slate-400 bg-transparent"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 text-slate-400 hover:text-indigo-600"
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

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Confirm Password
              </label>

              <div className={`relative flex items-center rounded-xl border transition-all ${
                errors.confirmPassword
                  ? 'border-red-400'
                  : 'border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100'
              }`}>
                <ShieldCheck
                  size={19}
                  className="absolute left-4 text-slate-400"
                />

                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  aria-invalid={!!errors.confirmPassword}
                  {...register('confirmPassword')}
                  className="w-full py-3.5 pl-12 pr-12 rounded-xl outline-none text-sm text-slate-800 placeholder:text-slate-400 bg-transparent"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 text-slate-400 hover:text-indigo-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {errors.confirmPassword && (
                <p className="text-xs text-red-500 mt-2">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* Register Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={19} />
                </>
              )}
            </button>

          </form>

          {/* Login Link */}
          <div className="mt-7 text-center">
            <p className="text-sm text-slate-500">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                Login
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
          Secure Registration • Protected Authentication
        </p>

      </div>
    </div>
  );
}
