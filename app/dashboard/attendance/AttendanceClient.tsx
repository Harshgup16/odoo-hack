'use client';
import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Attendance, Profile } from '@/lib/types';
import { ChevronLeft, ChevronRight, Loader2, Calendar, Clock, CheckCircle2 } from 'lucide-react';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    present:   'bg-emerald-50 text-emerald-700 border-emerald-200',
    absent:    'bg-rose-50 text-rose-700 border-rose-200',
    'half-day':'bg-amber-50 text-amber-700 border-amber-200',
    leave:     'bg-purple-50 text-purple-700 border-purple-200',
  };
  return (
    <span className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded border ${map[status] ?? 'bg-slate-50 text-slate-600 border-slate-200'}`}>
      {status}
    </span>
  );
}

interface AttendanceClientProps {
  currentUser: Profile;
  allProfiles?: Profile[];
}

export function AttendanceClient({ currentUser }: AttendanceClientProps) {
  const supabase = createClient();
  const isAdmin = currentUser.role === 'admin';
  const today = new Date().toISOString().split('T')[0];

  const [viewDate, setViewDate] = useState(new Date());
  const [records, setRecords] = useState<(Attendance & { profiles?: Profile })[]>([]);
  const [todayRecord, setTodayRecord] = useState<Attendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkLoading, setCheckLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const monthStr = viewDate.toISOString().slice(0, 7);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    const startDate = `${monthStr}-01`;
    const endDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).toISOString().split('T')[0];

    let query = supabase
      .from('attendance')
      .select('*, profiles(id, full_name, employee_id, avatar_url, department)')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false });

    if (!isAdmin) query = query.eq('employee_id', currentUser.id);

    const { data } = await query;
    setRecords((data as any) ?? []);

    // Today's record for clock-in widget
    const { data: todayData } = await supabase
      .from('attendance')
      .select('*')
      .eq('employee_id', currentUser.id)
      .eq('date', today)
      .maybeSingle();

    setTodayRecord(todayData as any);
    setLoading(false);
  }, [monthStr, isAdmin, currentUser.id, today]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  async function handleCheckIn() {
    setCheckLoading(true);
    const now = new Date().toISOString();
    if (!todayRecord) {
      const { data } = await supabase.from('attendance').insert({
        employee_id: currentUser.id,
        date: today,
        check_in: now,
        status: 'present',
      }).select().single();
      setTodayRecord(data as any);
    } else if (todayRecord.check_in && !todayRecord.check_out) {
      const checkIn = new Date(todayRecord.check_in);
      const checkOut = new Date(now);
      const workHours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
      const { data } = await supabase.from('attendance').update({
        check_out: now,
        work_hours: parseFloat(workHours.toFixed(2)),
        extra_hours: Math.max(0, parseFloat((workHours - 8).toFixed(2))),
      }).eq('id', todayRecord.id).select().single();
      setTodayRecord(data as any);
    }
    setCheckLoading(false);
    fetchRecords();
  }

  const monthName = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const presentDays = records.filter(r => r.employee_id === currentUser.id && r.status === 'present').length;
  const leaveDays = records.filter(r => r.employee_id === currentUser.id && r.status === 'leave').length;

  const isCheckedIn = todayRecord?.check_in && !todayRecord?.check_out;
  const isCheckedOut = todayRecord?.check_in && todayRecord?.check_out;

  const filteredRecords = isAdmin && searchQuery
    ? records.filter(r =>
        (r.profiles as any)?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.profiles as any)?.employee_id?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : records;

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="eyebrow mb-2">
            {isAdmin ? 'Tenant Ledger' : 'Personal Timesheet'}
          </span>
          <h1 className="editorial-title text-3xl sm:text-4xl text-[#1B1B24] mt-1">
            Work Hours & <span className="editorial-italic text-[#C92A2A]">Attendance</span>
          </h1>
          <p className="text-[14px] text-[#68717C] mt-1 font-light">
            Live time records, daily attendance tracking, and monthly ledger.
          </p>
        </div>

        {/* Check-in widget (for employees) */}
        {!isAdmin && (
          <div className="atelier-card p-4 flex items-center gap-4 shrink-0 bg-white border-[#D6E4EF]">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${isCheckedIn ? 'bg-emerald-500 pulse-green' : isCheckedOut ? 'bg-indigo-500' : 'bg-slate-300'}`} />
              <div>
                <p className="text-[13px] font-bold text-[#1B1B24]">
                  {isCheckedIn
                    ? `Clocked in · ${new Date(todayRecord!.check_in!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : isCheckedOut
                    ? `Completed · ${todayRecord?.work_hours?.toFixed(1)}h`
                    : 'Not logged today'}
                </p>
                <p className="text-[10px] text-[#68717C] uppercase tracking-wider font-semibold">Today&apos;s Status</p>
              </div>
            </div>
            <button
              onClick={handleCheckIn}
              disabled={checkLoading || !!isCheckedOut}
              className="btn-crimson py-2 text-[12px]"
            >
              {checkLoading && <Loader2 size={13} className="animate-spin" />}
              {isCheckedIn ? 'Clock Out' : isCheckedOut ? 'Completed ✓' : 'Clock In'}
            </button>
          </div>
        )}
      </div>

      {/* Member Monthly Metrics */}
      {!isAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { num: 'i.', label: 'Days Present', value: presentDays, unit: 'days', color: 'text-emerald-700' },
            { num: 'ii.', label: 'Leave Days', value: leaveDays, unit: 'days', color: 'text-[#9B72CB]' },
            { num: 'iii.', label: 'Entries Logged', value: records.filter(r => r.employee_id === currentUser.id).length, unit: 'records', color: 'text-[#1B1B24]' },
          ].map(s => (
            <div key={s.label} className="atelier-card p-5">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#68717C]">{s.label}</span>
                <span className="font-editorial italic text-[#9B72CB]">{s.num}</span>
              </div>
              <p className={`text-3xl font-bold ${s.color}`}>
                {s.value} <span className="text-xs font-normal text-[#68717C]">{s.unit}</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Attendance Ledger Table */}
      <div className="atelier-card overflow-hidden">
        {/* Table Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-[#D6E4EF] bg-[#F8FAFC]">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              className="p-1.5 rounded hover:bg-[#E0F2FE] text-[#68717C] hover:text-[#1B1B24] transition-colors cursor-pointer border border-[#D6E4EF]"
              aria-label="Previous Month"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-[13px] font-bold text-[#1B1B24] min-w-[140px] text-center">
              {monthName}
            </span>
            <button
              onClick={() => setViewDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
              className="p-1.5 rounded hover:bg-[#E0F2FE] text-[#68717C] hover:text-[#1B1B24] transition-colors cursor-pointer border border-[#D6E4EF]"
              aria-label="Next Month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {isAdmin && (
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Filter by employee name or ID…"
              className="input-atelier max-w-xs text-[12px]"
            />
          )}
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#D6E4EF] bg-white">
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Date</th>
                {isAdmin && <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Employee</th>}
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Clock In</th>
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Clock Out</th>
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Work Hours</th>
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Overtime</th>
                <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] bg-white">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center gap-2 text-[#68717C]">
                      <Loader2 size={16} className="animate-spin text-[#C92A2A]" />
                      <span className="text-[13px] font-medium">Fetching attendance logs…</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="px-6 py-12 text-center text-[13px] text-[#68717C]">
                    No attendance records found for {monthName}.
                  </td>
                </tr>
              ) : (
                filteredRecords.map(record => (
                  <tr key={record.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-6 py-3.5 font-medium text-[#1B1B24]">{record.date}</td>
                    {isAdmin && (
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-[#E0F2FE] border border-[#B8D5E5] flex items-center justify-center shrink-0">
                            <span className="text-[10px] font-bold text-[#1B1B24]">
                              {(record.profiles as any)?.full_name?.charAt(0) ?? '?'}
                            </span>
                          </div>
                          <div>
                            <p className="font-semibold text-[#1B1B24]">{(record.profiles as any)?.full_name ?? '—'}</p>
                            <p className="text-[10px] text-[#68717C]">{(record.profiles as any)?.employee_id}</p>
                          </div>
                        </div>
                      </td>
                    )}
                    <td className="px-6 py-3.5 text-[#68717C]">
                      {record.check_in ? new Date(record.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="px-6 py-3.5 text-[#68717C]">
                      {record.check_out ? new Date(record.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-[#1B1B24]">
                      {record.work_hours ? `${record.work_hours} hrs` : '—'}
                    </td>
                    <td className="px-6 py-3.5 text-[#68717C]">
                      {record.extra_hours ? `+${record.extra_hours} hrs` : '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={record.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
