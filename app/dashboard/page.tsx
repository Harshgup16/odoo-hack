import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Profile, Attendance, LeaveRequest } from '@/lib/types';
import { Users, CalendarCheck, CalendarOff, TrendingUp, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:  'bg-amber-500/15 text-amber-400 border-amber-500/30',
    approved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    rejected: 'bg-red-500/15 text-red-400 border-red-500/30',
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

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) redirect('/auth/login');

  const today = new Date().toISOString().split('T')[0];

  if (profile.role === 'admin') {
    // Admin: fetch aggregate data
    const [{ count: totalEmployees }, { data: todayAttendance }, { data: pendingLeaves }, { data: recentLeaves }] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'employee').eq('status', 'active'),
      supabase.from('attendance').select('status').eq('date', today),
      supabase.from('leave_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('leave_requests').select('*, profiles(full_name, employee_id, avatar_url)').order('created_at', { ascending: false }).limit(5),
    ]);

    const presentToday = todayAttendance?.filter(a => a.status === 'present').length ?? 0;

    return (
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-bold mb-1">Admin Dashboard</p>
          <h2 className="text-2xl font-extrabold text-white">Good morning, {profile.full_name.split(' ')[0]} 👋</h2>
          <p className="text-[13px] text-neutral-500 mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Employees', value: totalEmployees ?? 0, icon: Users, color: 'indigo', href: '/dashboard/employees' },
            { label: 'Present Today', value: presentToday, icon: CheckCircle, color: 'emerald', href: '/dashboard/attendance' },
            { label: 'Pending Leaves', value: (pendingLeaves as any)?.count ?? 0, icon: AlertCircle, color: 'amber', href: '/dashboard/time-off' },
            { label: 'Absent Today', value: (todayAttendance?.filter(a => a.status === 'absent').length ?? 0), icon: XCircle, color: 'red', href: '/dashboard/attendance' },
          ].map(({ label, value, icon: Icon, color, href }) => (
            <Link key={label} href={href}
              className="bg-[#121215] border border-white/10 rounded-lg p-5 hover:border-white/20 group">
              <div className="flex items-start justify-between mb-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500">{label}</p>
                <div className={`p-1.5 rounded-sm bg-${color}-500/10 border border-${color}-500/20 group-hover:bg-${color}-500/15`}>
                  <Icon size={14} className={`text-${color}-400`} />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-white font-mono tabular-nums">{value}</p>
            </Link>
          ))}
        </div>

        {/* Recent Leave Requests */}
        <div className="bg-[#121215] border border-white/10 rounded-lg">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-neutral-400">Recent Leave Requests</h3>
            <Link href="/dashboard/time-off" className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-wider">
              View All →
            </Link>
          </div>
          <div className="divide-y divide-white/5">
            {recentLeaves && recentLeaves.length > 0 ? recentLeaves.map((leave: any) => (
              <div key={leave.id} className="px-5 py-3.5 flex items-center justify-between hover:bg-white/3">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                    <span className="text-[9px] font-extrabold text-indigo-300">
                      {leave.profiles?.full_name?.charAt(0) ?? '?'}
                    </span>
                  </div>
                  <div>
                    <p className="text-[12px] font-bold text-white">{leave.profiles?.full_name ?? 'Unknown'}</p>
                    <p className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">{leave.leave_type} leave · {leave.start_date} → {leave.end_date}</p>
                  </div>
                </div>
                <StatusBadge status={leave.status} />
              </div>
            )) : (
              <div className="px-5 py-8 text-center text-[12px] text-neutral-600">No leave requests yet</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Employee dashboard
  const [{ data: todayAtt }, { data: myLeaves }, { data: leaveBalances }] = await Promise.all([
    supabase.from('attendance').select('*').eq('employee_id', user.id).eq('date', today).single(),
    supabase.from('leave_requests').select('*').eq('employee_id', user.id).order('created_at', { ascending: false }).limit(3),
    supabase.from('leave_balances').select('*').eq('employee_id', user.id),
  ]);

  const isCheckedIn = todayAtt?.check_in && !todayAtt?.check_out;
  const isCheckedOut = todayAtt?.check_in && todayAtt?.check_out;

  const quickCards = [
    { label: 'My Profile',  href: `/dashboard/profile/${user.id}`, icon: '👤', desc: 'View & edit your details' },
    { label: 'Attendance',  href: '/dashboard/attendance',          icon: '📅', desc: 'Track your work hours' },
    { label: 'Leave',       href: '/dashboard/time-off',            icon: '🌴', desc: 'Apply for time off' },
    { label: 'Payroll',     href: '/dashboard/payroll',             icon: '💰', desc: 'View salary details' },
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-bold mb-1">Employee Dashboard</p>
        <h2 className="text-2xl font-extrabold text-white">Good morning, {profile.full_name.split(' ')[0]} 👋</h2>
        <p className="text-[13px] text-neutral-500 mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* Check-in Status Banner */}
      <div className={`mb-6 flex items-center justify-between px-5 py-3.5 rounded-lg border ${
        isCheckedIn
          ? 'bg-emerald-500/8 border-emerald-500/25'
          : isCheckedOut
          ? 'bg-indigo-500/8 border-indigo-500/25'
          : 'bg-[#121215] border-white/10'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-2 h-2 rounded-full ${isCheckedIn ? 'bg-emerald-400 pulse-green' : isCheckedOut ? 'bg-indigo-400' : 'bg-neutral-600'}`} />
          <div>
            <p className="text-[12px] font-bold text-white">
              {isCheckedIn ? `Checked in at ${new Date(todayAtt.check_in!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` :
               isCheckedOut ? `Worked ${todayAtt?.work_hours?.toFixed(1) ?? 0}h today` : 'Not checked in yet'}
            </p>
            <p className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
              {isCheckedIn ? 'Currently working' : isCheckedOut ? 'Day complete' : 'Today · ' + new Date().toLocaleDateString()}
            </p>
          </div>
        </div>
        <Link href="/dashboard/attendance"
          className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider rounded-sm bg-indigo-600 hover:bg-indigo-500 text-white">
          {isCheckedIn ? 'Check Out →' : isCheckedOut ? 'View Details' : 'Check In →'}
        </Link>
      </div>

      {/* Quick Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {quickCards.map(card => (
          <Link key={card.label} href={card.href}
            className="bg-[#121215] border border-white/10 rounded-lg p-5 hover:border-indigo-500/30 hover:bg-indigo-500/5 group">
            <span className="text-2xl mb-3 block">{card.icon}</span>
            <p className="text-[12px] font-extrabold text-white group-hover:text-indigo-300">{card.label}</p>
            <p className="text-[11px] text-neutral-500 mt-0.5">{card.desc}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Leave Balances */}
        <div className="bg-[#121215] border border-white/10 rounded-lg">
          <div className="px-5 py-4 border-b border-white/8">
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-neutral-400">Leave Balance</h3>
          </div>
          <div className="p-5 flex flex-col gap-3">
            {leaveBalances && leaveBalances.length > 0 ? leaveBalances.map(lb => {
              const pct = lb.total_days > 0 ? ((lb.total_days - lb.used_days) / lb.total_days) * 100 : 100;
              const colors: Record<string, string> = { paid: 'bg-emerald-500', sick: 'bg-amber-500', unpaid: 'bg-neutral-500' };
              return (
                <div key={lb.id}>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 capitalize">{lb.leave_type} Leave</span>
                    <span className="text-[11px] font-bold text-white font-mono">{lb.total_days - lb.used_days} / {lb.total_days} days</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                    <div className={`h-full ${colors[lb.leave_type]} progress-fill`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            }) : <p className="text-[12px] text-neutral-600 text-center py-4">No leave balance data</p>}
          </div>
        </div>

        {/* Recent Leave Requests */}
        <div className="bg-[#121215] border border-white/10 rounded-lg">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-neutral-400">My Leave Requests</h3>
            <Link href="/dashboard/time-off" className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-wider">View All →</Link>
          </div>
          <div className="divide-y divide-white/5">
            {myLeaves && myLeaves.length > 0 ? myLeaves.map((leave: LeaveRequest) => (
              <div key={leave.id} className="px-5 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-bold text-white capitalize">{leave.leave_type} Leave</p>
                  <p className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">{leave.start_date} → {leave.end_date}</p>
                </div>
                <StatusBadge status={leave.status} />
              </div>
            )) : (
              <div className="px-5 py-8 text-center">
                <p className="text-[12px] text-neutral-600">No leave requests</p>
                <Link href="/dashboard/time-off" className="text-[11px] text-indigo-400 hover:text-indigo-300 font-bold mt-1 block">Apply Now →</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
