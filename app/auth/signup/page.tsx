'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: '',
    employeeId: '',
    email: '',
    password: '',
    role: 'employee' as 'employee' | 'admin',
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function set(key: string, value: string) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    const supabase = createClient();

    // Check if Employee ID is already registered
    const { data: isTaken } = await supabase.rpc('check_employee_id_exists', {
      emp_id: form.employeeId.trim(),
    });

    if (isTaken) {
      setError(`Employee ID "${form.employeeId}" is already registered. Please enter a unique Employee ID.`);
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          full_name: form.fullName,
          employee_id: form.employeeId.trim(),
          role: form.role,
        },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push('/dashboard');
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand & Editorial Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="font-editorial text-3xl font-bold tracking-tight text-[#1B1B24]">DAYFLOW</span>
            <span className="text-[#C92A2A] font-light text-xl">//</span>
            <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#68717C]">HRMS</span>
          </div>
          <p className="eyebrow mx-auto justify-center mb-2">Registration</p>
          <h1 className="editorial-title text-3xl sm:text-4xl text-[#1B1B24] mt-1">
            Create an <span className="editorial-italic text-[#C92A2A]">account</span>
          </h1>
          <p className="text-[14px] text-[#68717C] mt-2 font-light">
            Join the organization and initialize your profile.
          </p>
        </div>

        {/* Card */}
        <div className="atelier-card p-8 bg-white border border-[#D6E4EF]">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                Full Name
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={e => set('fullName', e.target.value)}
                required
                placeholder="Astrid Lindqvist"
                className="input-atelier"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                Employee ID
              </label>
              <input
                type="text"
                value={form.employeeId}
                onChange={e => set('employeeId', e.target.value)}
                required
                placeholder="EMP-108"
                className="input-atelier"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                Work Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={e => set('email', e.target.value)}
                required
                placeholder="colleague@company.com"
                className="input-atelier"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => set('password', e.target.value)}
                  required
                  placeholder="Min. 8 characters"
                  className="input-atelier pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#1B1B24] transition-colors cursor-pointer"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                Account Role
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['employee', 'admin'] as const).map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => set('role', r)}
                    className={`py-2 text-[12px] font-semibold tracking-wider uppercase rounded border transition-all cursor-pointer ${
                      form.role === r
                        ? 'bg-[#E0F2FE] border-[#B8D5E5] text-[#C92A2A]'
                        : 'bg-white border-[#D6E4EF] text-[#68717C] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {r === 'admin' ? 'HR / Admin' : 'Team Member'}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="text-[13px] text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded px-3.5 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-crimson w-full py-3 mt-2 text-[13px]"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating Account…
                </>
              ) : (
                <>
                  Complete Registration
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#F1F5F9] text-center">
            <p className="text-[13px] text-[#68717C]">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-[#C92A2A] hover:underline font-semibold">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
