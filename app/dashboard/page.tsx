import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Profile, Attendance, LeaveRequest } from '@/lib/types';
import { Users, CalendarCheck, CalendarOff, Clock, CheckCircle, XCircle, AlertCircle, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:   'bg-amber-50 text-amber-700 border-amber-200',
    approved:  'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected:  'bg-rose-50 text-rose-700 border-rose-200',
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

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) redirect('/auth/login');

  const today = new Date().toISOString().split('T')[0];
  const firstName = profile.full_name?.split(' ')[0] || 'Colleague';

  if (profile.role === 'admin') {
    // Admin: fetch aggregate data
    const [{ count: totalEmployees }, { data: todayAttendance }, { count: pendingLeavesCount }, { data: recentLeaves }] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'employee').eq('status', 'active'),
      supabase.from('attendance').select('status').eq('date', today),
      supabase.from('leave_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('leave_requests').select('*, profiles(full_name, employee_id, avatar_url)').order('created_at', { ascending: false }).limit(5),
    ]);

    const presentToday = todayAttendance?.filter(a => a.status === 'present').length ?? 0;
    const absentToday = todayAttendance?.filter(a => a.status === 'absent').length ?? 0;

    const stats = [
      { num: 'i.', label: 'Total Team', value: totalEmployees ?? 0, desc: 'Active members registered', icon: Users, href: '/dashboard/employees' },
      { num: 'ii.', label: 'Present Today', value: presentToday, desc: 'Logged attendance', icon: CheckCircle, href: '/dashboard/attendance' },
      { num: 'iii.', label: 'Pending Leaves', value: pendingLeavesCount ?? 0, desc: 'Awaiting review', icon: AlertCircle, href: '/dashboard/time-off' },
      { num: 'iv.', label: 'Absent Today', value: absentToday, desc: 'Unregistered status', icon: XCircle, href: '/dashboard/attendance' },
    ];

    return (
      <div className="p-6 sm:p-10 max-w-7xl mx-auto">
        {/* Editorial Header */}
        <div className="mb-10">
          <span className="eyebrow mb-2">Executive Workspace</span>
          <h1 className="editorial-title text-3xl sm:text-5xl text-[#1B1B24] mt-1">
            Good morning, <span className="editorial-italic text-[#C92A2A]">{firstName}</span>
          </h1>
          <p className="text-[15px] text-[#68717C] mt-2 font-light max-w-2xl">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · Real-time attendance tracking, leave adjudication, and team payroll.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {stats.map(({ num, label, value, desc, icon: Icon, href }) => (
            <Link
              key={label}
              href={href}
              className="atelier-card p-6 group relative overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <span className="font-editorial text-xl italic text-[#9B72CB]">{num}</span>
                  <div className="p-2 rounded bg-[#E0F2FE]/50 text-[#1B1B24] group-hover:text-[#C92A2A] group-hover:bg-[#E0F2FE] transition-colors">
                    <Icon size={16} />
                  </div>
                </div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#68717C] mb-1">
                  {label}
                </p>
                <p className="text-4xl font-bold text-[#1B1B24] tracking-tight">{value}</p>
              </div>
              <p className="text-[11px] text-[#94A3B8] font-light mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between">
                <span>{desc}</span>
                <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform text-[#C92A2A]" />
              </p>
            </Link>
          ))}
        </div>

        {/* Editorial Quote Banner */}
        <div className="band-slice p-8 mb-10">
          <span className="font-editorial text-4xl text-[#9B72CB] leading-none block mb-1">“</span>
          <p className="big-quote text-[#1B1B24]">
            A team thrives in quiet clarity: <span className="editorial-italic text-[#C92A2A]">every hour recognized, every absence aligned.</span>
          </p>
          <p className="text-[12px] font-semibold tracking-wider uppercase text-[#68717C] mt-3">
            Dayflow Human Resource Atelier · Operational Directive
          </p>
        </div>

        {/* Recent Leave Requests */}
        <div className="atelier-card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 border-b border-[#D6E4EF] bg-[#F8FAFC]">
            <div>
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#1B1B24]">Recent Leave Submissions</h2>
              <p className="text-[12px] text-[#68717C] font-light mt-0.5">Pending employee time-off review queue</p>
            </div>
            <Link
              href="/dashboard/time-off"
              className="btn-crimson py-2 text-[11px]"
            >
              Open Approvals Queue <ArrowRight size={13} />
            </Link>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {recentLeaves && recentLeaves.length > 0 ? (
              recentLeaves.map((leave: any) => (
                <div key={leave.id} className="px-6 py-4 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-full bg-[#E0F2FE] border border-[#B8D5E5] flex items-center justify-center shrink-0">
                      <span className="text-[12px] font-bold text-[#1B1B24]">
                        {leave.profiles?.full_name?.charAt(0) ?? '?'}
                      </span>
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold text-[#1B1B24]">{leave.profiles?.full_name ?? 'Colleague'}</p>
                      <p className="text-[12px] text-[#68717C]">
                        <span className="capitalize font-medium text-[#1B1B24]">{leave.leave_type} Leave</span> · {leave.start_date} to {leave.end_date}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={leave.status} />
                    <Link
                      href="/dashboard/time-off"
                      className="text-[12px] font-semibold text-[#C92A2A] hover:underline"
                    >
                      Review →
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-6 py-12 text-center text-[13px] text-[#68717C]">
                All leave applications have been reviewed.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Employee dashboard
  const [{ data: todayAtt }, { data: myLeaves }, { data: leaveBalances }] = await Promise.all([
    supabase.from('attendance').select('*').eq('employee_id', user.id).eq('date', today).maybeSingle(),
    supabase.from('leave_requests').select('*').eq('employee_id', user.id).order('created_at', { ascending: false }).limit(3),
    supabase.from('leave_balances').select('*').eq('employee_id', user.id),
  ]);

  const isCheckedIn = todayAtt?.check_in && !todayAtt?.check_out;
  const isCheckedOut = todayAtt?.check_in && todayAtt?.check_out;

  const quickCards = [
    { label: 'My Resume',   href: `/dashboard/profile/${user.id}`, icon: '👤', desc: 'Contact details & credentials' },
    { label: 'Attendance',  href: '/dashboard/attendance',         icon: '⏱️', desc: 'Check in & work log' },
    { label: 'Time Off',    href: '/dashboard/time-off',           icon: '🌴', desc: 'Apply for leave & balance' },
    { label: 'Payroll',     href: '/dashboard/payroll',            icon: '💰', desc: 'Wage overview & payslips' },
  ];

  return (
    <div className="p-6 sm:p-10 max-w-6xl mx-auto">
      {/* Editorial Header */}
      <div className="mb-10">
        <span className="eyebrow mb-2">Member Workspace</span>
        <h1 className="editorial-title text-3xl sm:text-5xl text-[#1B1B24] mt-1">
          Good morning, <span className="editorial-italic text-[#C92A2A]">{firstName}</span>
        </h1>
        <p className="text-[15px] text-[#68717C] mt-2 font-light">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · Every workday, held in quiet alignment.
        </p>
      </div>

      {/* Check-in Banner */}
      <div className="band-slice p-8 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className={`w-3.5 h-3.5 rounded-full ${isCheckedIn ? 'bg-emerald-500 pulse-green' : isCheckedOut ? 'bg-indigo-500' : 'bg-slate-400'}`} />
          <div>
            <p className="text-[15px] font-bold text-[#1B1B24]">
              {isCheckedIn
                ? `Active Work Session · Clocked in at ${new Date(todayAtt.check_in!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : isCheckedOut
                ? `Day Completed · Logged ${todayAtt?.work_hours?.toFixed(1) ?? 0} hours today`
                : 'Not checked in yet today'}
            </p>
            <p className="text-[13px] text-[#68717C] font-light mt-0.5">
              {isCheckedIn
                ? 'Your shift is active and calculating duration in real-time.'
                : isCheckedOut
                ? 'Attendance registered successfully for today.'
                : 'Click below to begin logging your daily work duration.'}
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/attendance"
          className="btn-crimson shrink-0 self-start sm:self-auto text-[12px]"
        >
          {isCheckedIn ? 'Clock Out →' : isCheckedOut ? 'View Timesheet' : 'Clock In →'}
        </Link>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {quickCards.map(card => (
          <Link
            key={card.label}
            href={card.href}
            className="atelier-card p-6 group hover:bg-[#E0F2FE]/40 flex flex-col justify-between"
          >
            <div>
              <span className="text-3xl mb-3 block">{card.icon}</span>
              <p className="text-[14px] font-bold text-[#1B1B24] group-hover:text-[#C92A2A] transition-colors">{card.label}</p>
              <p className="text-[12px] text-[#68717C] mt-1 font-light">{card.desc}</p>
            </div>
            <span className="text-[12px] font-semibold text-[#C92A2A] mt-4 pt-3 border-t border-[#F1F5F9] inline-flex items-center gap-1">
              Open <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>
        ))}
      </div>

      {/* Split Grid: Leave Balances + Recent Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Leave Balances */}
        <div className="atelier-card p-6 sm:p-8">
          <div className="mb-5 pb-3 border-b border-[#F1F5F9]">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#1B1B24]">Annual Leave Allocation</h2>
            <p className="text-[12px] text-[#68717C] font-light">Remaining time-off entitlement</p>
          </div>
          <div className="flex flex-col gap-5">
            {leaveBalances && leaveBalances.length > 0 ? (
              leaveBalances.map(lb => {
                const pct = lb.total_days > 0 ? ((lb.total_days - lb.used_days) / lb.total_days) * 100 : 100;
                const colors: Record<string, string> = {
                  paid: 'bg-emerald-500',
                  sick: 'bg-amber-500',
                  unpaid: 'bg-slate-400',
                };
                return (
                  <div key={lb.id}>
                    <div className="flex justify-between mb-2 text-[13px]">
                      <span className="font-semibold text-[#1B1B24] capitalize">{lb.leave_type} Leave</span>
                      <span className="text-[#68717C]">
                        <strong className="text-[#1B1B24] font-bold">{lb.total_days - lb.used_days}</strong> / {lb.total_days} days left
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div
                        className={`h-full ${colors[lb.leave_type] ?? 'bg-[#C92A2A]'} progress-fill`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-[13px] text-[#68717C] py-6 text-center">No leave balance records available.</p>
            )}
          </div>
        </div>

        {/* Recent Leave Requests */}
        <div className="atelier-card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 border-b border-[#D6E4EF] bg-[#F8FAFC]">
            <div>
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#1B1B24]">My Leave Requests</h2>
              <p className="text-[12px] text-[#68717C] font-light">Recent applications & status</p>
            </div>
            <Link
              href="/dashboard/time-off"
              className="text-[12px] font-semibold text-[#C92A2A] hover:underline inline-flex items-center gap-1"
            >
              Apply <ArrowRight size={13} />
            </Link>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {myLeaves && myLeaves.length > 0 ? (
              myLeaves.map((leave: LeaveRequest) => (
                <div key={leave.id} className="px-6 py-4 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors">
                  <div>
                    <p className="text-[14px] font-semibold text-[#1B1B24] capitalize">{leave.leave_type} Leave</p>
                    <p className="text-[12px] text-[#68717C]">{leave.start_date} → {leave.end_date}</p>
                  </div>
                  <StatusBadge status={leave.status} />
                </div>
              ))
            ) : (
              <div className="px-6 py-10 text-center">
                <p className="text-[13px] text-[#68717C]">No pending or recent leave requests.</p>
                <Link href="/dashboard/time-off" className="text-[12px] text-[#C92A2A] font-semibold mt-2 inline-block hover:underline">
                  Submit a new request →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
