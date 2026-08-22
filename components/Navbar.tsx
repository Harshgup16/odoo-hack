'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useState } from 'react';
import type { Profile } from '@/lib/types';
import { Users, CalendarCheck, CalendarOff, LogOut, ChevronDown, LayoutDashboard, CreditCard, Menu, X } from 'lucide-react';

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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
    <header className="relative w-full border-b border-white/10 bg-[#0c0c0e] shrink-0 z-50">
      <div className="h-12 w-full flex items-center justify-between px-4 sm:px-6">
        {/* Left: Logo & Desktop Nav */}
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Mobile menu button */}
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="md:hidden text-neutral-400 hover:text-white p-1"
            aria-label="Toggle menu"
          >
            {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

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

          {/* Desktop Nav links */}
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
            className="flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-sm hover:bg-white/5 cursor-pointer">
            {/* Avatar */}
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.full_name}
                className="w-6 h-6 rounded-full object-cover border border-white/20" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center">
                <span className="text-[9px] font-extrabold text-indigo-300">{initials}</span>
              </div>
            )}
            <div className="hidden sm:flex flex-col items-start">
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
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#09090b] px-4 py-3 flex flex-col gap-1.5 animate-in slide-in-from-top-2">
          {visibleItems.map(item => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 text-[12px] font-bold uppercase tracking-wider rounded-sm ${
                  isActive
                    ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}>
                <item.icon size={14} />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
