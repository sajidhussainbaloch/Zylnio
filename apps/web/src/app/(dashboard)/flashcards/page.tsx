'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, CardContent } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import { BookMarked, ThumbsUp, ThumbsDown, RotateCw, Brain, Sparkles } from 'lucide-react';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  lessonTitle: string;
  moduleTitle: string;
  spaceTitle: string;
}

export default function FlashcardsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [stats, setStats] = useState({ due: 0, mastered: 0, total: 0 });

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }

      const { data: flashcards } = await supabase
        .from('flashcards')
        .select('*, lesson:lessons(title, module:modules(title, learningSpace:learning_spaces(title)))');

      if (flashcards?.length) {
        const mapped = flashcards.map((f: any) => ({
          id: f.id, front: f.front, back: f.back,
          lessonTitle: f.lesson?.title || 'Unknown lesson',
          moduleTitle: f.lesson?.module?.title || '',
          spaceTitle: f.lesson?.module?.learningSpace?.title || '',
        }));
        setCards(mapped);
        setStats({ due: mapped.length, mastered: 0, total: mapped.length });
      }
      setLoading(false);
    })();
  }, []);

  const current = cards[currentIdx];

  const handleResponse = async () => {
    setReviewing(true);
    setTimeout(() => {
      if (currentIdx < cards.length - 1) {
        setCurrentIdx(currentIdx + 1);
        setFlipped(false);
      } else {
        setCurrentIdx(0);
        setFlipped(false);
      }
      setReviewing(false);
    }, 300);
  };

  if (loading) {
    return (
      <AppShell title="Flashcards">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Flashcards">
      <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold">Flashcards</h1>
          <p className="text-sm text-muted-foreground mt-1">Spaced repetition review</p>
        </div>

        {cards.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center py-16 text-center">
              <BookMarked className="h-16 w-16 text-muted-foreground/20 mb-4" />
              <h3 className="text-lg font-semibold">No flashcards yet</h3>
              <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                Complete lessons and generate flashcards from the learning page to start reviewing.
              </p>
              <Button className="mt-6 rounded-xl gradient-primary text-white" onClick={() => router.push('/dashboard')}>
                <Brain className="mr-2 h-4 w-4" /> Back to Dashboard
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <Card className="bg-amber-500/5 border-amber-500/20">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-amber-400">{stats.due}</p>
                  <p className="text-xs text-muted-foreground">Due</p>
                </CardContent>
              </Card>
              <Card className="bg-emerald-500/5 border-emerald-500/20">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-emerald-400">{stats.mastered}</p>
                  <p className="text-xs text-muted-foreground">Mastered</p>
                </CardContent>
              </Card>
              <Card className="bg-violet-500/5 border-violet-500/20">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-violet-400">{stats.total}</p>
                  <p className="text-xs text-muted-foreground">Total</p>
                </CardContent>
              </Card>
            </div>

            {/* Card */}
            <div className="relative perspective-1000">
              <div
                onClick={() => !reviewing && setFlipped(!flipped)}
                className={`relative w-full min-h-[280px] rounded-3xl border border-white/10 bg-card cursor-pointer transition-all duration-500 transform-style-3d ${flipped ? 'rotate-y-180' : ''} hover:border-primary/30 ${reviewing ? 'pointer-events-none' : ''}`}
              >
                {/* Front */}
                <div className={`absolute inset-0 flex flex-col items-center justify-center p-8 text-center backface-hidden ${flipped ? 'opacity-0' : ''}`}>
                  <p className="text-xs text-muted-foreground mb-2">{current?.moduleTitle} · {current?.lessonTitle}</p>
                  <p className="text-lg font-semibold">{current?.front}</p>
                  <p className="mt-4 text-xs text-muted-foreground">Tap to reveal answer</p>
                </div>
                {/* Back */}
                <div className={`absolute inset-0 flex flex-col items-center justify-center p-8 text-center backface-hidden rotate-y-180 ${flipped ? '' : 'opacity-0'}`}>
                  <p className="text-lg">{current?.back}</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            {flipped && !reviewing && (
              <div className="flex justify-center gap-3 animate-fade-in">
                <Button variant="outline" className="rounded-xl text-red-400 border-red-400/20 hover:bg-red-400/10" onClick={handleResponse}>
                  <ThumbsDown className="mr-2 h-4 w-4" /> Hard
                </Button>
                <Button variant="outline" className="rounded-xl text-amber-400 border-amber-400/20 hover:bg-amber-400/10" onClick={handleResponse}>
                  <RotateCw className="mr-2 h-4 w-4" /> Medium
                </Button>
                <Button variant="outline" className="rounded-xl text-emerald-400 border-emerald-400/20 hover:bg-emerald-400/10" onClick={handleResponse}>
                  <ThumbsUp className="mr-2 h-4 w-4" /> Easy
                </Button>
              </div>
            )}

            <div className="text-center text-xs text-muted-foreground">
              Card {currentIdx + 1} of {cards.length}
            </div>
          </>
        )}

        {/* Generate prompt */}
        {cards.length === 0 && (
          <div className="rounded-2xl bg-primary/5 border border-primary/10 p-6 text-center">
            <Sparkles className="h-8 w-8 mx-auto text-primary mb-2" />
            <h3 className="font-semibold">Generate Flashcards</h3>
            <p className="text-sm text-muted-foreground mt-1">Open any lesson, click the AI Tutor, and ask it to generate flashcards from the content.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
