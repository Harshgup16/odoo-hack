'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: '', employeeId: '', email: '', password: '', role: 'employee' as 'employee' | 'admin',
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
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#09090b] px-4 py-12">
      {/* Logo */}
      <div className="mb-10 flex flex-col items-center gap-3">
        <div className="relative w-10 h-10">
          <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-indigo-500" />
          <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-indigo-500" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-indigo-500" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-indigo-500" />
          <div className="absolute inset-[6px] bg-indigo-600 rounded-[2px]" />
        </div>
        <div className="text-center">
          <h1 className="text-[13px] font-extrabold tracking-[0.25em] uppercase text-white">Dayflow</h1>
          <p className="text-[11px] text-neutral-500 tracking-widest uppercase mt-0.5">HRMS Platform</p>
        </div>
      </div>

      <div className="w-full max-w-sm bg-[#121215] border border-white/10 rounded-lg p-8">
        <h2 className="text-[11px] font-extrabold tracking-[0.2em] uppercase text-neutral-400 mb-6">Create Account</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-neutral-500">Full Name</label>
            <input type="text" value={form.fullName} onChange={e => set('fullName', e.target.value)} required
              placeholder="John Doe"
              className="w-full text-[13px] px-3 py-2.5 rounded-sm bg-[#09090b] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-neutral-500">Employee ID</label>
            <input type="text" value={form.employeeId} onChange={e => set('employeeId', e.target.value)} required
              placeholder="EMP-001"
              className="w-full text-[13px] px-3 py-2.5 rounded-sm bg-[#09090b] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-neutral-500">Email</label>
            <input type="email" value={form.email} onChange={e => set('email', e.target.value)} required
              placeholder="you@company.com"
              className="w-full text-[13px] px-3 py-2.5 rounded-sm bg-[#09090b] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-neutral-500">Password</label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} value={form.password} onChange={e => set('password', e.target.value)} required
                placeholder="Min. 8 characters"
                className="w-full text-[13px] px-3 py-2.5 pr-10 rounded-sm bg-[#09090b] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60" />
              <button type="button" onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300">
                {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-neutral-500">Role</label>
            <div className="flex gap-2">
              {(['employee', 'admin'] as const).map(r => (
                <button key={r} type="button" onClick={() => set('role', r)}
                  className={`flex-1 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm border cursor-pointer ${
                    form.role === r
                      ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                      : 'bg-transparent border-neutral-800 text-neutral-500 hover:border-neutral-600'
                  }`}>
                  {r === 'admin' ? 'Admin / HR' : 'Employee'}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-[12px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-sm px-3 py-2">{error}</p>
          )}

          <button type="submit" disabled={loading}
            className="mt-2 flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[12px] font-extrabold tracking-widest uppercase rounded-sm disabled:opacity-60 active:scale-[0.98]">
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? 'Creating account…' : 'Create Account →'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-white/8 text-center">
          <p className="text-[11px] text-neutral-500">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-indigo-400 hover:text-indigo-300 font-bold">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
