import React from 'react';
import { SidebarProvider } from '@/components/SidebarContext';
import DashboardShellInner from '@/components/DashboardShellInner';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <DashboardShellInner>{children}</DashboardShellInner>
    </SidebarProvider>
  );
}
