import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Lock, Mail, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../../../store/useAuth';
import { registerUser } from '../api/authApi';
import AuthLayout from '../../../components/layout/AuthLayout';
import FormField from '../../../components/ui/FormField';
import SubmitButton from '../../../components/ui/SubmitButton';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
    email: z
      .string()
      .trim()
      .min(1, 'Email is required.')
      .email('Enter a valid email address.'),
    businessName: z
      .string()
      .trim()
      .min(2, 'Company name must be at least 2 characters.')
      .max(200, 'Company name is too long.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', businessName: '', email: '', password: '', confirmPassword: '' },
  });

  // Pehle se login hai to register page dikhane ka matlab nahi
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const auth = await registerUser({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        businessName: values.businessName,
      });

      login(auth);
      toast.success('Account created successfully.');
      navigate('/dashboard', { replace: true });
    } catch {
      // Error ka toast axios interceptor pehle hi dikha chuka hai
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Register to start using MuktaCapital."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Login
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">

        <FormField
          label="Company name"
          id="txtRegisterBusinessName"
          icon={Building2}
          autoComplete="organization"
          error={errors.businessName?.message}
          {...register('businessName')}
        />
        <FormField
          label="Full name"
          id="txtRegisterFullName"
          icon={User}
          autoComplete="name"
          error={errors.fullName?.message}
          {...register('fullName')}
        />

        <FormField
          label="Email"
          id="txtRegisterEmail"
          icon={Mail}
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <FormField
          label="Password"
          id="txtRegisterPassword"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <FormField
          label="Confirm password"
          id="txtRegisterConfirmPassword"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <SubmitButton id="btnRegisterSubmit" loading={isSubmitting} loadingText="Creating account...">
          Register
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
