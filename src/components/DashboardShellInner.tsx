'use client';

import React from 'react';
import Sidebar from '@/components/Sidebar';
import { useSidebar } from '@/components/SidebarContext';

export default function DashboardShellInner({ children }: { children: React.ReactNode }) {
  const { isOpen, close } = useSidebar();

  return (
    <div className="flex h-screen w-screen bg-industrial-bg overflow-hidden">
      {/* Mobile backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={close}
        />
      )}

      {/* Sidebar — desktop: static | mobile: slide-in drawer */}
      <div
        className={[
          'fixed inset-y-0 left-0 z-40 w-64 transition-transform duration-300 ease-in-out md:static md:translate-x-0 md:flex md:flex-col md:shrink-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <Sidebar />
      </div>

      {/* Main content pane */}
      <div className="flex-1 flex flex-col min-w-0 overflow-auto">
        {children}
      </div>
    </div>
  );
}
