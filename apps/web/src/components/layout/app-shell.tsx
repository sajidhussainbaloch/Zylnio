'use client';

import { ReactNode, useState } from 'react';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { MobileNav } from './mobile-nav';

interface AppShellProps {
  title?: string;
  children: ReactNode;
  streakCount?: number;
}

export function AppShell({ title, children, streakCount = 0 }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        streakCount={streakCount}
      />
      <div className="flex flex-1 flex-col pb-16 md:pb-0 transition-all duration-300">
        <Header title={title} />
        <main className="flex-1">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
