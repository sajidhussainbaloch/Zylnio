'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen, Users, Settings, LayoutDashboard, Flame,
  ChevronLeft, ChevronRight, BookMarked,
  StickyNote, FolderKanban, TrendingUp, Brain, Sparkles,
} from 'lucide-react';
import { cn } from '@zylnio/ui';

const primaryItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/spaces', label: 'My Spaces', icon: BookOpen },
  { href: '/spaces/new', label: 'Generate Course', icon: Sparkles },
];

const learningItems = [
  { href: '/tutor', label: 'AI Tutor', icon: Brain },
  { href: '/flashcards', label: 'Flashcards', icon: BookMarked },
  { href: '/notes', label: 'Notes', icon: StickyNote },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
];

const socialItems = [
  { href: '/groups', label: 'Study Groups', icon: Users },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
  { href: '/settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  streakCount?: number;
}

export function Sidebar({ collapsed, onToggle, streakCount = 0 }: SidebarProps) {
  const pathname = usePathname();

  const linkClasses = (href: string) =>
    cn(
      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 whitespace-nowrap',
      collapsed ? 'justify-center px-2' : '',
      pathname === href || pathname.startsWith(href + '/')
        ? 'bg-primary/10 text-primary shadow-sm'
        : 'text-muted-foreground hover:bg-accent hover:text-foreground',
    );

  const renderSection = (label: string, items: typeof primaryItems) => (
    <div className={cn(collapsed ? 'px-1' : 'px-3')}>
      {!collapsed && (
        <p className="mb-1 mt-5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">
          {label}
        </p>
      )}
      <nav className="space-y-0.5">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className={linkClasses(item.href)}>
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && item.label}
          </Link>
        ))}
      </nav>
    </div>
  );

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-screen border-r border-white/5 bg-card/80 backdrop-blur-xl transition-all duration-300 md:flex md:flex-col',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      {/* Logo */}
      <div className={cn('flex h-16 shrink-0 items-center border-b border-white/5', collapsed ? 'justify-center px-0' : 'px-5')}>
        <Link href="/" className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}>
          <svg viewBox="0 0 512 512" className="h-9 w-9 shrink-0">
            <rect width="512" height="512" rx="120" fill="#4F46E5" />
            <path
              d="M140 170 H372 L140 342 H372"
              stroke="white"
              strokeWidth="42"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="370" cy="340" r="14" fill="#3B82F6" />
          </svg>
          {!collapsed && <span className="text-lg font-bold tracking-tight">Zylnio</span>}
        </Link>
      </div>

      {/* Streak */}
      {!collapsed && streakCount > 0 && (
        <div className="mx-3 mt-3 shrink-0 flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3 py-2">
          <Flame className="h-4 w-4 shrink-0 text-amber-400" />
          <span className="text-sm font-medium text-amber-400">{streakCount} day streak</span>
        </div>
      )}

      {/* Nav */}
      <div className="flex-1 overflow-y-auto min-h-0 py-2">
        {renderSection('Main', primaryItems)}
        {renderSection('Learning', learningItems)}
        {renderSection('Community', socialItems)}
      </div>

      {/* Collapse */}
      <div className={cn('shrink-0 border-t border-white/5 p-3', collapsed && 'p-2')}>
        <button
          onClick={onToggle}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
            collapsed && 'justify-center px-2',
          )}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : (
            <><ChevronLeft className="h-4 w-4" /> Collapse</>
          )}
        </button>
      </div>
    </aside>
  );
}
