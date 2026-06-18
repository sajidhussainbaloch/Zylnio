'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button, Avatar, AvatarFallback } from '@zylnio/ui';
import { useAuth } from '@/providers/auth-provider';
import { NotificationDropdown } from '@/components/notification-dropdown';

interface HeaderProps {
  title?: string;
}

export function Header({ title }: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();

  return (
    <header className="flex h-16 items-center justify-between border-b px-4 md:px-6">
      <div>
        {title && <h1 className="text-lg font-semibold">{title}</h1>}
      </div>
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
          <span className="sr-only">Toggle theme</span>
        </Button>

        <NotificationDropdown />

        <Avatar className="h-8 w-8 cursor-pointer">
          <AvatarFallback>
            {user?.email?.charAt(0).toUpperCase() ?? 'Z'}
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
