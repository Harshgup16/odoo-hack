'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message === 'Invalid login credentials'
        ? 'Incorrect email or password. Please try again.'
        : error.message);
      setLoading(false);
    } else {
      router.push('/dashboard');
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#09090b] px-4">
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

      {/* Card */}
      <div className="w-full max-w-sm bg-[#121215] border border-white/10 rounded-lg p-8">
        <h2 className="text-[11px] font-extrabold tracking-[0.2em] uppercase text-neutral-400 mb-6">Sign In</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-neutral-500">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="you@company.com"
              className="w-full text-[13px] px-3 py-2.5 rounded-sm bg-[#09090b] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60 focus:ring-0"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-neutral-500">Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full text-[13px] px-3 py-2.5 pr-10 rounded-sm bg-[#09090b] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300"
              >
                {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-[12px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-sm px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[12px] font-extrabold tracking-widest uppercase rounded-sm disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? 'Signing in…' : 'Sign In →'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-white/8 text-center">
          <p className="text-[11px] text-neutral-500">
            Don&apos;t have an account?{' '}
            <Link href="/auth/signup" className="text-indigo-400 hover:text-indigo-300 font-bold">
              Sign up
            </Link>
          </p>
        </div>
      </div>

      <p className="mt-8 text-[10px] text-neutral-600 tracking-widest uppercase">
        Every workday, perfectly aligned.
      </p>
    </div>
  );
}
