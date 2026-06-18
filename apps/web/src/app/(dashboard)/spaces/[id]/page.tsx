'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button, Card, CardContent, Badge, ProgressRing, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@zylnio/ui';
import { AppShell, Breadcrumb } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import {
  BookOpen, CheckCircle2, Circle, Clock, ChevronDown, ChevronRight,
  MoreHorizontal, Archive, Trash2, AlertTriangle,
} from 'lucide-react';

interface Module {
  id: string;
  title: string;
  orderIndex: number;
  estimatedHours: number | null;
  difficulty: string;
  lessons: Lesson[];
}

interface Lesson {
  id: string;
  title: string;
  orderIndex: number;
  estimatedMinutes: number | null;
  status: string;
}

interface Space {
  id: string;
  title: string;
  goal: string;
  difficulty: string;
  status: string;
  progress_percent: number;
}

export default function SpaceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const [space, setSpace] = useState<Space | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [showMenu, setShowMenu] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    async function load() {
      const id = params.id as string;
      if (!id) return;

      try {
        const { data: spaceData } = await supabase
          .from('learning_spaces')
          .select('*')
          .eq('id', id)
          .single();

        if (!spaceData) { router.push('/dashboard'); return; }

        setSpace({
          id: spaceData.id,
          title: spaceData.title,
          goal: spaceData.goal,
          difficulty: spaceData.difficulty,
          status: spaceData.status,
          progress_percent: spaceData.progressPercent ?? 0,
        });

        const { data: moduleData } = await supabase
          .from('modules')
          .select('*, lessons(*)')
          .eq('learningSpaceId', id)
          .order('orderIndex', { ascending: true });

        if (moduleData) {
          setModules(moduleData as unknown as Module[]);
          setExpandedModules(new Set(moduleData.slice(0, 1).map(m => m.id)));
        }
      } catch (err) {
        console.error('Failed to load space:', err);
        router.push('/dashboard');
      }

      setLoading(false);
    }
    load();
  }, [params.id]);

  const toggleModule = (id: string) => {
    setExpandedModules(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleArchive = async () => {
    if (!space) return;
    setArchiving(true);
    try {
      const { error } = await supabase.from('learning_spaces').update({ status: 'ARCHIVED' }).eq('id', space.id);
      if (error) throw error;
      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      console.error('Failed to archive space:', err?.message);
      setArchiving(false);
      setShowArchiveDialog(false);
    }
  };

  const handleDelete = async () => {
    if (!space) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('learning_spaces').delete().eq('id', space.id);
      if (error) throw error;
      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      console.error('Failed to delete space:', err?.message);
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Loading...">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </AppShell>
    );
  }

  if (!space) return null;

  const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const completedLessons = modules.reduce((acc, m) => acc + m.lessons.filter(l => l.status === 'COMPLETED').length, 0);

  return (
    <AppShell title={space.title}>
      <div className="p-6 space-y-6 max-w-4xl">
        {/* Breadcrumb */}
        <Breadcrumb items={[
          { href: '/spaces', label: 'Spaces' },
          { label: space.title },
        ]} />

        {/* Space Header */}
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold truncate">{space.title}</h1>
              <Badge variant="secondary" className="capitalize">{space.difficulty.toLowerCase()}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{space.goal}</p>
            <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <BookOpen className="h-4 w-4" />
                {modules.length} modules
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4" />
                {completedLessons}/{totalLessons} lessons
              </span>
            </div>
          </div>

          {/* Actions Menu */}
          <div className="relative">
            <Button variant="ghost" size="icon" onClick={() => setShowMenu(!showMenu)}>
              <MoreHorizontal className="h-5 w-5" />
            </Button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-48 rounded-xl border bg-card shadow-lg z-50 py-1" onClick={() => setShowMenu(false)}>
                <button
                  onClick={() => setShowArchiveDialog(true)}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-accent transition-colors"
                >
                  <Archive className="h-4 w-4" />
                  Archive space
                </button>
                <button
                  onClick={() => setShowDeleteDialog(true)}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-accent transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete space
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Overall Progress */}
        <Card className="bg-gradient-to-br from-primary/5 to-background border-primary/10">
          <CardContent className="flex items-center gap-6 py-6">
            <ProgressRing progress={space.progress_percent} size={80}>
              <span className="text-lg font-bold">{Math.round(space.progress_percent)}%</span>
            </ProgressRing>
            <div>
              <h3 className="font-semibold">Overall Progress</h3>
              <p className="text-sm text-muted-foreground">
                {completedLessons} of {totalLessons} lessons completed
              </p>
              <Button size="sm" className="mt-2" asChild>
                <Link href={`/spaces/${space.id}/learn`}>
                  Start Learning
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Modules */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Roadmap</h2>
          <div className="space-y-3">
            {modules.map((mod) => {
              const isExpanded = expandedModules.has(mod.id);
              const modCompleted = mod.lessons.filter(l => l.status === 'COMPLETED').length;
              const modProgress = mod.lessons.length > 0 ? (modCompleted / mod.lessons.length) * 100 : 0;

              return (
                <Card key={mod.id} className="overflow-hidden">
                  <button
                    onClick={() => toggleModule(mod.id)}
                    className="flex w-full items-center gap-4 p-4 text-left hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-primary/30">
                      <span className="text-sm font-bold text-primary">{mod.orderIndex + 1}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold truncate">{mod.title}</h3>
                        <Badge variant="outline" className="shrink-0 capitalize text-[10px]">
                          {mod.difficulty.toLowerCase()}
                        </Badge>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3 w-3" />
                          {mod.lessons.length} lessons
                        </span>
                        {mod.estimatedHours && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            ~{mod.estimatedHours}h
                          </span>
                        )}
                        <span>{Math.round(modProgress)}%</span>
                      </div>
                    </div>
                    <div className="hidden sm:block w-24">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${modProgress}%` }}
                        />
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                  </button>

                  {isExpanded && mod.lessons.length > 0 && (
                    <div className="border-t">
                      {mod.lessons.map((lesson) => (
                        <Link
                          key={lesson.id}
                          href={`/spaces/${space.id}/lessons/${lesson.id}`}
                          className="flex items-center gap-3 px-4 py-3 pl-16 hover:bg-accent/50 transition-colors group"
                        >
                          {lesson.status === 'COMPLETED' ? (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-green-500" />
                          ) : (
                            <Circle className="h-5 w-5 shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{lesson.title}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {lesson.estimatedMinutes && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {lesson.estimatedMinutes}min
                              </span>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </div>

      {/* Click outside to close menu */}
      {showMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Delete Space
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong className="text-foreground">{space.title}</strong>?
              This will permanently remove all modules, lessons, videos, and notes. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Archive Confirmation Dialog */}
      <Dialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Archive className="h-5 w-5" />
              Archive Space
            </DialogTitle>
            <DialogDescription>
              Archive <strong className="text-foreground">{space.title}</strong>?
              It will be hidden from your active spaces but all data will be preserved. You can restore it later.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowArchiveDialog(false)} disabled={archiving}>
              Cancel
            </Button>
            <Button onClick={handleArchive} disabled={archiving}>
              {archiving ? 'Archiving...' : 'Archive'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
