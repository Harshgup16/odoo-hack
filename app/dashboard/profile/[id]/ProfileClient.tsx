'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Profile, Salary } from '@/lib/types';
import { Save, Loader2, Edit2, X } from 'lucide-react';

interface Props {
  profile: Profile;
  salary: Salary | null;
  currentUser: Profile;
}

function Field({ label, value, editable, onChange }: {
  label: string; value: string; editable?: boolean; onChange?: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500">{label}</label>
      {editable && onChange ? (
        <input value={value} onChange={e => onChange(e.target.value)}
          className="text-[13px] font-medium text-white bg-[#09090b] border border-neutral-800 focus:border-indigo-500/60 rounded-sm px-3 py-2" />
      ) : (
        <p className="text-[13px] font-medium text-white">{value || '—'}</p>
      )}
    </div>
  );
}

export function ProfileClient({ profile: initial, salary, currentUser }: Props) {
  const [profile, setProfile] = useState(initial);
  const [tab, setTab] = useState<'info' | 'private' | 'salary'>('info');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [salaryData, setSalaryData] = useState(salary);
  const [savingMsg, setSavingMsg] = useState('');

  const isAdmin = currentUser.role === 'admin';
  const isOwnProfile = currentUser.id === profile.id;
  const canEdit = isAdmin || isOwnProfile;

  function set(key: keyof Profile, value: string) {
    setProfile(p => ({ ...p, [key]: value }));
  }
  function setSal(key: keyof Salary, value: number) {
    setSalaryData(s => s ? { ...s, [key]: value } : s);
  }

  async function save() {
    setSaving(true);
    const supabase = createClient();
    const updates: Partial<Profile> = isAdmin
      ? { full_name: profile.full_name, phone: profile.phone, address: profile.address, department: profile.department, designation: profile.designation, location: profile.location, about: profile.about }
      : { phone: profile.phone, address: profile.address, about: profile.about };

    await supabase.from('profiles').update(updates).eq('id', profile.id);

    if (isAdmin && salaryData) {
      await supabase.from('salary').upsert({ ...salaryData, employee_id: profile.id });
    }
    setSaving(false);
    setEditing(false);
    setSavingMsg('Saved!');
    setTimeout(() => setSavingMsg(''), 2000);
  }

  const tabs = [
    { id: 'info', label: 'Resume' },
    { id: 'private', label: 'Private Info' },
    ...(isAdmin || isOwnProfile ? [{ id: 'salary', label: 'Salary' }] : []),
  ] as const;

  // Salary computed values
  const monthly = salaryData?.monthly_wage ?? 0;
  const basic = monthly * (salaryData?.basic_salary_pct ?? 50) / 100;
  const hra = basic * (salaryData?.hra_pct ?? 50) / 100;
  const stdAllowance = monthly * (salaryData?.standard_allowance_pct ?? 16.67) / 100;
  const perfBonus = monthly * (salaryData?.performance_bonus_pct ?? 0) / 100;
  const lta = monthly * (salaryData?.lta_pct ?? 0) / 100;
  const gross = basic + hra + stdAllowance + perfBonus + lta;
  const deductions = (salaryData?.employee_pf ?? 0) + (salaryData?.professional_tax ?? 200);
  const netPay = gross - deductions;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Profile Header */}
      <div className="bg-[#121215] border border-white/10 rounded-lg p-6 mb-4">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="w-16 h-16 rounded-full bg-indigo-600/25 border-2 border-indigo-500/40 flex items-center justify-center shrink-0">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full rounded-full object-cover" />
              ) : (
                <span className="text-xl font-extrabold text-indigo-300">
                  {profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white">{profile.full_name}</h1>
              <p className="text-[12px] text-neutral-500 font-bold">{profile.designation || 'Employee'} {profile.department ? `· ${profile.department}` : ''}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-indigo-600/15 border border-indigo-500/30 text-indigo-400">
                  {profile.employee_id}
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border ${
                  profile.status === 'active'
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                    : 'bg-red-500/15 border-red-500/30 text-red-400'
                }`}>{profile.status}</span>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border ${
                  profile.role === 'admin'
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                    : 'bg-neutral-800 border-neutral-700 text-neutral-400'
                }`}>{profile.role === 'admin' ? 'Admin / HR' : 'Employee'}</span>
              </div>
            </div>
          </div>
          {canEdit && (
            <div className="flex items-center gap-2">
              {savingMsg && <span className="text-[11px] text-emerald-400 font-bold">{savingMsg}</span>}
              {editing ? (
                <>
                  <button onClick={() => setEditing(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider rounded-sm border border-white/15 text-neutral-400 hover:text-white cursor-pointer">
                    <X size={12} /> Cancel
                  </button>
                  <button onClick={save} disabled={saving}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider rounded-sm bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer disabled:opacity-60">
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                    Save
                  </button>
                </>
              ) : (
                <button onClick={() => setEditing(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider rounded-sm border border-white/15 text-neutral-400 hover:text-white hover:border-white/30 cursor-pointer">
                  <Edit2 size={12} /> Edit
                </button>
              )}
            </div>
          )}
        </div>

        {/* Contact Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Field label="Email" value={profile.email} />
          <Field label="Phone" value={profile.phone ?? ''} editable={editing} onChange={v => set('phone', v)} />
          <Field label="Location" value={profile.location ?? ''} editable={editing && isAdmin} onChange={v => set('location', v)} />
          <Field label="Joined" value={profile.date_of_joining ?? ''} editable={editing && isAdmin} onChange={v => set('date_of_joining', v)} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-4 border-b border-white/8">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id as any)}
            className={`px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-wider border-b-2 -mb-px cursor-pointer ${
              tab === t.id
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-neutral-500 hover:text-white'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Resume / Info */}
      {tab === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#121215] border border-white/10 rounded-lg p-5">
            <h3 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-neutral-500 mb-4">About</h3>
            {editing ? (
              <textarea value={profile.about ?? ''} onChange={e => set('about', e.target.value)} rows={4}
                placeholder="Write about yourself…"
                className="w-full text-[13px] text-white bg-[#09090b] border border-neutral-800 focus:border-indigo-500/60 rounded-sm px-3 py-2 resize-none" />
            ) : (
              <p className="text-[13px] text-neutral-400 leading-relaxed">{profile.about || 'No description yet.'}</p>
            )}
          </div>
          <div className="bg-[#121215] border border-white/10 rounded-lg p-5">
            <h3 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-neutral-500 mb-4">Job Details</h3>
            <div className="flex flex-col gap-3">
              <Field label="Department" value={profile.department ?? ''} editable={editing && isAdmin} onChange={v => set('department', v)} />
              <Field label="Designation" value={profile.designation ?? ''} editable={editing && isAdmin} onChange={v => set('designation', v)} />
              <Field label="Address" value={profile.address ?? ''} editable={editing} onChange={v => set('address', v)} />
            </div>
          </div>
        </div>
      )}

      {/* Tab: Private Info */}
      {tab === 'private' && (
        <div className="bg-[#121215] border border-white/10 rounded-lg p-5">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            <Field label="Full Name" value={profile.full_name} editable={editing && isAdmin} onChange={v => set('full_name', v)} />
            <Field label="Employee ID" value={profile.employee_id} />
            <Field label="Email" value={profile.email} />
            <Field label="Role" value={profile.role} />
            <Field label="Status" value={profile.status} />
            <Field label="Date of Joining" value={profile.date_of_joining ?? ''} editable={editing && isAdmin} onChange={v => set('date_of_joining', v)} />
          </div>
        </div>
      )}

      {/* Tab: Salary */}
      {tab === 'salary' && salaryData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Salary inputs */}
          <div className="bg-[#121215] border border-white/10 rounded-lg p-5">
            <h3 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-neutral-500 mb-4">Configuration</h3>
            <div className="flex flex-col gap-3">
              {[
                { label: 'Monthly Wage (₹)', key: 'monthly_wage' as keyof Salary },
                { label: 'Basic Salary (%)', key: 'basic_salary_pct' as keyof Salary },
                { label: 'HRA (%)', key: 'hra_pct' as keyof Salary },
                { label: 'Standard Allowance (%)', key: 'standard_allowance_pct' as keyof Salary },
                { label: 'Performance Bonus (%)', key: 'performance_bonus_pct' as keyof Salary },
                { label: 'Employee PF (₹)', key: 'employee_pf' as keyof Salary },
                { label: 'Professional Tax (₹)', key: 'professional_tax' as keyof Salary },
              ].map(({ label, key }) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500">{label}</label>
                  {editing && isAdmin ? (
                    <input type="number" value={salaryData[key] as number} onChange={e => setSal(key, parseFloat(e.target.value) || 0)}
                      className="text-[13px] font-medium text-white bg-[#09090b] border border-neutral-800 focus:border-indigo-500/60 rounded-sm px-3 py-2" />
                  ) : (
                    <p className="text-[13px] font-bold text-white">
                      {key.includes('pct') ? `${salaryData[key]}%` : `₹${Number(salaryData[key]).toLocaleString('en-IN')}`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Salary breakdown */}
          <div className="bg-[#121215] border border-white/10 rounded-lg p-5">
            <h3 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-neutral-500 mb-4">Monthly Breakdown</h3>
            <div className="flex flex-col gap-2">
              {[
                { label: 'Basic Salary', value: basic, color: 'text-white' },
                { label: 'HRA', value: hra, color: 'text-white' },
                { label: 'Standard Allowance', value: stdAllowance, color: 'text-white' },
                { label: 'Performance Bonus', value: perfBonus, color: 'text-white' },
                { label: 'LTA', value: lta, color: 'text-white' },
              ].map(row => (
                <div key={row.label} className="flex justify-between py-1.5 border-b border-white/5">
                  <span className="text-[12px] text-neutral-400">{row.label}</span>
                  <span className={`text-[12px] font-bold font-mono ${row.color}`}>₹{row.value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </div>
              ))}
              <div className="flex justify-between py-1.5 border-b border-white/5">
                <span className="text-[12px] font-bold text-emerald-400">Gross Pay</span>
                <span className="text-[12px] font-bold font-mono text-emerald-400">₹{gross.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
              </div>
              {[
                { label: 'Employee PF', value: salaryData.employee_pf },
                { label: 'Professional Tax', value: salaryData.professional_tax },
              ].map(row => (
                <div key={row.label} className="flex justify-between py-1.5 border-b border-white/5">
                  <span className="text-[12px] text-red-400">- {row.label}</span>
                  <span className="text-[12px] font-bold font-mono text-red-400">₹{Number(row.value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </div>
              ))}
              <div className="flex justify-between py-2 mt-1">
                <span className="text-[13px] font-extrabold text-white">Net Pay</span>
                <span className="text-[15px] font-extrabold font-mono text-indigo-400">₹{netPay.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
