'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, User as UserIcon, Loader2, Menu } from 'lucide-react';
import { Button } from './ui/Button';
import { useSidebar } from '@/components/SidebarContext';

interface HeaderProps {
  title: string;
}

export default function Header({ title }: HeaderProps) {
  const router = useRouter();
  const { toggle } = useSidebar();
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (err) {
        console.error('[Header] Failed to fetch current user context:', err);
      }
    }
    fetchUser();
  }, []);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        router.refresh();
        router.push('/login');
      }
    } catch (err) {
      console.error('[Header] Failed to perform logout:', err);
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="h-16 border-b border-industrial-border bg-industrial-card/25 backdrop-blur-md flex items-center justify-between px-4 sm:px-8 shrink-0 gap-3">
      {/* Left side: mobile hamburger + title */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Hamburger — mobile only */}
        <button
          onClick={toggle}
          className="md:hidden flex items-center justify-center h-8 w-8 rounded-lg text-industrial-muted hover:text-industrial-text hover:bg-industrial-card/60 transition-colors shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        {/* Dynamic Title */}
        <h2 className="text-sm sm:text-lg font-bold tracking-tight text-industrial-text truncate">
          {title}
        </h2>
      </div>

      {/* Right side: User account controls */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {user && (
          <div className="flex items-center gap-2.5 px-2 sm:px-3 py-1.5 rounded-lg border border-industrial-border bg-industrial-card/30">
            <div className="h-7 w-7 rounded-full bg-industrial-blue-dim text-industrial-blue flex items-center justify-center shrink-0">
              <UserIcon size={14} />
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-industrial-text leading-tight">{user.name}</div>
              <div className="text-[10px] text-industrial-muted font-medium leading-none uppercase">{user.role}</div>
            </div>
          </div>
        )}

        <Button
          variant="secondary"
          size="sm"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="gap-2 border-industrial-border text-industrial-muted hover:text-industrial-red hover:border-industrial-red/30 cursor-pointer px-2 sm:px-3"
        >
          {isLoggingOut ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
