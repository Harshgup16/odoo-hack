'use client';
import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Attendance, Profile } from '@/lib/types';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    present:  'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    absent:   'bg-red-500/15 text-red-400 border-red-500/30',
    'half-day': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    leave:    'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border ${map[status] ?? 'bg-neutral-800 text-neutral-400 border-neutral-700'}`}>
      {status}
    </span>
  );
}

interface AttendanceClientProps {
  currentUser: Profile;
  allProfiles?: Profile[];
}

export function AttendanceClient({ currentUser, allProfiles }: AttendanceClientProps) {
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

    let query = supabase.from('attendance').select('*, profiles(id, full_name, employee_id, avatar_url, department)')
      .gte('date', startDate).lte('date', endDate).order('date', { ascending: false });

    if (!isAdmin) query = query.eq('employee_id', currentUser.id);

    const { data } = await query;
    setRecords(data as any ?? []);

    // Today's record for check-in widget
    const { data: todayData } = await supabase.from('attendance').select('*')
      .eq('employee_id', currentUser.id).eq('date', today).maybeSingle();
    setTodayRecord(todayData as any);
    setLoading(false);
  }, [monthStr, isAdmin, currentUser.id, today]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  async function handleCheckIn() {
    setCheckLoading(true);
    const now = new Date().toISOString();
    if (!todayRecord) {
      const { data } = await supabase.from('attendance').insert({
        employee_id: currentUser.id, date: today, check_in: now, status: 'present',
      }).select().single();
      setTodayRecord(data as any);
    } else if (todayRecord.check_in && !todayRecord.check_out) {
      const checkIn = new Date(todayRecord.check_in);
      const checkOut = new Date(now);
      const workHours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
      const { data } = await supabase.from('attendance').update({
        check_out: now, work_hours: parseFloat(workHours.toFixed(2)),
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
    ? records.filter(r => (r.profiles as any)?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.profiles as any)?.employee_id?.toLowerCase().includes(searchQuery.toLowerCase()))
    : records;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-bold mb-1">
            {isAdmin ? 'Admin View' : 'My Attendance'}
          </p>
          <h2 className="text-xl font-extrabold text-white">Attendance</h2>
        </div>

        {/* Check-in/out widget (employee only) */}
        {!isAdmin && (
          <div className={`flex items-center gap-4 px-5 py-3 rounded-lg border ${
            isCheckedIn ? 'bg-emerald-500/8 border-emerald-500/25' :
            isCheckedOut ? 'bg-indigo-500/8 border-indigo-500/25' : 'bg-[#121215] border-white/10'
          }`}>
            <div>
              <p className="text-[12px] font-bold text-white">
                {isCheckedIn ? `In: ${new Date(todayRecord!.check_in!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` :
                 isCheckedOut ? `Done · ${todayRecord?.work_hours?.toFixed(1)}h` : 'Not checked in'}
              </p>
              <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">Today</p>
            </div>
            <button onClick={handleCheckIn} disabled={checkLoading || !!isCheckedOut}
              className="px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider rounded-sm bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer">
              {checkLoading && <Loader2 size={12} className="animate-spin" />}
              {isCheckedIn ? 'Check Out →' : isCheckedOut ? 'Completed ✓' : 'Check In →'}
            </button>
          </div>
        )}
      </div>

      {/* Stats (employee) */}
      {!isAdmin && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Days Present', value: presentDays, color: 'text-emerald-400' },
            { label: 'Leave Days', value: leaveDays, color: 'text-indigo-400' },
            { label: 'Month Total', value: records.filter(r => r.employee_id === currentUser.id).length, color: 'text-white' },
          ].map(s => (
            <div key={s.label} className="bg-[#121215] border border-white/10 rounded-lg p-4 text-center">
              <p className={`text-2xl font-extrabold font-mono ${s.color}`}>{s.value}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="bg-[#121215] border border-white/10 rounded-lg overflow-hidden">
        {/* Table toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <button onClick={() => setViewDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              className="p-1.5 rounded-sm hover:bg-white/8 text-neutral-400 hover:text-white cursor-pointer">
              <ChevronLeft size={14} />
            </button>
            <span className="text-[12px] font-bold text-white">{monthName}</span>
            <button onClick={() => setViewDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
              className="p-1.5 rounded-sm hover:bg-white/8 text-neutral-400 hover:text-white cursor-pointer">
              <ChevronRight size={14} />
            </button>
          </div>
          {isAdmin && (
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search employee…"
              className="text-[12px] px-3 py-1.5 rounded-sm bg-[#09090b] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60 w-52" />
          )}
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-white/8">
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Date</th>
                {isAdmin && <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Employee</th>}
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Check In</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Check Out</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Work Hours</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Extra Hours</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={isAdmin ? 7 : 6} className="px-5 py-12 text-center">
                  <div className="flex items-center justify-center gap-2 text-neutral-500">
                    <Loader2 size={14} className="animate-spin" />
                    <span className="text-[12px] font-bold">Loading…</span>
                  </div>
                </td></tr>
              ) : filteredRecords.length === 0 ? (
                <tr><td colSpan={isAdmin ? 7 : 6} className="px-5 py-12 text-center text-[12px] text-neutral-600">No records for this month</td></tr>
              ) : filteredRecords.map(record => (
                <tr key={record.id} className="hover:bg-white/3">
                  <td className="px-5 py-3 font-mono text-neutral-300">{record.date}</td>
                  {isAdmin && (
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                          <span className="text-[9px] font-extrabold text-indigo-300">
                            {(record.profiles as any)?.full_name?.charAt(0) ?? '?'}
                          </span>
                        </div>
                        <div>
                          <p className="font-bold text-white">{(record.profiles as any)?.full_name ?? '—'}</p>
                          <p className="text-[10px] text-neutral-500">{(record.profiles as any)?.employee_id}</p>
                        </div>
                      </div>
                    </td>
                  )}
                  <td className="px-5 py-3 font-mono text-neutral-300">
                    {record.check_in ? new Date(record.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                  </td>
                  <td className="px-5 py-3 font-mono text-neutral-300">
                    {record.check_out ? new Date(record.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                  </td>
                  <td className="px-5 py-3 font-bold text-white font-mono">{record.work_hours ? `${record.work_hours}h` : '—'}</td>
                  <td className="px-5 py-3 font-mono text-neutral-400">{record.extra_hours ? `+${record.extra_hours}h` : '—'}</td>
                  <td className="px-5 py-3"><StatusBadge status={record.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
