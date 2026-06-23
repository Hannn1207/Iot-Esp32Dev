'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, History, BarChart3, Settings, Cpu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSidebar } from '@/components/SidebarContext';

export default function Sidebar() {
  const pathname = usePathname();
  const { close } = useSidebar();

  const menuItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Monitoring History', href: '/dashboard/history', icon: History },
    { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
    { name: 'Settings & Status', href: '/dashboard/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 border-r border-industrial-border bg-industrial-card/40 backdrop-blur-md flex flex-col h-full shrink-0">
      {/* Brand Section */}
      <div className="h-16 flex items-center px-6 border-b border-industrial-border gap-2.5 shrink-0">
        <div className="bg-industrial-blue-dim p-1.5 rounded-lg text-industrial-blue">
          <Cpu size={20} className="animate-pulse" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold tracking-wider text-industrial-text uppercase truncate">Server Monitor</h1>
          <p className="text-[10px] text-industrial-muted uppercase font-semibold truncate">ESP32 + MQTT Broker</p>
        </div>
        {/* Mobile close button */}
        <button
          onClick={close}
          className="md:hidden flex items-center justify-center h-8 w-8 rounded-lg text-industrial-muted hover:text-industrial-text hover:bg-industrial-card transition-colors shrink-0"
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group cursor-pointer',
                isActive
                  ? 'bg-industrial-blue text-white shadow-md shadow-industrial-blue/15'
                  : 'text-industrial-muted hover:text-industrial-text hover:bg-industrial-card'
              )}
            >
              <Icon
                size={18}
                className={cn(
                  'transition-transform duration-200 group-hover:scale-110 shrink-0',
                  isActive ? 'text-white' : 'text-industrial-muted group-hover:text-industrial-text'
                )}
              />
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-industrial-border bg-industrial-card/20 shrink-0">
        <div className="flex items-center gap-2 text-xs text-industrial-muted">
          <span className="h-2 w-2 rounded-full bg-industrial-green glow-green shrink-0" />
          <span>System Monitored</span>
        </div>
      </div>
    </aside>
  );
}
