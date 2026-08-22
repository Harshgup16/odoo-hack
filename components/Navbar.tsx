'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useState } from 'react';
import type { Profile } from '@/lib/types';
import { Users, CalendarCheck, CalendarOff, LogOut, ChevronDown, LayoutDashboard, CreditCard } from 'lucide-react';

interface NavbarProps {
  profile: Profile;
}

const navItems = [
  { label: 'Dashboard',  href: '/dashboard',             icon: LayoutDashboard },
  { label: 'Employees',  href: '/dashboard/employees',   icon: Users,           adminOnly: true },
  { label: 'Attendance', href: '/dashboard/attendance',  icon: CalendarCheck },
  { label: 'Time Off',   href: '/dashboard/time-off',    icon: CalendarOff },
  { label: 'Payroll',    href: '/dashboard/payroll',     icon: CreditCard },
];

export function Navbar({ profile }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  }

  const initials = profile.full_name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const visibleItems = navItems.filter(item =>
    !item.adminOnly || profile.role === 'admin'
  );

  return (
    <header className="h-12 w-full flex items-center justify-between px-6 border-b border-white/10 bg-[#0c0c0e] shrink-0 z-50">
      {/* Left: Logo */}
      <div className="flex items-center gap-6">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="relative w-5 h-5">
            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-indigo-500" />
            <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-indigo-500" />
            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-indigo-500" />
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-indigo-500" />
            <div className="absolute inset-[3px] bg-indigo-600 rounded-[1px]" />
          </div>
          <span className="text-[12px] font-extrabold tracking-[0.2em] uppercase text-white group-hover:text-indigo-300">
            Dayflow
          </span>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-1">
          {visibleItems.map(item => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-sm ${
                  isActive
                    ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}>
                <item.icon size={12} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Right: User */}
      <div className="relative">
        <button onClick={() => setMenuOpen(!menuOpen)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-sm hover:bg-white/5 cursor-pointer">
          {/* Avatar */}
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.full_name}
              className="w-6 h-6 rounded-full object-cover border border-white/20" />
          ) : (
            <div className="w-6 h-6 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center">
              <span className="text-[9px] font-extrabold text-indigo-300">{initials}</span>
            </div>
          )}
          <div className="hidden md:flex flex-col items-start">
            <span className="text-[11px] font-bold text-white leading-tight">{profile.full_name}</span>
            <span className="text-[9px] uppercase tracking-wider text-neutral-500 font-bold">
              {profile.role === 'admin' ? 'Admin / HR' : 'Employee'}
            </span>
          </div>
          <ChevronDown size={12} className={`text-neutral-500 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-1 w-48 bg-[#121215] border border-white/10 rounded-md shadow-2xl shadow-black/50 py-1 z-50">
            <Link href={`/dashboard/profile/${profile.id}`}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-bold text-neutral-300 hover:text-white hover:bg-white/5">
              <div className="w-4 h-4 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center">
                <span className="text-[7px] font-extrabold text-indigo-300">{initials}</span>
              </div>
              My Profile
            </Link>
            <div className="my-1 border-t border-white/8" />
            <button onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[11px] font-bold text-neutral-400 hover:text-red-400 hover:bg-red-500/8 cursor-pointer">
              <LogOut size={12} />
              Sign Out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
