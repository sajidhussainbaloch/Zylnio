'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { Sparkles, Brain, Send, ArrowRight, Loader2 } from 'lucide-react';

interface Question {
  text: string;
  answered: boolean;
  answer: string;
}

export default function NewSpacePage() {
  const router = useRouter();
  const [goalText, setGoalText] = useState('');
  const [phase, setPhase] = useState<'input' | 'questions' | 'generating'>('input');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const [genStatus, setGenStatus] = useState('');
  const [genProgress, setGenProgress] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLInputElement>(null);

  const handleSubmitGoal = async () => {
    if (!goalText.trim()) return;
    setAnalyzing(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/generate', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: goalText.trim() }),
        signal: controller.signal,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze goal');
      }

      if (data.needsQuestions && data.questions.length > 0) {
        setQuestions(data.questions.map((q: string) => ({
          text: q,
          answered: false,
          answer: '',
        })));
        setPhase('questions');
        setCurrentQuestion(0);
        setTimeout(() => answerRef.current?.focus(), 100);
      } else {
        startGeneration(data.difficulty, data.dailyMinutes, data.refinedGoal);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to analyze goal. Check your API key in Settings.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnswer = () => {
    if (!answer.trim()) return;

    const updated = [...questions];
    const current = updated[currentQuestion];
    if (!current) return;
    updated[currentQuestion] = { ...current, answer: answer.trim(), answered: true };
    setQuestions(updated);
    setAnswer('');

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setTimeout(() => answerRef.current?.focus(), 100);
    } else {
      startGenerationWithAnswers(updated);
    }
  };

  const startGenerationWithAnswers = (answeredQuestions: Question[]) => {
    const answers: Record<number, string> = {};
    answeredQuestions.forEach((q, i) => { answers[i] = q.answer; });

    startGeneration('intermediate', 30, goalText.trim(), answers);
  };

  const startGeneration = (difficulty: string, dailyMinutes: number, refinedGoal: string, userAnswers?: Record<number, string>) => {
    setPhase('generating');
    setGenStatus('Starting...');
    setGenProgress(0);

    fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goal: refinedGoal,
        difficulty,
        dailyMinutes,
        userAnswers,
      }),
    }).then(res => {
      if (!res.ok) throw new Error('Failed to start');
      return res.json();
    }).then(({ generationId }) => {
      pollGeneration(generationId);
    }).catch(() => {
      toast.error('Failed to start generation');
      setPhase('input');
    });
  };

  const pollGeneration = (id: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/generate?id=${id}`);
        const data = await res.json();

        if (data.status === 'error') {
          clearInterval(interval);
          toast.error(data.error || 'Generation failed');
          setPhase('input');
          return;
        }

        const labels: Record<string, string> = {
          analyzing: 'Analyzing...',
          roadmap: 'Designing your roadmap...',
          lessons: 'Creating lessons...',
          videos: 'Curating videos...',
          complete: 'Done!',
        };

        setGenStatus(labels[data.status] || data.status);
        setGenProgress(data.progress);

        if (data.status === 'complete') {
          clearInterval(interval);
          toast.success('Course ready!');
          router.push(`/spaces/${data.result.spaceId}`);
          router.refresh();
        }
      } catch {
        clearInterval(interval);
        toast.error('Lost connection');
        setPhase('input');
      }
    }, 1200);
  };

  if (phase === 'generating') {
    return (
      <AppShell title="Creating your space...">
        <div className="flex min-h-[80vh] items-center justify-center p-6">
          <div className="w-full max-w-md space-y-8 text-center">
            <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
              <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <Brain className="h-10 w-10 text-primary animate-bounce" />
              </div>
            </div>

            <div>
              <h1 className="text-2xl font-bold">Building Your Course</h1>
              <p className="mt-2 text-muted-foreground">{genStatus}</p>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
                style={{ width: `${genProgress}%` }}
              />
            </div>
            <p className="text-sm text-muted-foreground">{genProgress}%</p>

            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              {['Roadmap', 'Lessons', 'Videos', 'Complete'].map((stage, i) => {
                const done = genProgress >= (i + 1) * 25;
                return (
                  <div key={stage} className={`rounded-lg border p-2 transition-all ${done ? 'border-primary/50 bg-primary/5 text-primary' : 'opacity-40'}`}>
                    {done ? '\u2713' : '\u25CB'} {stage}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  if (phase === 'questions') {
    const isLast = currentQuestion === questions.length - 1;
    const allAnswered = questions.every(q => q.answered);

    return (
      <AppShell title="New Learning Space">
        <div className="flex min-h-[80vh] items-center justify-center p-6">
          <div className="w-full max-w-xl space-y-6">
            <div className="text-center mb-2">
              <div className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-4 py-1.5 text-sm">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>Let me understand your goal better</span>
              </div>
            </div>

            <div className="space-y-3">
              {questions.map((q, i) => (
                <div key={i} className={`rounded-xl border p-4 transition-all ${i === currentQuestion ? 'border-primary/50 bg-primary/5 shadow-sm' : i < currentQuestion ? 'border-border/40 bg-card/50' : 'opacity-30'}`}>
                  <p className="text-sm font-medium">{q.text}</p>
                  {q.answered && (
                    <p className="mt-2 text-sm text-primary">{q.answer}</p>
                  )}
                </div>
              ))}
            </div>

            {!allAnswered && (
              <div className="flex gap-2">
                <input
                  ref={answerRef}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer..."
                  className="flex-1 rounded-xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAnswer(); }}
                />
                <button
                  onClick={handleAnswer}
                  disabled={!answer.trim()}
                  className="rounded-xl bg-primary px-4 py-3 text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-all active:scale-95"
                >
                  {isLast ? <Sparkles className="h-5 w-5" /> : <ArrowRight className="h-5 w-5" />}
                </button>
              </div>
            )}

            {allAnswered && (
              <button
                onClick={() => startGenerationWithAnswers(questions)}
                className="w-full rounded-xl bg-primary px-6 py-4 text-primary-foreground font-medium hover:bg-primary/90 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <Sparkles className="h-5 w-5" />
                Generate My Course
              </button>
            )}

            <div className="text-center text-xs text-muted-foreground">
              Question {Math.min(currentQuestion + 1, questions.length)} of {questions.length}
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="New Learning Space">
      <div className="flex min-h-[85vh] flex-col items-center justify-center px-4">
        <div className="w-full max-w-2xl">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">What do you want to learn?</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Describe your goal and I&apos;ll build a complete video course
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-lg transition-shadow focus-within:border-primary/50 focus-within:shadow-xl focus-within:ring-1 focus-within:ring-primary/20">
            {analyzing && (
              <div className="absolute inset-0 z-10 bg-card/95 flex flex-col items-center justify-center gap-4">
                <div className="relative flex h-16 w-16 items-center justify-center">
                  <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <Brain className="h-6 w-6 text-primary animate-pulse" />
                  </div>
                </div>
                <p className="text-sm font-medium text-muted-foreground">Analyzing your goal...</p>
                <button
                  type="button"
                  onClick={() => {
                    abortRef.current?.abort();
                    setAnalyzing(false);
                  }}
                  className="rounded-lg border px-4 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={goalText}
              onChange={(e) => {
                setGoalText(e.target.value);
                if (textareaRef.current) {
                  textareaRef.current.style.height = 'auto';
                  textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 240) + 'px';
                }
              }}
              placeholder="e.g. I want to learn React from scratch to get a job in 2 months"
              className="w-full resize-none bg-transparent px-5 pt-5 pb-16 text-base leading-relaxed placeholder:text-muted-foreground/40 focus:outline-none"
              rows={3}
              disabled={analyzing}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmitGoal();
                }
              }}
            />

            <div className="flex items-center justify-between border-t border-border/40 px-3 py-2">
              <span className="text-xs text-muted-foreground">
                Powered by DeepSeek V4 Flash Free
              </span>
              <button
                onClick={handleSubmitGoal}
                disabled={!goalText.trim() || analyzing}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
              >
                {analyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                {analyzing ? 'Analyzing...' : 'Generate'}
              </button>
            </div>
          </div>

          <p className="mt-3 text-center text-xs text-muted-foreground/60">
            Press Enter to generate · Shift+Enter for new line
          </p>
        </div>
      </div>
    </AppShell>
  );
}
