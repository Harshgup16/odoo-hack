'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Profile, Salary } from '@/lib/types';
import { Save, Loader2, Edit2, X, User, MapPin, Mail, Phone, Calendar, Briefcase, DollarSign } from 'lucide-react';

interface Props {
  profile: Profile;
  salary: Salary | null;
  currentUser: Profile;
}

function Field({
  label,
  value,
  editable,
  onChange,
}: {
  label: string;
  value: string;
  editable?: boolean;
  onChange?: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#68717C]">{label}</label>
      {editable && onChange ? (
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          className="input-atelier text-[13px]"
        />
      ) : (
        <p className="text-[14px] font-medium text-[#1B1B24]">{value || '—'}</p>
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
    setSalaryData(s => (s ? { ...s, [key]: value } : s));
  }

  async function save() {
    setSaving(true);
    const supabase = createClient();
    const updates: Partial<Profile> = isAdmin
      ? {
          full_name: profile.full_name,
          phone: profile.phone,
          address: profile.address,
          department: profile.department,
          designation: profile.designation,
          location: profile.location,
          about: profile.about,
        }
      : { phone: profile.phone, address: profile.address, about: profile.about };

    await supabase.from('profiles').update(updates).eq('id', profile.id);

    if (isAdmin && salaryData) {
      await supabase.from('salary').upsert({ ...salaryData, employee_id: profile.id });
    }
    setSaving(false);
    setEditing(false);
    setSavingMsg('Profile updated!');
    setTimeout(() => setSavingMsg(''), 3000);
  }

  const tabs = [
    { id: 'info', label: 'Resume & About' },
    { id: 'private', label: 'Private Record' },
    ...(isAdmin || isOwnProfile ? [{ id: 'salary', label: 'Salary Structure' }] : []),
  ] as const;

  // Salary computed values
  const monthly = salaryData?.monthly_wage ?? 0;
  const basic = (monthly * (salaryData?.basic_salary_pct ?? 50)) / 100;
  const hra = (basic * (salaryData?.hra_pct ?? 50)) / 100;
  const stdAllowance = (monthly * (salaryData?.standard_allowance_pct ?? 16.67)) / 100;
  const perfBonus = (monthly * (salaryData?.performance_bonus_pct ?? 0)) / 100;
  const lta = (monthly * (salaryData?.lta_pct ?? 0)) / 100;
  const gross = basic + hra + stdAllowance + perfBonus + lta;
  const deductions = (salaryData?.employee_pf ?? 0) + (salaryData?.professional_tax ?? 200);
  const netPay = gross - deductions;

  const initials = profile.full_name
    ? profile.full_name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'DF';

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto">
      {/* Profile Banner */}
      <div className="atelier-card p-6 sm:p-8 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-6">
          <div className="flex items-center gap-5">
            {/* Avatar */}
            <div className="w-20 h-20 rounded-full bg-[#E0F2FE] border-2 border-[#B8D5E5] flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
              ) : (
                <span className="font-editorial text-2xl font-bold text-[#1B1B24]">{initials}</span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h1 className="editorial-title text-2xl sm:text-3xl text-[#1B1B24]">{profile.full_name}</h1>
                <span className="font-editorial text-lg text-[#9B72CB] italic">// {profile.employee_id}</span>
              </div>
              <p className="text-[13px] text-[#68717C] font-medium">
                {profile.designation || 'Team Member'} {profile.department ? `· ${profile.department}` : ''}
              </p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border ${
                    profile.status === 'active'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {profile.status}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border bg-slate-50 border-slate-200 text-slate-700">
                  {profile.role === 'admin' ? 'HR / Administrator' : 'Staff Member'}
                </span>
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2 self-start">
              {savingMsg && <span className="text-[12px] text-emerald-700 font-semibold">{savingMsg}</span>}
              {editing ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="btn-secondary py-2 text-[12px]"
                  >
                    <X size={13} /> Cancel
                  </button>
                  <button
                    type="button"
                    onClick={save}
                    disabled={saving}
                    className="btn-crimson py-2 text-[12px]"
                  >
                    {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                    Save Changes
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="btn-secondary py-2 text-[12px]"
                >
                  <Edit2 size={13} /> Edit Profile
                </button>
              )}
            </div>
          )}
        </div>

        {/* Contact Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#F1F5F9]">
          <Field label="Work Email" value={profile.email} />
          <Field
            label="Phone"
            value={profile.phone ?? ''}
            editable={editing}
            onChange={v => set('phone', v)}
          />
          <Field
            label="Location"
            value={profile.location ?? ''}
            editable={editing && isAdmin}
            onChange={v => set('location', v)}
          />
          <Field
            label="Date of Joining"
            value={profile.date_of_joining ?? ''}
            editable={editing && isAdmin}
            onChange={v => set('date_of_joining', v)}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-[#D6E4EF]">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`relative px-5 py-3 text-[13px] font-semibold tracking-wide transition-colors cursor-pointer ${
              tab === t.id
                ? 'text-[#C92A2A]'
                : 'text-[#68717C] hover:text-[#1B1B24]'
            }`}
          >
            {t.label}
            {tab === t.id && (
              <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#C92A2A] rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Tab: Resume / Info */}
      {tab === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="atelier-card p-6">
            <span className="eyebrow mb-2">Narrative</span>
            <h3 className="editorial-title text-xl text-[#1B1B24] mb-4">About & Bio</h3>
            {editing ? (
              <textarea
                value={profile.about ?? ''}
                onChange={e => set('about', e.target.value)}
                rows={5}
                placeholder="Write a brief professional overview…"
                className="input-atelier resize-none"
              />
            ) : (
              <p className="text-[14px] text-[#68717C] leading-relaxed font-light">
                {profile.about || 'No narrative provided for this colleague.'}
              </p>
            )}
          </div>

          <div className="atelier-card p-6">
            <span className="eyebrow mb-2">Assignment</span>
            <h3 className="editorial-title text-xl text-[#1B1B24] mb-4">Organizational Placement</h3>
            <div className="flex flex-col gap-4">
              <Field
                label="Department"
                value={profile.department ?? ''}
                editable={editing && isAdmin}
                onChange={v => set('department', v)}
              />
              <Field
                label="Designation"
                value={profile.designation ?? ''}
                editable={editing && isAdmin}
                onChange={v => set('designation', v)}
              />
              <Field
                label="Postal Address"
                value={profile.address ?? ''}
                editable={editing}
                onChange={v => set('address', v)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab: Private Info */}
      {tab === 'private' && (
        <div className="atelier-card p-6">
          <span className="eyebrow mb-2">Confidential Record</span>
          <h3 className="editorial-title text-xl text-[#1B1B24] mb-6">Private Identification Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            <Field
              label="Full Name"
              value={profile.full_name}
              editable={editing && isAdmin}
              onChange={v => set('full_name', v)}
            />
            <Field label="Employee ID" value={profile.employee_id} />
            <Field label="System Email" value={profile.email} />
            <Field label="Security Role" value={profile.role} />
            <Field label="Account Status" value={profile.status} />
            <Field
              label="Joined Date"
              value={profile.date_of_joining ?? ''}
              editable={editing && isAdmin}
              onChange={v => set('date_of_joining', v)}
            />
          </div>
        </div>
      )}

      {/* Tab: Salary */}
      {tab === 'salary' && salaryData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Salary Settings */}
          <div className="atelier-card p-6">
            <span className="eyebrow mb-2">Parameters</span>
            <h3 className="editorial-title text-xl text-[#1B1B24] mb-4">Wage Structure Config</h3>
            <div className="flex flex-col gap-3.5">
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
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#68717C]">{label}</label>
                  {editing && isAdmin ? (
                    <input
                      type="number"
                      value={salaryData[key] as number}
                      onChange={e => setSal(key, parseFloat(e.target.value) || 0)}
                      className="input-atelier text-[13px]"
                    />
                  ) : (
                    <p className="text-[14px] font-semibold text-[#1B1B24]">
                      {key.includes('pct')
                        ? `${salaryData[key]}%`
                        : `₹${Number(salaryData[key]).toLocaleString('en-IN')}`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Salary Computation Breakdown */}
          <div className="atelier-card p-6 flex flex-col justify-between">
            <div>
              <span className="eyebrow mb-2">Computation</span>
              <h3 className="editorial-title text-xl text-[#1B1B24] mb-4">Monthly Breakdown</h3>
              <div className="flex flex-col gap-2.5">
                {[
                  { label: 'Basic Salary', value: basic },
                  { label: 'HRA', value: hra },
                  { label: 'Standard Allowance', value: stdAllowance },
                  { label: 'Performance Bonus', value: perfBonus },
                  { label: 'LTA', value: lta },
                ].map(row => (
                  <div key={row.label} className="flex justify-between py-1.5 border-b border-[#F1F5F9] text-[13px]">
                    <span className="text-[#68717C]">{row.label}</span>
                    <span className="font-semibold text-[#1B1B24]">
                      ₹{row.value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                ))}

                <div className="flex justify-between py-2 border-b border-[#D6E4EF] text-[13px] bg-[#F8FAFC] px-2 rounded">
                  <span className="font-bold text-emerald-800">Gross Monthly</span>
                  <span className="font-bold text-emerald-800">
                    ₹{gross.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </span>
                </div>

                {[
                  { label: 'Employee PF', value: salaryData.employee_pf },
                  { label: 'Professional Tax', value: salaryData.professional_tax },
                ].map(row => (
                  <div key={row.label} className="flex justify-between py-1.5 border-b border-[#F1F5F9] text-[13px]">
                    <span className="text-rose-700">- {row.label}</span>
                    <span className="font-semibold text-rose-700">
                      ₹{Number(row.value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#D6E4EF] bg-[#E0F2FE]/40 p-4 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#68717C]">Estimated Net Pay</span>
                <p className="text-[12px] text-[#68717C] font-light">Disbursed monthly</p>
              </div>
              <span className="editorial-title text-2xl sm:text-3xl text-[#C92A2A] font-bold">
                ₹{netPay.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
