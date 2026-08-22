import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Profile } from '@/lib/types';
import { ArrowRight, CreditCard } from 'lucide-react';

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
  const { data: salaries } = await supabase
    .from('salary')
    .select('*, profiles(id, full_name, employee_id, department, designation)');

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <span className="eyebrow mb-2">Compensation Ledger</span>
        <h1 className="editorial-title text-3xl sm:text-4xl text-[#1B1B24] mt-1">
          Payroll & <span className="editorial-italic text-[#C92A2A]">Salary Directory</span>
        </h1>
        <p className="text-[14px] text-[#68717C] mt-1.5 font-light">
          Organization-wide base wages, allowances, and calculated net payouts for {salaries?.length ?? 0} team members.
        </p>
      </div>

      {/* Payroll Table */}
      <div className="atelier-card overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#D6E4EF] bg-[#F8FAFC]">
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Colleague</th>
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Department</th>
                <th className="px-6 py-3.5 text-right text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Monthly Wage</th>
                <th className="px-6 py-3.5 text-right text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Est. Net Pay</th>
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] bg-white">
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
                  <tr key={sal.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#E0F2FE] border border-[#B8D5E5] flex items-center justify-center shrink-0">
                          <span className="text-[10px] font-bold text-[#1B1B24]">
                            {prof?.full_name?.charAt(0) ?? '?'}
                          </span>
                        </div>
                        <div>
                          <p className="font-semibold text-[#1B1B24]">{prof?.full_name ?? '—'}</p>
                          <p className="text-[10px] text-[#68717C] uppercase tracking-wider">{prof?.employee_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[#68717C] font-medium">{prof?.department || 'General'}</td>
                    <td className="px-6 py-4 text-right font-semibold text-[#1B1B24]">
                      ₹{Number(monthly).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-[#C92A2A]">
                      ₹{net.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/dashboard/profile/${prof?.id}?tab=salary`}
                        className="text-[12px] font-semibold text-[#C92A2A] hover:underline inline-flex items-center gap-1"
                      >
                        Breakdown <ArrowRight size={13} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!salaries?.length && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[13px] text-[#68717C]">
                    No payroll data registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
