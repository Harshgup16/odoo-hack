'use client';
import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { LeaveRequest, LeaveBalance, Profile, Holiday } from '@/lib/types';
import { X, Loader2, Check, XCircle, Plus, Calendar, Filter } from 'lucide-react';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:   'bg-amber-50 text-amber-700 border-amber-200',
    approved:  'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected:  'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded border ${map[status] ?? 'bg-slate-50 text-slate-600 border-slate-200'}`}>
      {status}
    </span>
  );
}

interface TimeOffClientProps {
  currentUser: Profile;
  holidays: Holiday[];
  initialRequests?: (LeaveRequest & { profiles?: Profile })[];
  initialBalances?: LeaveBalance[];
}

export function TimeOffClient({
  currentUser,
  holidays,
  initialRequests = [],
  initialBalances = [],
}: TimeOffClientProps) {
  const supabase = createClient();
  const isAdmin = currentUser.role === 'admin';

  const [requests, setRequests] = useState<(LeaveRequest & { profiles?: Profile })[]>(initialRequests);
  const [balances, setBalances] = useState<LeaveBalance[]>(initialBalances);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [form, setForm] = useState({ leave_type: 'paid', start_date: '', end_date: '', remarks: '' });
  const [formLoading, setFormLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchData = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('leave_requests')
      .select('*, profiles!employee_id(id, full_name, employee_id, avatar_url)')
      .order('created_at', { ascending: false });

    if (!isAdmin) q = q.eq('employee_id', currentUser.id);

    const { data, error } = await q;

    if (error || !data) {
      // Fallback query if embedded join encounters PostgREST ambiguity
      let fallbackQ = supabase
        .from('leave_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (!isAdmin) fallbackQ = fallbackQ.eq('employee_id', currentUser.id);
      const { data: fallbackData } = await fallbackQ;
      setRequests((fallbackData as any) ?? []);
    } else {
      setRequests((data as any) ?? []);
    }

    if (!isAdmin) {
      const { data: bal } = await supabase.from('leave_balances').select('*').eq('employee_id', currentUser.id);
      if (bal) setBalances(bal);
    }
    setLoading(false);
  }, [isAdmin, currentUser.id]);

  useEffect(() => {
    // Refresh client data if needed
    fetchData();
  }, [fetchData]);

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
    await supabase
      .from('leave_requests')
      .update({
        status: 'approved',
        reviewed_by: currentUser.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id);
    setProcessing(null);
    fetchData();
  }

  async function handleReject(id: string) {
    setProcessing(id);
    await supabase
      .from('leave_requests')
      .update({
        status: 'rejected',
        reviewed_by: currentUser.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id);
    setProcessing(null);
    fetchData();
  }

  const filtered = requests.filter(r => {
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const empName = (r.profiles as any)?.full_name || currentUser.full_name || '';
    const empId = (r.profiles as any)?.employee_id || currentUser.employee_id || '';
    const matchSearch =
      !searchQuery ||
      empName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      empId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <span className="eyebrow mb-2">
            {isAdmin ? 'Review & Approvals' : 'Personal Time Off'}
          </span>
          <h1 className="editorial-title text-3xl sm:text-5xl text-[#1B1B24] mt-1">
            Leave & <span className="editorial-italic text-[#C92A2A]">Absence Management</span>
          </h1>
          <p className="text-[15px] text-[#68717C] mt-2 font-light">
            Entitlements, leave applications, and holiday calendar.
          </p>
        </div>

        {!isAdmin && (
          <button
            onClick={() => setShowModal(true)}
            className="btn-crimson shrink-0 self-start sm:self-auto text-[12px]"
          >
            <Plus size={14} /> Apply for Leave
          </button>
        )}
      </div>

      {/* Employee Leave Balance Cards */}
      {!isAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          {['paid', 'sick', 'unpaid'].map((type, idx) => {
            const bal = balances.find(b => b.leave_type === type);
            const total = bal?.total_days ?? (type === 'paid' ? 24 : type === 'sick' ? 10 : 0);
            const used = bal?.used_days ?? 0;
            const remaining = total - used;
            const pct = total > 0 ? (remaining / total) * 100 : 100;
            const numerals = ['i.', 'ii.', 'iii.'];
            const colors: Record<string, { bar: string; text: string }> = {
              paid: { bar: 'bg-emerald-600', text: 'text-emerald-700' },
              sick: { bar: 'bg-amber-600', text: 'text-amber-700' },
              unpaid: { bar: 'bg-slate-500', text: 'text-slate-700' },
            };

            return (
              <div key={type} className="atelier-card p-6 sm:p-8">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#68717C] capitalize">
                    {type} Leave
                  </span>
                  <span className="font-editorial italic text-[#9B72CB]">{numerals[idx]}</span>
                </div>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className={`text-4xl font-bold ${colors[type].text}`}>{remaining}</span>
                  <span className="text-[13px] font-medium text-[#68717C]">/ {total} days remaining</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div
                    className={`h-full ${colors[type].bar} progress-fill`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filter and Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-2 flex-wrap">
          {(['all', 'pending', 'approved', 'rejected'] as const).map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-4 py-2 text-[11px] font-semibold uppercase tracking-wider rounded border transition-colors cursor-pointer ${
                statusFilter === s
                  ? 'bg-[#C92A2A] text-white border-[#C92A2A] shadow-xs'
                  : 'bg-white text-[#68717C] border-[#D6E4EF] hover:bg-[#E0F2FE]/50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {isAdmin && (
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter by colleague name or ID…"
            className="input-atelier max-w-xs text-[12px]"
          />
        )}
      </div>

      {/* Leave Requests Table */}
      <div className="atelier-card overflow-hidden mb-10">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#D6E4EF] bg-[#F8FAFC]">
                {isAdmin && <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Colleague</th>}
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Type</th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Start Date</th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">End Date</th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Remarks</th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Status</th>
                {isAdmin && <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] bg-white">
              {loading && requests.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 5} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center gap-2 text-[#68717C]">
                      <Loader2 size={16} className="animate-spin text-[#C92A2A]" />
                      <span className="text-[13px] font-medium">Loading requests…</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 5} className="px-6 py-12 text-center text-[13px] text-[#68717C]">
                    No leave requests found.
                  </td>
                </tr>
              ) : (
                filtered.map(req => {
                  const colleagueName = (req.profiles as any)?.full_name || currentUser.full_name || 'Colleague';
                  const colleagueId = (req.profiles as any)?.employee_id || currentUser.employee_id || '';

                  return (
                    <tr key={req.id} className="hover:bg-[#F8FAFC] transition-colors">
                      {isAdmin && (
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#E0F2FE] border border-[#B8D5E5] flex items-center justify-center shrink-0">
                              <span className="text-[10px] font-bold text-[#1B1B24]">
                                {colleagueName.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="font-semibold text-[#1B1B24]">{colleagueName}</p>
                              <p className="text-[10px] text-[#68717C] uppercase tracking-wider">{colleagueId}</p>
                            </div>
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 font-semibold text-[#1B1B24] capitalize">{req.leave_type}</td>
                      <td className="px-6 py-4 text-[#68717C] font-mono">{req.start_date}</td>
                      <td className="px-6 py-4 text-[#68717C] font-mono">{req.end_date}</td>
                      <td className="px-6 py-4 text-[#68717C] max-w-xs truncate">{req.remarks || '—'}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={req.status} />
                      </td>
                      {isAdmin && (
                        <td className="px-6 py-4">
                          {req.status === 'pending' ? (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleApprove(req.id)}
                                disabled={processing === req.id}
                                className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer flex items-center gap-1"
                              >
                                {processing === req.id ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />} Approve
                              </button>
                              <button
                                onClick={() => handleReject(req.id)}
                                disabled={processing === req.id}
                                className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider rounded bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer flex items-center gap-1"
                              >
                                <XCircle size={11} /> Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-[12px] text-[#94A3B8] font-medium capitalize">{req.status}</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Holiday Calendar */}
      {holidays.length > 0 && (
        <div className="atelier-card p-6 sm:p-8">
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#F1F5F9]">
            <div>
              <span className="eyebrow mb-1">Company Calendar</span>
              <h2 className="editorial-title text-2xl text-[#1B1B24]">Observed Holidays</h2>
            </div>
            <span className="text-[12px] text-[#68717C] font-medium">{holidays.length} upcoming events</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {holidays.map(h => (
              <div key={h.id} className="p-4 rounded bg-[#F8FAFC] border border-[#D6E4EF] flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full bg-[#C92A2A] shrink-0" />
                <div>
                  <p className="text-[13px] font-bold text-[#1B1B24]">{h.name}</p>
                  <p className="text-[11px] text-[#68717C] font-medium mt-0.5">{h.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Leave Application Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-[#1B1B24]/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-[#D6E4EF] rounded-xl w-full max-w-md p-6 sm:p-8 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#F1F5F9]">
              <div>
                <span className="eyebrow mb-1">Application</span>
                <h3 className="editorial-title text-2xl text-[#1B1B24]">Submit Leave Request</h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-[#68717C] hover:text-[#1B1B24] transition-colors p-1 rounded hover:bg-[#F8FAFC]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                  Leave Category
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['paid', 'sick', 'unpaid'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, leave_type: t }))}
                      className={`py-2 text-[12px] font-semibold uppercase tracking-wider rounded border transition-all cursor-pointer capitalize ${
                        form.leave_type === t
                          ? 'bg-[#E0F2FE] border-[#B8D5E5] text-[#C92A2A]'
                          : 'bg-white border-[#D6E4EF] text-[#68717C] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                    className="input-atelier"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
                    className="input-atelier"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold tracking-wider uppercase text-[#68717C]">
                  Remarks & Notes
                </label>
                <textarea
                  value={form.remarks}
                  onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
                  rows={3}
                  placeholder="Optional context for this leave..."
                  className="input-atelier resize-none"
                />
              </div>

              <div className="flex items-center gap-3 mt-4 pt-4 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary flex-1 py-2.5"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={submitLeave}
                  disabled={formLoading || !form.start_date || !form.end_date}
                  className="btn-crimson flex-1 py-2.5"
                >
                  {formLoading && <Loader2 size={14} className="animate-spin" />}
                  Submit Application
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
