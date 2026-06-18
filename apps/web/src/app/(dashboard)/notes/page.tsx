'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button, Badge, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, toast } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import {
  StickyNote, BookOpen, Archive, Trash2, RotateCcw,
  AlertTriangle, Search,
} from 'lucide-react';

interface NoteItem {
  id: string;
  title: string;
  content: string;
  spaceTitle: string;
  spaceId: string;
  lessonId: string;
  updatedAt: string;
  isArchived: boolean;
  deletedAt: string | null;
}

type NoteTab = 'active' | 'archived' | 'trash';

export default function NotesPage() {
  const supabase = createClient();
  const router = useRouter();
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<NoteTab>('active');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<NoteItem | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { router.push('/login'); return; }

        const { data: noteData, error } = await supabase
          .from('notes')
          .select('*, learningSpace:learning_spaces(title)')
          .eq('userId', user.id)
          .order('updatedAt', { ascending: false });

        if (error) throw error;

        if (noteData?.length) {
          setNotes(noteData.map((n: any) => ({
            id: n.id,
            title: n.title,
            content: n.content || '',
            spaceTitle: n.learningSpace?.title || 'Unknown',
            spaceId: n.learningSpaceId,
            lessonId: n.lessonId,
            updatedAt: n.updatedAt,
            isArchived: n.isArchived ?? false,
            deletedAt: n.deletedAt ?? null,
          })));
        }
      } catch (err: any) {
        console.error('Failed to load notes:', err?.message);
        toast.error('Failed to load notes');
      }
      setLoading(false);
    })();
  }, []);

  const handleArchive = async (note: NoteItem, archive: boolean) => {
    try {
      const { error } = await supabase.from('notes').update({ isArchived: archive, updatedAt: new Date().toISOString() }).eq('id', note.id);
      if (error) throw error;
      setNotes(prev => prev.map(n => n.id === note.id ? { ...n, isArchived: archive } : n));
      toast.success(archive ? 'Note archived' : 'Note restored');
    } catch (err: any) {
      toast.error('Failed to update note');
      console.error(err?.message);
    }
  };

  const handleTrash = async (note: NoteItem) => {
    try {
      const { error } = await supabase.from('notes').update({
        deletedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).eq('id', note.id);
      if (error) throw error;
      setNotes(prev => prev.map(n => n.id === note.id ? { ...n, deletedAt: new Date().toISOString() } : n));
      toast.success('Note moved to trash');
    } catch (err: any) {
      toast.error('Failed to delete note');
      console.error(err?.message);
    }
  };

  const handleRestore = async (note: NoteItem) => {
    try {
      const { error } = await supabase.from('notes').update({
        deletedAt: null,
        updatedAt: new Date().toISOString(),
      }).eq('id', note.id);
      if (error) throw error;
      setNotes(prev => prev.map(n => n.id === note.id ? { ...n, deletedAt: null } : n));
      toast.success('Note restored from trash');
    } catch (err: any) {
      toast.error('Failed to restore note');
      console.error(err?.message);
    }
  };

  const handlePermanentDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('notes').delete().eq('id', deleteTarget.id);
      if (error) throw error;
      setNotes(prev => prev.filter(n => n.id !== deleteTarget.id));
      toast.success('Note permanently deleted');
      setShowDeleteDialog(false);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error('Failed to permanently delete note');
      console.error(err?.message);
    }
    setDeleting(false);
  };

  const filtered = useMemo(() => {
    return notes.filter(n => {
      if (tab === 'active') return !n.isArchived && !n.deletedAt;
      if (tab === 'archived') return n.isArchived && !n.deletedAt;
      if (tab === 'trash') return n.deletedAt !== null;
      return true;
    }).filter(n => {
      if (!search) return true;
      const q = search.toLowerCase();
      return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.spaceTitle.toLowerCase().includes(q);
    });
  }, [notes, tab, search]);

  if (loading) {
    return (
      <AppShell title="Notes">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Notes">
      <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Notes</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {filtered.length} note{filtered.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-48 lg:w-64 rounded-xl border border-white/5 bg-muted/10 pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-white/5">
          {[
            { id: 'active' as NoteTab, label: 'Active', count: notes.filter(n => !n.isArchived && !n.deletedAt).length },
            { id: 'archived' as NoteTab, label: 'Archived', count: notes.filter(n => n.isArchived && !n.deletedAt).length },
            { id: 'trash' as NoteTab, label: 'Trash', count: notes.filter(n => n.deletedAt).length },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
                tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.id === 'archived' && <Archive className="h-3.5 w-3.5" />}
              {t.id === 'trash' && <Trash2 className="h-3.5 w-3.5" />}
              {t.label}
              <span className="text-xs text-muted-foreground/60">({t.count})</span>
            </button>
          ))}
        </div>

        {/* Empty state */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-16 text-center">
            {tab === 'active' && <StickyNote className="mb-4 h-16 w-16 text-muted-foreground/20" />}
            {tab === 'archived' && <Archive className="mb-4 h-16 w-16 text-muted-foreground/20" />}
            {tab === 'trash' && <Trash2 className="mb-4 h-16 w-16 text-muted-foreground/20" />}
            <h3 className="text-lg font-semibold">
              {tab === 'active' && 'No notes yet'}
              {tab === 'archived' && 'No archived notes'}
              {tab === 'trash' && 'Trash is empty'}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              {tab === 'active' && 'Open a lesson and switch to the Notes tab to start taking structured notes.'}
              {tab === 'archived' && 'Archive notes to keep your workspace clean. They will appear here.'}
              {tab === 'trash' && 'Deleted notes appear here. They are permanently removed after 7 days.'}
            </p>
            {tab === 'active' && (
              <Button className="mt-6" onClick={() => router.push('/dashboard')}>
                <BookOpen className="mr-2 h-4 w-4" /> Go to Dashboard
              </Button>
            )}
          </div>
        ) : (
          /* Grid of notes — Google Keep style */
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map(note => (
              <div
                key={note.id}
                className="group relative rounded-xl border border-white/5 bg-card p-4 transition-all hover:shadow-lg hover:border-primary/20 hover:-translate-y-0.5"
              >
                {/* Actions — visible on hover */}
                <div className="absolute top-2 right-2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  {tab === 'active' && (
                    <>
                      <button
                        onClick={() => handleArchive(note, true)}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                        title="Archive"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleTrash(note)}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-destructive transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  {tab === 'archived' && (
                    <>
                      <button
                        onClick={() => handleArchive(note, false)}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                        title="Restore from archive"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleTrash(note)}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-destructive transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  {tab === 'trash' && (
                    <>
                      <button
                        onClick={() => handleRestore(note)}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-emerald-400 transition-colors"
                        title="Restore"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => { setDeleteTarget(note); setShowDeleteDialog(true); }}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-destructive transition-colors"
                        title="Delete permanently"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>

                {/* Content */}
                <Link href={`/spaces/${note.spaceId}/learn`} className="block">
                  <h3 className="font-semibold text-sm line-clamp-1 pr-12">{note.title}</h3>
                  <p className="mt-2 text-xs text-muted-foreground line-clamp-6 whitespace-pre-wrap break-words">
                    {note.content || 'No content'}
                  </p>
                </Link>

                {/* Footer */}
                <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-[10px]">{note.spaceTitle}</Badge>
                  <span className="text-[10px] text-muted-foreground ml-auto">
                    {new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                </div>

                {/* Trash badge */}
                {tab === 'trash' && note.deletedAt && (
                  <div className="mt-1 text-[10px] text-muted-foreground/60">
                    Deleted {new Date(note.deletedAt).toLocaleDateString()}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Permanent Delete Confirmation */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Permanently delete note?
            </DialogTitle>
            <DialogDescription>
              This action cannot be undone. The note "{deleteTarget?.title}" will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handlePermanentDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
