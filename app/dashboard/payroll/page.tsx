import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Profile, Salary } from '@/lib/types';

export default async function PayrollPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: currentUser } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!currentUser) redirect('/auth/login');

  // Employee: redirect to own salary tab
  if (currentUser.role !== 'admin') {
    redirect(`/dashboard/profile/${user.id}?tab=salary`);
  }

  // Admin: show all employees' salary overview
  const { data: salaries } = await supabase.from('salary').select('*, profiles(id, full_name, employee_id, department, designation)');

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-bold mb-1">Admin</p>
        <h2 className="text-xl font-extrabold text-white">Payroll</h2>
        <p className="text-[13px] text-neutral-500 mt-0.5">{salaries?.length ?? 0} employees</p>
      </div>

      <div className="bg-[#121215] border border-white/10 rounded-lg overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-white/8">
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Employee</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Department</th>
                <th className="px-5 py-3 text-right text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Monthly Wage</th>
                <th className="px-5 py-3 text-right text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Net Pay (est.)</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(salaries ?? []).map((sal: any) => {
                const monthly = sal.monthly_wage ?? 0;
                const basic = monthly * (sal.basic_salary_pct ?? 50) / 100;
                const hra = basic * (sal.hra_pct ?? 50) / 100;
                const stdAllowance = monthly * (sal.standard_allowance_pct ?? 16.67) / 100;
                const gross = basic + hra + stdAllowance;
                const deductions = (sal.employee_pf ?? 0) + (sal.professional_tax ?? 200);
                const net = Math.max(0, gross - deductions);
                const prof = sal.profiles as Profile;
                return (
                  <tr key={sal.id} className="hover:bg-white/3">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                          <span className="text-[9px] font-extrabold text-indigo-300">
                            {prof?.full_name?.charAt(0) ?? '?'}
                          </span>
                        </div>
                        <div>
                          <p className="font-bold text-white">{prof?.full_name ?? '—'}</p>
                          <p className="text-[10px] text-neutral-500">{prof?.employee_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-neutral-400">{prof?.department || '—'}</td>
                    <td className="px-5 py-3 text-right font-bold font-mono text-white">
                      ₹{Number(monthly).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                    <td className="px-5 py-3 text-right font-bold font-mono text-indigo-400">
                      ₹{net.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                    <td className="px-5 py-3">
                      <Link href={`/dashboard/profile/${prof?.id}`}
                        className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-wider">
                        View →
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!salaries?.length && (
                <tr><td colSpan={5} className="px-5 py-12 text-center text-[12px] text-neutral-600">No payroll data yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
