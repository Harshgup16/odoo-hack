import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Profile } from '@/lib/types';
import { Users, Mail, MapPin, ArrowRight } from 'lucide-react';

export default async function EmployeesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: currentUser } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (!currentUser || currentUser.role !== 'admin') redirect('/dashboard');

  const { data: employees } = await supabase.from('profiles').select('*').order('full_name');

  const departments = [...new Set((employees ?? []).map((e: any) => e.department).filter(Boolean))];

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <span className="eyebrow mb-2">Organization Directory</span>
        <h1 className="editorial-title text-3xl sm:text-4xl text-[#1B1B24] mt-1">
          Colleagues & <span className="editorial-italic text-[#C92A2A]">Atelier Team</span>
        </h1>
        <p className="text-[14px] text-[#68717C] mt-1.5 font-light">
          {employees?.length ?? 0} registered team members across {departments.length || 1} active departments.
        </p>
      </div>

      {/* Department Filter Chips */}
      {departments.length > 0 && (
        <div className="flex flex-wrap gap-2.5 mb-8">
          <span className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider rounded border border-[#C92A2A] bg-[#FEF2F2] text-[#C92A2A]">
            All Departments · {employees?.length ?? 0}
          </span>
          {departments.map(dept => (
            <span
              key={dept}
              className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider rounded border border-[#D6E4EF] bg-white text-[#68717C] hover:bg-[#E0F2FE]/50 transition-colors"
            >
              {dept} · {(employees ?? []).filter((e: any) => e.department === dept).length}
            </span>
          ))}
        </div>
      )}

      {/* Employee Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {(employees ?? []).map((emp: Profile) => (
          <Link
            key={emp.id}
            href={`/dashboard/profile/${emp.id}`}
            className="atelier-card p-6 group flex flex-col justify-between"
          >
            <div>
              {/* Card Header: Avatar & Status */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-[#E0F2FE] border border-[#B8D5E5] flex items-center justify-center shrink-0 overflow-hidden">
                  {emp.avatar_url ? (
                    <img src={emp.avatar_url} alt={emp.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[13px] font-bold text-[#1B1B24]">
                      {emp.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                      emp.status === 'active'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {emp.status}
                  </span>
                  {emp.role === 'admin' && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border bg-amber-50 border-amber-200 text-amber-700">
                      Admin
                    </span>
                  )}
                </div>
              </div>

              {/* Names & Designations */}
              <h2 className="text-[15px] font-bold text-[#1B1B24] group-hover:text-[#C92A2A] transition-colors truncate">
                {emp.full_name}
              </h2>
              <p className="text-[11px] font-semibold text-[#68717C] uppercase tracking-wider mt-0.5">
                {emp.employee_id}
              </p>

              <div className="my-3 pt-3 border-t border-[#F1F5F9] flex flex-col gap-1 text-[12px]">
                <p className="font-medium text-[#1B1B24]">{emp.designation || 'Team Member'}</p>
                {emp.department && (
                  <p className="text-[#68717C] text-[11px] font-light">{emp.department}</p>
                )}
                {emp.location && (
                  <p className="text-[#94A3B8] text-[11px] flex items-center gap-1 mt-1">
                    <MapPin size={12} />
                    {emp.location}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-[12px] font-semibold text-[#C92A2A]">
              <span>View Profile</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
