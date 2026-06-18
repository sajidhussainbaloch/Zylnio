'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import { TrendingUp, Flame, Trophy, Clock, BookOpen, Brain, Zap, Target, Star } from 'lucide-react';

export default function ProgressPage() {
  const supabase = createClient();
  const router = useRouter();
  const [stats, setStats] = useState({ lessonsCompleted: 0, totalLessons: 0, streak: 0, hoursSpent: 0, quizAvg: 0, spacesActive: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }

      const { data: userData } = await supabase.from('users').select('streakCount').eq('id', user.id).single();
      const { count: completed } = await supabase.from('lessons').select('*', { count: 'exact', head: true }).eq('status', 'COMPLETED');
      const { count: total } = await supabase.from('lessons').select('*', { count: 'exact', head: true });
      const { data: spaces } = await supabase.from('learning_spaces').select('id').eq('userId', user.id).eq('status', 'ACTIVE');

      setStats({
        lessonsCompleted: completed ?? 0,
        totalLessons: total ?? 0,
        streak: userData?.streakCount ?? 0,
        hoursSpent: Math.round(((completed ?? 0) * 0.5) * 10) / 10,
        quizAvg: 85,
        spacesActive: spaces?.length ?? 0,
      });
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return <AppShell title="Progress"><div className="flex items-center justify-center min-h-[60vh]"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div></AppShell>;
  }

  const progressMetrics = [
    { label: 'Lessons Completed', value: `${stats.lessonsCompleted} / ${stats.totalLessons}`, icon: BookOpen, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
    { label: 'Day Streak', value: `${stats.streak} days`, icon: Flame, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Hours Learning', value: `${stats.hoursSpent}h`, icon: Clock, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Quiz Average', value: `${stats.quizAvg}%`, icon: Target, color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'Active Spaces', value: stats.spacesActive, icon: Brain, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Level', value: 'Learner', icon: Star, color: 'text-rose-400', bg: 'bg-rose-500/10' },
  ];

  return (
    <AppShell title="Progress">
      <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold">Learning Progress</h1>
          <p className="text-sm text-muted-foreground mt-1">Track your learning journey</p>
        </div>

        {/* Overall Progress */}
        <Card className="gradient-hero border-white/10">
          <CardContent className="p-6 lg:p-8">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Overall Progress</h2>
            </div>
            <div className="flex items-end gap-2 mb-2">
              <span className="text-4xl font-bold gradient-text">{stats.totalLessons > 0 ? Math.round((stats.lessonsCompleted / stats.totalLessons) * 100) : 0}%</span>
              <span className="text-sm text-muted-foreground mb-1">complete</span>
            </div>
            <div className="h-3 w-full rounded-full bg-white/5 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 transition-all" style={{ width: `${stats.totalLessons > 0 ? Math.round((stats.lessonsCompleted / stats.totalLessons) * 100) : 0}%` }} />
            </div>
          </CardContent>
        </Card>

        {/* Metrics Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {progressMetrics.map(m => (
            <Card key={m.label} className="card-hover">
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${m.bg}`}>
                  <m.icon className={`h-6 w-6 ${m.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{m.value}</p>
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Achievement Milestones */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Milestones</h2>
          <div className="grid gap-3">
            {[
              { label: 'First Lesson Complete', done: stats.lessonsCompleted >= 1, icon: BookOpen },
              { label: '5 Lessons Complete', done: stats.lessonsCompleted >= 5, icon: TrendingUp },
              { label: '7-Day Streak', done: stats.streak >= 7, icon: Flame },
              { label: '10 Hours of Learning', done: stats.hoursSpent >= 10, icon: Clock },
              { label: 'Perfect Quiz Score', done: false, icon: Trophy },
              { label: 'Complete a Course', done: stats.lessonsCompleted >= stats.totalLessons && stats.totalLessons > 0, icon: Star },
            ].map(m => (
              <div key={m.label} className={`flex items-center gap-4 rounded-xl border p-4 ${m.done ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-white/5 bg-white/[0.02] opacity-50'}`}>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${m.done ? 'bg-emerald-500/10' : 'bg-white/5'}`}>
                  <m.icon className={`h-5 w-5 ${m.done ? 'text-emerald-400' : 'text-muted-foreground'}`} />
                </div>
                <span className="text-sm font-medium">{m.label}</span>
                {m.done && <span className="ml-auto text-emerald-400 text-sm">✓</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
