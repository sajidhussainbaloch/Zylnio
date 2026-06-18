'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Button, SpaceCard } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import { BookOpen, Plus, ArrowUpDown, SortAsc, SortDesc, Pin } from 'lucide-react';

interface LearningSpace {
  id: string;
  title: string;
  goal: string;
  difficulty: string;
  status: string;
  progress_percent: number;
  isPinned: boolean;
  updatedAt: string;
}

type SortMode = 'newest' | 'oldest' | 'az' | 'za' | 'progress_desc' | 'progress_asc';

const sortOptions: { value: SortMode; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'az', label: 'A-Z' },
  { value: 'za', label: 'Z-A' },
  { value: 'progress_desc', label: 'Most progress' },
  { value: 'progress_asc', label: 'Least progress' },
];

export default function SpacesPage() {
  const [spaces, setSpaces] = useState<LearningSpace[]>([]);
  const [moduleCounts, setModuleCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [showSort, setShowSort] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoading(false); return; }

        const { data } = await supabase
          .from('learning_spaces')
          .select('*')
          .eq('userId', user.id)
          .order('updatedAt', { ascending: false });

        if (data) {
          const mapped = data.map(s => ({
            id: s.id,
            title: s.title,
            goal: s.goal,
            difficulty: s.difficulty,
            status: s.status,
            progress_percent: s.progressPercent ?? 0,
            isPinned: s.isPinned ?? false,
            updatedAt: s.updatedAt,
          }));
          setSpaces(mapped);

          if (data.length > 0) {
            const { data: modules } = await supabase
              .from('modules')
              .select('learningSpaceId')
              .in('learningSpaceId', data.map(s => s.id));
            if (modules) {
              const counts: Record<string, number> = {};
              for (const m of modules) {
                counts[m.learningSpaceId] = (counts[m.learningSpaceId] || 0) + 1;
              }
              setModuleCounts(counts);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load spaces:', err);
      }
      setLoading(false);
    }
    load();
  }, []);

  const handleTogglePin = async (id: string) => {
    const space = spaces.find(s => s.id === id);
    if (!space) return;
    const newPinned = !space.isPinned;
    setSpaces(prev => prev.map(s => s.id === id ? { ...s, isPinned: newPinned } : s));
    try {
      await supabase.from('learning_spaces').update({ isPinned: newPinned }).eq('id', id);
    } catch (err) {
      setSpaces(prev => prev.map(s => s.id === id ? { ...s, isPinned: !newPinned } : s));
      console.error('Failed to toggle pin:', err);
    }
  };

  const sorted = useMemo(() => {
    const pinned = spaces.filter(s => s.isPinned);
    const unpinned = spaces.filter(s => !s.isPinned);

    const sortFn = (a: LearningSpace, b: LearningSpace) => {
      switch (sortMode) {
        case 'newest': return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        case 'oldest': return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        case 'az': return a.title.localeCompare(b.title);
        case 'za': return b.title.localeCompare(a.title);
        case 'progress_desc': return b.progress_percent - a.progress_percent;
        case 'progress_asc': return a.progress_percent - b.progress_percent;
        default: return 0;
      }
    };

    return [...pinned.sort(sortFn), ...unpinned.sort(sortFn)];
  }, [spaces, sortMode]);

  return (
    <AppShell title="My Spaces">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">My Spaces</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {spaces.length} learning space{spaces.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Button variant="outline" size="sm" onClick={() => setShowSort(!showSort)} className="gap-1.5">
                <ArrowUpDown className="h-3.5 w-3.5" />
                Sort
              </Button>
              {showSort && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowSort(false)} />
                  <div className="absolute right-0 top-full mt-1 w-44 rounded-xl border bg-card shadow-lg z-50 py-1">
                    {sortOptions.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => { setSortMode(opt.value); setShowSort(false); }}
                        className={`flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors hover:bg-accent ${sortMode === opt.value ? 'text-primary font-medium' : ''}`}
                      >
                        {opt.value === 'az' || opt.value === 'za' ? (
                          opt.value === 'az' ? <SortAsc className="h-3.5 w-3.5" /> : <SortDesc className="h-3.5 w-3.5" />
                        ) : null}
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <Button asChild>
              <Link href="/spaces/new">
                <Plus className="mr-2 h-4 w-4" /> New Space
              </Link>
            </Button>
          </div>
        </div>

        {sorted.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Pin className="h-3 w-3 text-amber-500" />
            <span>Pinned spaces appear first</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 text-center">
            <BookOpen className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-semibold">No Learning Spaces yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first Learning Space to start your journey.
            </p>
            <Button className="mt-6" asChild>
              <Link href="/spaces/new">
                <Plus className="mr-2 h-4 w-4" />
                Create Learning Space
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((space) => (
              <SpaceCard
                key={space.id}
                id={space.id}
                title={space.title}
                goal={space.goal}
                progressPercent={space.progress_percent}
                moduleCount={moduleCounts[space.id] ?? 0}
                difficulty={space.difficulty}
                isPinned={space.isPinned}
                onTogglePin={handleTogglePin}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
