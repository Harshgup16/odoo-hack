import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Profile } from '@/lib/types';

export default async function EmployeesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: currentUser } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!currentUser || currentUser.role !== 'admin') redirect('/dashboard');

  const { data: employees } = await supabase.from('profiles').select('*').order('full_name');

  const departments = [...new Set((employees ?? []).map((e: any) => e.department).filter(Boolean))];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-bold mb-1">Admin</p>
        <h2 className="text-xl font-extrabold text-white">Employees</h2>
        <p className="text-[13px] text-neutral-500 mt-0.5">{employees?.length ?? 0} total employees</p>
      </div>

      {/* Dept stats */}
      {departments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {departments.map(dept => (
            <span key={dept} className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider rounded-sm bg-[#121215] border border-white/10 text-neutral-400">
              {dept} · {(employees ?? []).filter((e: any) => e.department === dept).length}
            </span>
          ))}
        </div>
      )}

      {/* Employee grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {(employees ?? []).map((emp: Profile) => (
          <Link key={emp.id} href={`/dashboard/profile/${emp.id}`}
            className="bg-[#121215] border border-white/10 rounded-lg p-5 hover:border-indigo-500/30 hover:bg-indigo-500/5 group">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                {emp.avatar_url ? (
                  <img src={emp.avatar_url} alt={emp.full_name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <span className="text-[13px] font-extrabold text-indigo-300">
                    {emp.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-extrabold text-white truncate group-hover:text-indigo-300">{emp.full_name}</p>
                <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">{emp.employee_id}</p>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="text-[11px] text-neutral-400">{emp.designation || 'Employee'}</p>
              {emp.department && <p className="text-[11px] text-neutral-600">{emp.department}</p>}
            </div>
            <div className="flex items-center gap-1.5 mt-3">
              <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm border ${
                emp.status === 'active'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  : 'bg-red-500/15 border-red-500/30 text-red-400'
              }`}>{emp.status}</span>
              {emp.role === 'admin' && (
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm border bg-amber-500/15 border-amber-500/30 text-amber-400">
                  Admin
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
