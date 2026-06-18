'use client';

import { useRouter } from 'next/navigation';
import { Button, Card, CardContent } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { Users, Plus, Globe, ExternalLink, Zap, Lock } from 'lucide-react';

export default function GroupsPage() {
  const router = useRouter();

  return (
    <AppShell title="Study Groups">
      <div className="p-6 lg:p-8 max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold">Study Groups</h1>
          <p className="text-sm text-muted-foreground mt-1">Learn together with friends and classmates</p>
        </div>

        <Card className="border-dashed text-center gradient-hero">
          <CardContent className="flex flex-col items-center py-16">
            <Users className="h-16 w-16 text-muted-foreground/20 mb-4" />
            <h3 className="text-lg font-semibold">Coming Soon</h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              Study Groups are under development. Soon you'll be able to create groups, share courses, discuss lessons, and compete on leaderboards.
            </p>
            <div className="flex flex-wrap gap-3 justify-center mt-6">
              {[
                { label: 'Shared Courses', icon: Globe },
                { label: 'Discussion Threads', icon: ExternalLink },
                { label: 'Leaderboards', icon: Zap },
                { label: 'Group Challenges', icon: Lock },
              ].map(f => (
                <div key={f.label} className="flex items-center gap-1.5 rounded-xl border border-white/5 px-3 py-2 text-xs text-muted-foreground">
                  <f.icon className="h-3.5 w-3.5" /> {f.label}
                </div>
              ))}
            </div>
            <Button className="mt-6 rounded-xl gradient-primary text-white" onClick={() => router.push('/spaces/new')}>
              <Plus className="mr-2 h-4 w-4" /> Create a Space First
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
