'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useState } from 'react';
import type { Profile } from '@/lib/types';
import { Users, CalendarCheck, CalendarOff, LogOut, ChevronDown, LayoutDashboard, CreditCard, Menu, X, User } from 'lucide-react';

interface NavbarProps {
  profile: Profile;
}

const navItems = [
  { label: 'Overview',   href: '/dashboard',             icon: LayoutDashboard },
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
    ? profile.full_name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'DF';

  const visibleItems = navItems.filter(item =>
    !item.adminOnly || profile.role === 'admin'
  );

  return (
    <header className="sticky top-0 w-full border-b border-[#D6E4EF] bg-white z-50 shadow-xs">
      <div className="h-16 w-full flex items-center justify-between px-4 sm:px-8 max-w-7xl mx-auto">
        {/* Left: Brand & Navigation */}
        <div className="flex items-center gap-6 lg:gap-10">
          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="md:hidden text-[#68717C] hover:text-[#C92A2A] p-1 rounded transition-colors"
            aria-label="Toggle menu"
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Brand Logo */}
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <span className="font-editorial text-2xl font-bold tracking-tight text-[#1B1B24] group-hover:text-[#C92A2A] transition-colors">
              DAYFLOW
            </span>
            <span className="text-[#C92A2A] font-light text-base">//</span>
            <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#68717C]">
              ATELIER
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1">
            {visibleItems.map(item => {
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium transition-all rounded ${
                    isActive
                      ? 'text-[#C92A2A] font-semibold bg-[#E0F2FE]/40'
                      : 'text-[#68717C] hover:text-[#1B1B24] hover:bg-[#E0F2FE]/50'
                  }`}
                >
                  <item.icon size={15} className={isActive ? 'text-[#C92A2A]' : 'text-[#68717C]'} />
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#C92A2A] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: User Menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-3 px-3 py-1.5 rounded-md hover:bg-[#E0F2FE]/50 transition-colors cursor-pointer border border-transparent hover:border-[#D6E4EF]"
          >
            {/* Avatar */}
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                className="w-8 h-8 rounded-full object-cover border border-[#D6E4EF]"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#E0F2FE] border border-[#B8D5E5] flex items-center justify-center">
                <span className="text-[11px] font-bold text-[#1B1B24]">{initials}</span>
              </div>
            )}
            <div className="hidden sm:flex flex-col items-start text-left">
              <span className="text-[13px] font-semibold text-[#1B1B24] leading-snug">{profile.full_name}</span>
              <span className="text-[10px] uppercase tracking-wider text-[#68717C] font-medium">
                {profile.role === 'admin' ? 'HR / Administrator' : 'Team Member'}
              </span>
            </div>
            <ChevronDown size={14} className={`text-[#68717C] transition-transform duration-300 ${menuOpen ? 'rotate-180 text-[#C92A2A]' : ''}`} />
          </button>

          {/* Floating Dropdown */}
          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-[#D6E4EF] rounded-lg shadow-xl shadow-[#1B1B24]/5 py-1.5 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2 border-b border-[#F1F5F9] mb-1">
                <p className="text-[11px] font-semibold text-[#68717C] uppercase tracking-wider">Signed in as</p>
                <p className="text-[12px] font-bold text-[#1B1B24] truncate">{profile.email || profile.full_name}</p>
              </div>

              <Link
                href={`/dashboard/profile/${profile.id}`}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[#1B1B24] hover:bg-[#E0F2FE]/50 hover:text-[#C92A2A] transition-colors"
              >
                <User size={15} className="text-[#68717C]" />
                My Profile
              </Link>
              
              <div className="my-1 border-t border-[#F1F5F9]" />
              
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[#C92A2A] hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut size={15} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="md:hidden border-t border-[#D6E4EF] bg-white px-4 py-3 flex flex-col gap-1 shadow-md animate-in slide-in-from-top-2">
          {visibleItems.map(item => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-[13px] font-medium rounded transition-colors ${
                  isActive
                    ? 'bg-[#E0F2FE] text-[#C92A2A] font-semibold'
                    : 'text-[#68717C] hover:text-[#1B1B24] hover:bg-[#F8FAFC]'
                }`}
              >
                <item.icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
