'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button, StatCard, SpaceCard, DashboardSkeleton, Badge, Card, CardContent } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import {
  BookOpen, Flame, Plus, Clock, ChevronRight, Zap,
  Sparkles, Play, BookMarked, Brain, Trophy, ArrowRight,
} from 'lucide-react';

interface LearningSpace {
  id: string;
  title: string;
  goal: string;
  difficulty: string;
  status: string;
  progress_percent: number;
  updatedAt: string;
}

interface DashboardData {
  activeSpaces: number;
  streakCount: number;
  lessonsDone: number;
  reviewQueueCount: number;
  spaces: LearningSpace[];
  spaceModuleCounts: Record<string, number>;
  recentActivity: { id: string; type: string; title: string; time: string }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function loadDashboard() {
      try {
        const { data: { user }, error: authErr } = await supabase.auth.getUser();
        if (authErr) throw authErr;
        if (!user) { setLoading(false); return; }

        const { data: spaces, error: spacesErr } = await supabase
          .from('learning_spaces').select('*').eq('userId', user.id)
          .order('updatedAt', { ascending: false });

        if (spacesErr) throw spacesErr;

        const activeSpaces = spaces?.filter(s => s.status === 'ACTIVE') ?? [];
        const spaceModuleCounts: Record<string, number> = {};

        if (activeSpaces.length > 0) {
          const { data: modules } = await supabase
            .from('modules').select('learningSpaceId')
            .in('learningSpaceId', activeSpaces.map(s => s.id));
          if (modules) {
            for (const m of modules) {
              spaceModuleCounts[m.learningSpaceId] = (spaceModuleCounts[m.learningSpaceId] || 0) + 1;
            }
          }
        }

        const { data: userData } = await supabase
          .from('users').select('streakCount, xp').eq('id', user.id).single();

        const { count: completedCount } = await supabase
          .from('lessons').select('*', { count: 'exact', head: true })
          .eq('status', 'COMPLETED');

        const { count: reviewCount, error: reviewErr } = await supabase
          .from('flashcard_reviews').select('*', { count: 'exact', head: true })
          .eq('userId', user.id)
          .lte('nextReviewDate', new Date().toISOString());

        if (reviewErr) console.warn('Failed to load review count:', reviewErr.message);

        setData({
          activeSpaces: activeSpaces.length,
          streakCount: userData?.streakCount ?? 0,
          lessonsDone: completedCount ?? 0,
          reviewQueueCount: reviewCount ?? 0,
          spaces: activeSpaces.map(s => ({
            id: s.id, title: s.title, goal: s.goal,
            difficulty: s.difficulty, status: s.status,
            progress_percent: s.progressPercent ?? 0,
            updatedAt: s.updatedAt,
          })),
          spaceModuleCounts,
          recentActivity: [],
        });
      } catch (err: any) {
        console.error('Failed to load dashboard:', err?.message);
      }
      setLoading(false);
    }
    loadDashboard();
  }, []);

  if (loading) {
    return <AppShell title="Dashboard"><DashboardSkeleton /></AppShell>;
  }

  const latestSpace = data?.spaces[0];

  return (
    <AppShell title="Dashboard" streakCount={data?.streakCount ?? 0}>
      <div className="p-6 lg:p-8 space-y-8 max-w-[1400px] mx-auto">

        {/* Hero Section — Resume Learning */}
        {latestSpace && (
          <Link href={`/spaces/${latestSpace.id}/learn`} className="block group">
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-500/10 via-violet-500/10 to-purple-600/10 p-6 lg:p-8 transition-all duration-500 group-hover:border-primary/30 group-hover:from-indigo-500/15 group-hover:via-violet-500/15 group-hover:to-purple-600/15 group-hover:shadow-card-hover">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/20 to-transparent rounded-full blur-3xl" />
              <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-2">
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                    <Play className="mr-1 h-3 w-3" /> Continue Learning
                  </Badge>
                  <h2 className="text-xl lg:text-2xl font-bold">{latestSpace.title}</h2>
                  <p className="text-sm text-muted-foreground line-clamp-1">{latestSpace.goal}</p>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span>{Math.round(latestSpace.progress_percent)}% complete</span>
                    <div className="h-1.5 w-32 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                        style={{ width: `${Math.min(latestSpace.progress_percent, 100)}%` }} />
                    </div>
                  </div>
                </div>
                <Button size="lg" className="rounded-2xl gradient-primary text-white shadow-glow group-hover:shadow-glow transition-shadow">
                  Resume <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
            </div>
          </Link>
        )}

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<BookOpen className="h-5 w-5 text-indigo-400" />} label="Active Spaces" value={data?.activeSpaces ?? 0} />
          <StatCard icon={<Flame className="h-5 w-5 text-amber-400" />} label="Day Streak" value={data?.streakCount ?? 0} />
          <StatCard icon={<Trophy className="h-5 w-5 text-emerald-400" />} label="Lessons Done" value={data?.lessonsDone ?? 0} />
          <StatCard icon={<Clock className="h-5 w-5 text-violet-400" />} label="Reviews Due" value={data?.reviewQueueCount ?? 0} />
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <Link href="/spaces/new">
            <Button size="lg" className="rounded-2xl gradient-primary text-white shadow-glow hover:shadow-glow">
              <Sparkles className="mr-2 h-5 w-5" /> Generate New Course
            </Button>
          </Link>
          {latestSpace && (
            <Link href={`/spaces/${latestSpace.id}/learn`}>
              <Button variant="outline" size="lg" className="rounded-2xl">
                <Play className="mr-2 h-5 w-5" /> Resume Learning
              </Button>
            </Link>
          )}
          <Button variant="outline" size="lg" className="rounded-2xl">
            <Brain className="mr-2 h-5 w-5" /> Open AI Tutor
          </Button>
          <Button variant="outline" size="lg" className="rounded-2xl">
            <BookMarked className="mr-2 h-5 w-5" /> Review Flashcards
          </Button>
        </div>

        {/* Learning Spaces */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold">My Learning Spaces</h2>
              <p className="text-sm text-muted-foreground">
                {data?.activeSpaces ?? 0} active space{(data?.activeSpaces ?? 0) !== 1 ? 's' : ''}
              </p>
            </div>
            <Link href="/spaces">
              <Button variant="ghost" size="sm" className="gap-1">View all <ChevronRight className="h-4 w-4" /></Button>
            </Link>
          </div>

          {!data || data.spaces.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <BookOpen className="h-16 w-16 text-muted-foreground/20 mb-4" />
                <h3 className="text-lg font-semibold">No Learning Spaces yet</h3>
                <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                  Create your first space and let AI build a personalized video course
                </p>
                <Link href="/spaces/new" className="mt-6">
                  <Button className="rounded-2xl gradient-primary text-white">
                    <Plus className="mr-2 h-4 w-4" /> Create Learning Space
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.spaces.slice(0, 6).map((space) => (
                <SpaceCard
                  key={space.id} id={space.id} title={space.title}
                  goal={space.goal} progressPercent={space.progress_percent}
                  moduleCount={data.spaceModuleCounts[space.id] ?? 0}
                  difficulty={space.difficulty}
                />
              ))}
            </div>
          )}
        </div>

        {/* AI Insights Placeholder */}
        <Card className="border-dashed border-white/10">
          <CardContent className="flex items-center gap-4 py-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
              <Zap className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">AI Learning Insights</h3>
              <p className="text-sm text-muted-foreground">
                Complete more lessons to unlock personalized AI recommendations about your learning patterns.
              </p>
            </div>
          </CardContent>
        </Card>

      </div>
    </AppShell>
  );
}
