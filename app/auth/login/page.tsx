'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';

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
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand & Editorial Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="font-editorial text-3xl font-bold tracking-tight text-[#1B1B24]">DAYFLOW</span>
            <span className="text-[#C92A2A] font-light text-xl">//</span>
            <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#68717C]">HRMS</span>
          </div>
          <p className="eyebrow mx-auto justify-center mb-2">Sign In Workspace</p>
          <h1 className="editorial-title text-3xl sm:text-4xl text-[#1B1B24] mt-1">
            Welcome <span className="editorial-italic text-[#C92A2A]">back</span>
          </h1>
          <p className="text-[14px] text-[#68717C] mt-2 font-light">
            Access your attendance, leave ledger, and salary overview.
          </p>
        </div>

        {/* Card */}
        <div className="atelier-card p-8 bg-white border border-[#D6E4EF]">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                Work Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="colleague@company.com"
                className="input-atelier"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                  Password
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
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
                  Signing in…
                </>
              ) : (
                <>
                  Enter Workspace
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#F1F5F9] text-center">
            <p className="text-[13px] text-[#68717C]">
              New to Dayflow?{' '}
              <Link href="/auth/signup" className="text-[#C92A2A] hover:underline font-semibold">
                Create an account
              </Link>
            </p>
          </div>
        </div>

        {/* Footer quote */}
        <p className="mt-8 text-center text-[12px] text-[#94A3B8] tracking-widest uppercase font-medium">
          Scandinavian Spatial Precision · HRMS Atelier
        </p>
      </div>
    </div>
  );
}
