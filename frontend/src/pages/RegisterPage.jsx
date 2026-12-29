import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { UserPlus, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import Button from '../components/ui/Button';

const registerSchema = z.object({
  firstName: z.string().trim().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other']),
  mobileNo: z.string().regex(/^\d{10}$/, 'Must be exactly 10 digits'),
  emailId: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[a-z]/, 'Include at least one lowercase letter')
    .regex(/\d/, 'Include at least one number')
    .regex(/[^A-Za-z0-9]/, 'Include at least one special character'),
  confirmPassword: z.string().min(8, 'Please confirm your password'),
  street: z.string().trim().min(3, 'Street address is required'),
  location: z.string().trim().min(2, 'Area / Location is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Must be exactly 6 digits'),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const RegisterPage = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [createdId, setCreatedId] = useState(null);
  const [showPwd, setShowPwd] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { gender: 'Male' },
  });

  const onSubmit = async (values) => {
    try {
      const { confirmPassword, ...payload } = values;
      const res = await registerUser(payload);
      setCreatedId(res.user.userId);
      toast.success(`Welcome! Your User ID is ${res.user.userId}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Registration failed.'));
    }
  };

  if (createdId) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
        <div className="card-surface max-w-md w-full p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="mt-5 text-2xl font-extrabold text-navy-900">Account Created!</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your unique ATA User ID has been automatically generated and saved.
          </p>
          <div className="mt-5 rounded-2xl bg-navy-900 px-6 py-4 text-white">
            <p className="text-[11px] font-bold uppercase tracking-widest text-teal-400">Your Login ID</p>
            <p className="mt-1 font-mono text-3xl font-extrabold tracking-widest">{createdId}</p>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            You can log in using either this User ID or your registered email address.
          </p>
          <Button size="lg" className="mt-6 w-full" onClick={() => navigate('/customer')}>
            Go to Customer Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="card-surface overflow-hidden">
        <div className="bg-gradient-to-r from-navy-900 to-navy-800 px-7 py-6 text-white">
          <h1 className="text-2xl font-extrabold">Customer Registration</h1>
          <p className="mt-1 text-sm text-slate-300">
            Create your XYZ Travels account to search available cabs, book rides, and download e-tickets.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-7 space-y-6">
          {/* Personal */}
          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-teal-600">
              1. Personal Information
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label">First Name</label>
                <input {...register('firstName')} className="input-field" placeholder="Priya" />
                {errors.firstName && <p className="mt-1 text-xs text-rose-600">{errors.firstName.message}</p>}
              </div>
              <div>
                <label className="input-label">Last Name</label>
                <input {...register('lastName')} className="input-field" placeholder="Sharma" />
                {errors.lastName && <p className="mt-1 text-xs text-rose-600">{errors.lastName.message}</p>}
              </div>
              <div>
                <label className="input-label">Date of Birth</label>
                <input type="date" {...register('dateOfBirth')} className="input-field" />
                {errors.dateOfBirth && <p className="mt-1 text-xs text-rose-600">{errors.dateOfBirth.message}</p>}
              </div>
              <div>
                <label className="input-label">Gender</label>
                <select {...register('gender')} className="input-field">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="input-label">Mobile Number (10 digits)</label>
                <input {...register('mobileNo')} maxLength={10} className="input-field" placeholder="9876543210" />
                {errors.mobileNo && <p className="mt-1 text-xs text-rose-600">{errors.mobileNo.message}</p>}
              </div>
              <div>
                <label className="input-label">Email Address</label>
                <input type="email" {...register('emailId')} className="input-field" placeholder="you@example.com" />
                {errors.emailId && <p className="mt-1 text-xs text-rose-600">{errors.emailId.message}</p>}
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-teal-600">
              2. Residential Address
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="input-label">Street Address</label>
                <input {...register('street')} className="input-field" placeholder="45 Indiranagar 100ft Rd" />
                {errors.street && <p className="mt-1 text-xs text-rose-600">{errors.street.message}</p>}
              </div>
              <div>
                <label className="input-label">Location / Area</label>
                <input {...register('location')} className="input-field" placeholder="Indiranagar" />
                {errors.location && <p className="mt-1 text-xs text-rose-600">{errors.location.message}</p>}
              </div>
              <div>
                <label className="input-label">City</label>
                <input {...register('city')} className="input-field" placeholder="Bengaluru" />
                {errors.city && <p className="mt-1 text-xs text-rose-600">{errors.city.message}</p>}
              </div>
              <div>
                <label className="input-label">State</label>
                <input {...register('state')} className="input-field" placeholder="Karnataka" />
                {errors.state && <p className="mt-1 text-xs text-rose-600">{errors.state.message}</p>}
              </div>
              <div>
                <label className="input-label">Pincode (6 digits)</label>
                <input {...register('pincode')} maxLength={6} className="input-field" placeholder="560038" />
                {errors.pincode && <p className="mt-1 text-xs text-rose-600">{errors.pincode.message}</p>}
              </div>
            </div>
          </div>

          {/* Account Security */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-teal-600">
              3. Account Password
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label">Password</label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    {...register('password')}
                    className="input-field pr-10"
                    placeholder="Min 8 chars, upper, lower, number, symbol"
                  />
                  <button
                    type="button"
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPwd ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
              </div>
              <div>
                <label className="input-label">Confirm Password</label>
                <input
                  type={showPwd ? 'text' : 'password'}
                  {...register('confirmPassword')}
                  className="input-field"
                  placeholder="Re-enter password"
                />
                {errors.confirmPassword && <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse items-center justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row">
            <p className="text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-teal-600 hover:underline">
                Sign In
              </Link>
            </p>
            <Button type="submit" size="lg" loading={isSubmitting} className="w-full sm:w-auto">
              <UserPlus className="h-4 w-4" />
              Complete Registration
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
