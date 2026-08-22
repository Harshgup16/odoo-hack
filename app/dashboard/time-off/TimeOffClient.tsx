'use client';
import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { LeaveRequest, LeaveBalance, Profile, Holiday } from '@/lib/types';
import { X, Loader2, Check, XCircle, Plus } from 'lucide-react';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:  'bg-amber-500/15 text-amber-400 border-amber-500/30',
    approved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    rejected: 'bg-red-500/15 text-red-400 border-red-500/30',
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border ${map[status] ?? ''}`}>
      {status}
    </span>
  );
}

interface TimeOffClientProps { currentUser: Profile; holidays: Holiday[]; }

export function TimeOffClient({ currentUser, holidays }: TimeOffClientProps) {
  const supabase = createClient();
  const isAdmin = currentUser.role === 'admin';

  const [requests, setRequests] = useState<(LeaveRequest & { profiles?: Profile })[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [form, setForm] = useState({ leave_type: 'paid', start_date: '', end_date: '', remarks: '' });
  const [formLoading, setFormLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchData = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('leave_requests').select('*, profiles(id, full_name, employee_id, avatar_url)').order('created_at', { ascending: false });
    if (!isAdmin) q = q.eq('employee_id', currentUser.id);
    const { data } = await q;
    setRequests(data as any ?? []);

    if (!isAdmin) {
      const { data: bal } = await supabase.from('leave_balances').select('*').eq('employee_id', currentUser.id);
      setBalances(bal ?? []);
    }
    setLoading(false);
  }, [isAdmin, currentUser.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function submitLeave() {
    if (!form.start_date || !form.end_date) return;
    setFormLoading(true);
    await supabase.from('leave_requests').insert({
      employee_id: currentUser.id,
      leave_type: form.leave_type,
      start_date: form.start_date,
      end_date: form.end_date,
      remarks: form.remarks,
    });
    setForm({ leave_type: 'paid', start_date: '', end_date: '', remarks: '' });
    setShowModal(false);
    setFormLoading(false);
    fetchData();
  }

  async function handleApprove(id: string) {
    setProcessing(id);
    await supabase.from('leave_requests').update({ status: 'approved', reviewed_by: currentUser.id, reviewed_at: new Date().toISOString() }).eq('id', id);
    setProcessing(null);
    fetchData();
  }

  async function handleReject(id: string) {
    setProcessing(id);
    await supabase.from('leave_requests').update({ status: 'rejected', reviewed_by: currentUser.id, reviewed_at: new Date().toISOString() }).eq('id', id);
    setProcessing(null);
    fetchData();
  }

  const filtered = requests.filter(r => {
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchSearch = !searchQuery || (r.profiles as any)?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-bold mb-1">
            {isAdmin ? 'Admin · Leave Approvals' : 'My Time Off'}
          </p>
          <h2 className="text-xl font-extrabold text-white">Time Off</h2>
        </div>
        {!isAdmin && (
          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-extrabold tracking-widest uppercase rounded-sm cursor-pointer active:scale-[0.98]">
            <Plus size={13} /> New Request
          </button>
        )}
      </div>

      {/* Employee: Leave balances */}
      {!isAdmin && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          {['paid', 'sick', 'unpaid'].map(type => {
            const bal = balances.find(b => b.leave_type === type);
            const remaining = (bal?.total_days ?? 0) - (bal?.used_days ?? 0);
            const pct = bal?.total_days ? (remaining / bal.total_days) * 100 : 100;
            const colors: Record<string, { bar: string; text: string }> = {
              paid: { bar: 'bg-emerald-500', text: 'text-emerald-400' },
              sick: { bar: 'bg-amber-500', text: 'text-amber-400' },
              unpaid: { bar: 'bg-neutral-500', text: 'text-neutral-400' },
            };
            return (
              <div key={type} className="bg-[#121215] border border-white/10 rounded-lg p-4">
                <div className="flex justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 capitalize">{type} Leave</span>
                  <span className={`text-[12px] font-extrabold font-mono ${colors[type].text}`}>{remaining} days</span>
                </div>
                <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                  <div className={`h-full ${colors[type].bar} progress-fill`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[10px] text-neutral-600 mt-1.5 font-bold">{remaining} of {bal?.total_days ?? 0} remaining</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4">
        {isAdmin && (
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search employee…"
            className="text-[12px] px-3 py-1.5 rounded-sm bg-[#121215] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60 w-52" />
        )}
        {(['all', 'pending', 'approved', 'rejected'] as const).map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-sm cursor-pointer ${
              statusFilter === s
                ? s === 'all' ? 'bg-white/15 text-white' :
                  s === 'pending' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' :
                  s === 'approved' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' :
                  'bg-red-500/15 text-red-400 border border-red-500/30'
                : 'text-neutral-500 hover:text-white'
            }`}>
            {s}
          </button>
        ))}
      </div>

      {/* Leave Requests Table */}
      <div className="bg-[#121215] border border-white/10 rounded-lg overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-white/8">
                {isAdmin && <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Employee</th>}
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Type</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Start</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">End</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Remarks</th>
                <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Status</th>
                {isAdmin && <th className="px-5 py-3 text-left text-[10px] font-extrabold uppercase tracking-[0.15em] text-neutral-500">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={isAdmin ? 7 : 5} className="px-5 py-12 text-center">
                  <div className="flex items-center justify-center gap-2 text-neutral-500">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Loading…</span>
                  </div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={isAdmin ? 7 : 5} className="px-5 py-12 text-center text-[12px] text-neutral-600">No leave requests found</td></tr>
              ) : filtered.map(req => (
                <tr key={req.id} className="hover:bg-white/3">
                  {isAdmin && (
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                          <span className="text-[9px] font-extrabold text-indigo-300">
                            {(req.profiles as any)?.full_name?.charAt(0) ?? '?'}
                          </span>
                        </div>
                        <span className="font-bold text-white">{(req.profiles as any)?.full_name ?? '—'}</span>
                      </div>
                    </td>
                  )}
                  <td className="px-5 py-3 text-neutral-300 font-bold capitalize">{req.leave_type}</td>
                  <td className="px-5 py-3 font-mono text-neutral-400">{req.start_date}</td>
                  <td className="px-5 py-3 font-mono text-neutral-400">{req.end_date}</td>
                  <td className="px-5 py-3 text-neutral-500 max-w-48 truncate">{req.remarks || '—'}</td>
                  <td className="px-5 py-3"><StatusBadge status={req.status} /></td>
                  {isAdmin && (
                    <td className="px-5 py-3">
                      {req.status === 'pending' ? (
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => handleApprove(req.id)} disabled={processing === req.id}
                            className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-sm bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 cursor-pointer disabled:opacity-50">
                            {processing === req.id ? <Loader2 size={10} className="animate-spin" /> : <Check size={10} />} Approve
                          </button>
                          <button onClick={() => handleReject(req.id)} disabled={processing === req.id}
                            className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-sm bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/25 cursor-pointer disabled:opacity-50">
                            <XCircle size={10} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-neutral-600 font-bold capitalize">{req.status}</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Holidays sidebar */}
      {!isAdmin && holidays.length > 0 && (
        <div className="mt-4 bg-[#121215] border border-white/10 rounded-lg p-5">
          <h3 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-neutral-500 mb-3">Upcoming Holidays</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {holidays.map(h => (
              <div key={h.id} className="flex items-center gap-2.5 px-3 py-2 rounded-sm bg-white/3 border border-white/5">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-white">{h.name}</p>
                  <p className="text-[10px] text-neutral-500 font-bold">{h.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Leave Request Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#121215] border border-white/15 rounded-lg w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-neutral-400">New Leave Request</h3>
              <button onClick={() => setShowModal(false)} className="text-neutral-500 hover:text-white cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500">Leave Type</label>
                <div className="flex gap-2">
                  {(['paid', 'sick', 'unpaid'] as const).map(t => (
                    <button key={t} onClick={() => setForm(f => ({ ...f, leave_type: t }))}
                      className={`flex-1 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm border cursor-pointer capitalize ${
                        form.leave_type === t
                          ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                          : 'bg-transparent border-neutral-800 text-neutral-500 hover:border-neutral-600'
                      }`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500">Start Date</label>
                  <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                    className="text-[13px] px-3 py-2.5 rounded-sm bg-[#09090b] border border-neutral-800 text-white focus:border-indigo-500/60 [color-scheme:dark]" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500">End Date</label>
                  <input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
                    className="text-[13px] px-3 py-2.5 rounded-sm bg-[#09090b] border border-neutral-800 text-white focus:border-indigo-500/60 [color-scheme:dark]" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500">Remarks</label>
                <textarea value={form.remarks} onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
                  rows={3} placeholder="Optional reason…"
                  className="text-[13px] px-3 py-2.5 rounded-sm bg-[#09090b] border border-neutral-800 text-white placeholder:text-neutral-600 focus:border-indigo-500/60 resize-none" />
              </div>

              <div className="flex gap-2 mt-2">
                <button onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 text-[11px] font-extrabold uppercase tracking-wider rounded-sm border border-white/15 text-neutral-400 hover:text-white cursor-pointer">
                  Discard
                </button>
                <button onClick={submitLeave} disabled={formLoading || !form.start_date || !form.end_date}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-extrabold uppercase tracking-wider rounded-sm bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer disabled:opacity-60">
                  {formLoading && <Loader2 size={12} className="animate-spin" />}
                  Submit Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
