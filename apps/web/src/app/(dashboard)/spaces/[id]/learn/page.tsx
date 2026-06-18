'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { Button, Badge, toast } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import { FloatingAI } from '@/components/layout/floating-ai';
import {
  ArrowLeft, CheckCircle2, Circle, ChevronLeft, ChevronRight, Menu, X,
  ExternalLink, AlertTriangle, Clock, BookOpen, StickyNote, FileText, HelpCircle,
  Play,
} from 'lucide-react';

interface Module { id: string; title: string; orderIndex: number; lessons: Lesson[]; }
interface Lesson { id: string; title: string; orderIndex: number; content: string; status: string; estimatedMinutes: number | null; learningObjectives: string[]; keyConcepts: string[]; summary: string; }
interface Video { id: string; youtubeVideoId: string; title: string; channelName: string; durationSeconds: number | null; thumbnailUrl: string | null; }
interface Space { id: string; title: string; goal: string; }

export default function LearnPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  const [space, setSpace] = useState<Space | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOutline, setShowOutline] = useState(false);
  const [activeTab, setActiveTab] = useState<'content' | 'notes' | 'resources' | 'quiz'>('content');
  const [noteText, setNoteText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const [quiz, setQuiz] = useState<any>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const saveTimer = useRef<NodeJS.Timeout | null>(null);

  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const id = params.id as string;
      if (!id) return;

      try {
        const { data: spaceData, error: spaceError } = await supabase.from('learning_spaces').select('*').eq('id', id).single();
        if (spaceError) throw spaceError;
        if (!spaceData) { router.push('/dashboard'); return; }
        setSpace({ id: spaceData.id, title: spaceData.title, goal: spaceData.goal });

        const { data: moduleData, error: modError } = await supabase
          .from('modules').select('*, lessons(*)').eq('learningSpaceId', id)
          .order('orderIndex', { ascending: true });

        if (modError) throw modError;

        if (moduleData && moduleData.length > 0) {
          const mapped = moduleData.map(m => ({
            id: m.id, title: m.title, orderIndex: m.orderIndex,
            lessons: (m.lessons || []).sort((a: any, b: any) => a.orderIndex - b.orderIndex),
          }));
          setModules(mapped);
          const firstMod = mapped[0];
          if (firstMod?.lessons.length) {
            const first = firstMod.lessons[0];
            setActiveLesson(first);
          }
        }
      } catch (err: any) {
        console.error('Failed to load learning space:', err?.message);
        setLoadError(err?.message || 'Failed to load learning space');
      }
      setLoading(false);
    }
    load();
  }, [params.id]);

  // Load video for active lesson
  useEffect(() => {
    if (!activeLesson) return;
    supabase.from('videos').select('*').eq('lessonId', activeLesson.id).limit(1)
      .then(({ data }) => { setVideo(data?.[0] as Video || null); });
  }, [activeLesson?.id]);

  // Load note for active lesson
  useEffect(() => {
    if (!activeLesson) return;
    supabase.from('notes').select('content').eq('lessonId', activeLesson.id).limit(1)
      .then(({ data }) => {
        setNoteText(data?.[0]?.content || '');
        setNoteSaved(true);
      });
  }, [activeLesson?.id]);

  // Auto-save note
  useEffect(() => {
    if (!activeLesson || !space) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setNoteSaved(false);
    saveTimer.current = setTimeout(async () => {
      try {
        const { data: existing } = await supabase.from('notes').select('id').eq('lessonId', activeLesson.id).limit(1);
        if (existing?.length) {
          const { error } = await supabase.from('notes').update({ content: noteText, updatedAt: new Date().toISOString() }).eq('lessonId', activeLesson.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('notes').insert({
            id: crypto.randomUUID(), lessonId: activeLesson.id, learningSpaceId: space.id,
            userId: (await supabase.auth.getUser()).data.user?.id,
            title: activeLesson.title, content: noteText, isAiGenerated: false, isShared: false,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
          if (error) throw error;
        }
        setNoteSaved(true);
      } catch (err: any) {
        console.error('Failed to save note:', err?.message);
      }
    }, 1500);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [noteText]);

  const navigate = (dir: 'prev' | 'next') => {
    if (!modules.length) return;
    let mi = activeModuleIndex, li = activeLessonIndex;
    if (dir === 'next') {
      if (li < (modules[mi]?.lessons.length ?? 1) - 1) li++;
      else if (mi < modules.length - 1) { mi++; li = 0; } else return;
    } else {
      if (li > 0) li--;
      else if (mi > 0) { mi--; li = (modules[mi]?.lessons.length ?? 1) - 1; } else return;
    }
    const lesson = modules[mi]?.lessons[li];
    if (lesson) {
      setActiveModuleIndex(mi); setActiveLessonIndex(li); setActiveLesson(lesson);
      setActiveTab('content'); setQuiz(null); setQuizSubmitted(false); setQuizAnswers({});
    }
  };

  const markComplete = async () => {
    if (!activeLesson || !space) return;
    try {
      const { error: lessonErr } = await supabase.from('lessons').update({ status: 'COMPLETED', completedAt: new Date().toISOString() }).eq('id', activeLesson.id);
      if (lessonErr) throw lessonErr;
      const updated = [...modules];
      const currentMod = updated[activeModuleIndex];
      if (!currentMod) return;
      const modLessons = [...currentMod.lessons];
      const currentLesson = modLessons[activeLessonIndex];
      if (!currentLesson) return;
      modLessons[activeLessonIndex] = { ...currentLesson, status: 'COMPLETED' } as Lesson;
      updated[activeModuleIndex] = { ...currentMod, lessons: modLessons } as Module;
      setModules(updated);
      setActiveLesson({ ...activeLesson, status: 'COMPLETED' } as Lesson);
      const done = updated.reduce((a, m) => a + m.lessons.filter(l => l.status === 'COMPLETED').length, 0);
      const total = updated.reduce((a, m) => a + m.lessons.length, 0);
      const { error: spaceErr } = await supabase.from('learning_spaces').update({ progressPercent: total > 0 ? Math.round((done / total) * 100) : 0, updatedAt: new Date().toISOString() }).eq('id', space.id);
      if (spaceErr) throw spaceErr;
    } catch (err: any) {
      console.error('Failed to mark lesson complete:', err?.message);
      toast.error('Failed to save progress');
    }
  };

  const genQuiz = async () => {
    if (!activeLesson || quizLoading) return;
    setQuizLoading(true);
    try {
      const res = await fetch('/api/ai/quiz', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonTitle: activeLesson.title, lessonContent: activeLesson.content, moduleTitle: modules[activeModuleIndex]?.title }),
      });
      setQuiz(await res.json());
    } catch { setQuiz(null); }
    finally { setQuizLoading(false); }
  };

  const submitQuiz = () => setQuizSubmitted(true);
  const getScore = () => {
    if (!quiz?.questions) return 0;
    const c = quiz.questions.filter((q: any, i: number) => quizAnswers[i] === q.correctAnswer).length;
    return Math.round((c / quiz.questions.length) * 100);
  };

  if (loading) return <AppShell title="Loading..."><div className="flex items-center justify-center min-h-[70vh]"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div></AppShell>;
  if (loadError) return (
    <AppShell title="Error">
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-destructive">Failed to load learning space</h2>
        <p className="mt-1 text-sm text-muted-foreground max-w-md">{loadError}</p>
        <Button variant="outline" className="mt-6" onClick={() => router.push('/dashboard')}>
          Go to Dashboard
        </Button>
      </div>
    </AppShell>
  );
  if (!space || !activeLesson) return null;

  const currentMod = modules[activeModuleIndex];
  const total = modules.reduce((a, m) => a + m.lessons.length, 0);
  const done = modules.reduce((a, m) => a + m.lessons.filter(l => l.status === 'COMPLETED').length, 0);
  const num = modules.slice(0, activeModuleIndex).reduce((a, m) => a + m.lessons.length, 0) + activeLessonIndex + 1;
  const prog = total > 0 ? Math.round((done / total) * 100) : 0;
  const hasPrev = activeModuleIndex > 0 || activeLessonIndex > 0;
  const hasNext = activeModuleIndex < modules.length - 1 || (currentMod && activeLessonIndex < currentMod.lessons.length - 1);

  return (
    <AppShell title={activeLesson.title}>
      {/* Top bar */}
      <div className="sticky top-0 z-40 border-b border-white/5 bg-background/80 backdrop-blur-xl">
        <div className="flex items-center justify-between h-12 px-4 max-w-[1200px] mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            <Link href={`/spaces/${space.id}`} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground shrink-0">
              <ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline truncate max-w-[120px]">{space.title}</span>
            </Link>
            <span className="text-muted-foreground/30 hidden sm:block">|</span>
            <span className="text-xs text-muted-foreground">{num}/{total} · {prog}%</span>
            <div className="h-1 w-16 rounded-full bg-white/5 overflow-hidden hidden sm:block">
              <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all" style={{ width: `${prog}%` }} />
            </div>
          </div>
          <button onClick={() => setShowOutline(!showOutline)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            <Menu className="h-4 w-4" /> Course Outline
          </button>
        </div>
      </div>

      <div className="flex min-h-[calc(100vh-3rem)] relative">

        {/* Right edge hover tab — always visible */}
        {!showOutline && (
          <div
            className="fixed top-12 right-0 bottom-0 w-3 z-20 cursor-pointer group hidden lg:block"
            onClick={() => setShowOutline(true)}
            title="Open Course Outline"
          >
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-32 rounded-l-full bg-gradient-to-b from-indigo-500/20 via-indigo-500/60 to-violet-500/20 group-hover:w-1.5 group-hover:via-indigo-400/80 transition-all duration-200" />
          </div>
        )}

        {/* Right Course Panel */}
        <div className={`fixed top-12 right-0 bottom-0 w-72 lg:w-80 bg-card/95 backdrop-blur-xl border-l border-white/5 z-30 transform transition-transform duration-300 ease-out ${showOutline ? 'translate-x-0 shadow-2xl shadow-black/20' : 'translate-x-full'}`}>
          <div className="flex items-center justify-between p-4 border-b border-white/5">
            <h3 className="text-sm font-semibold">Course Outline</h3>
            <button onClick={() => setShowOutline(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="overflow-y-auto h-[calc(100%-3rem)] p-2">
            {modules.map((mod, mi) => (
              <div key={mod.id} className="mb-1">
                <div className="flex items-center gap-2 px-3 py-2">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/5 text-[10px] font-bold text-muted-foreground">{mod.orderIndex + 1}</div>
                  <span className="text-xs font-semibold text-muted-foreground truncate flex-1">{mod.title}</span>
                  <span className="text-[10px] text-muted-foreground">{mod.lessons.filter(l => l.status === 'COMPLETED').length}/{mod.lessons.length}</span>
                </div>
                {mod.lessons.map((l, li) => {
                  const active = mi === activeModuleIndex && li === activeLessonIndex;
                  return (
                    <button key={l.id} onClick={() => { setActiveModuleIndex(mi); setActiveLessonIndex(li); setActiveLesson(l); setShowOutline(false); setActiveTab('content'); setQuiz(null); }}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 pl-8 text-left text-sm transition-all ${active ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:bg-accent'}`}>
                      {l.status === 'COMPLETED' ? <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" /> : active ? <Play className="h-3 w-3 shrink-0 text-primary" /> : <Circle className="h-3 w-3 shrink-0" />}
                      <span className="truncate">{l.title}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Overlay */}
        {showOutline && <div className="fixed inset-0 z-25 bg-black/30 lg:hidden" onClick={() => setShowOutline(false)} />}

        {/* === MAIN CONTENT === */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[960px] mx-auto px-4 py-6 space-y-6">

            {/* Video Player */}
            {video ? (
              <VideoEmbed video={video} />
            ) : (
              <div className="aspect-video max-w-[960px] rounded-2xl bg-muted/20 border border-dashed border-white/10 flex items-center justify-center">
                <div className="text-center space-y-2">
                  <BookOpen className="h-10 w-10 mx-auto text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">No video for this lesson</p>
                </div>
              </div>
            )}

            {/* Lesson header */}
            <div>
              {currentMod && <Badge variant="secondary" className="mb-2 bg-primary/10 text-primary border-primary/20">{currentMod.title}</Badge>}
              <h1 className="text-xl lg:text-2xl font-bold">{activeLesson.title}</h1>
              {activeLesson.estimatedMinutes && (
                <p className="mt-1 text-sm text-muted-foreground flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> ~{activeLesson.estimatedMinutes} min</p>
              )}
            </div>

            {/* Tabs */}
            <div className="flex gap-1 border-b border-white/5 -mb-px">
              {[
                { id: 'content', label: 'Content', icon: FileText },
                { id: 'notes', label: 'Notes', icon: StickyNote },
                { id: 'resources', label: 'Key Concepts', icon: BookOpen },
                { id: 'quiz', label: 'Quiz', icon: HelpCircle },
              ].map(tab => (
                <button key={tab.id} onClick={() => { setActiveTab(tab.id as any); if (tab.id === 'quiz' && !quiz) genQuiz(); }}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
                  <tab.icon className="h-4 w-4" /> {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="animate-fade-in">
              {activeTab === 'content' && (
                <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-foreground prose-a:text-primary prose-code:bg-muted/50 prose-code:rounded-md prose-code:px-1.5 prose-code:py-0.5 prose-pre:bg-muted/30 prose-pre:border prose-pre:border-white/5 prose-pre:rounded-xl">
                  {activeLesson.learningObjectives?.length > 0 && (
                    <div className="not-prose mb-6 rounded-2xl bg-primary/5 border border-primary/10 p-5">
                      <h3 className="text-sm font-semibold mb-3">Learning Objectives</h3>
                      <ul className="space-y-2">
                        {activeLesson.learningObjectives.map((o, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{o}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <ReactMarkdown>{activeLesson.content || 'No content yet.'}</ReactMarkdown>
                  {activeLesson.summary && (
                    <div className="not-prose mt-6 rounded-2xl bg-muted/20 border border-white/5 p-5">
                      <h3 className="text-sm font-semibold mb-1">Summary</h3>
                      <p className="text-sm text-muted-foreground">{activeLesson.summary}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'notes' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <StickyNote className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">Lesson Notes</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs transition-colors ${noteSaved ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {noteSaved ? 'Saved' : 'Unsaved changes...'}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/5 bg-muted/10 overflow-hidden">
                    <div className="flex items-center gap-1 px-4 py-2 border-b border-white/5 bg-white/[0.02]">
                      <span className="text-[10px] text-muted-foreground">Markdown editor</span>
                      <span className="text-[10px] text-muted-foreground/40 ml-2">**bold** · *italic* · `code` · ```code block```</span>
                    </div>
                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Start writing your notes...&#10;&#10;Use **markdown** for formatting:&#10;- Bullet points&#10;- `inline code`&#10;&#10;```&#10;code blocks&#10;```"
                      className="w-full min-h-[350px] bg-transparent p-5 text-sm leading-relaxed resize-y focus:outline-none placeholder:text-muted-foreground/30 tabular-nums"
                      spellCheck={false}
                    />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{noteText.length} characters</span>
                    <span>·</span>
                    <span>{noteText.split('\n').length} lines</span>
                  </div>
                </div>
              )}

              {activeTab === 'resources' && (
                <div className="space-y-4">
                  {activeLesson.keyConcepts?.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold mb-3">Key Concepts</h3>
                      <div className="flex flex-wrap gap-2">
                        {activeLesson.keyConcepts.map((c, i) => (
                          <Badge key={i} variant="secondary" className="text-sm px-3 py-1.5">{c}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="rounded-2xl bg-muted/10 border border-white/5 p-5">
                    <h3 className="text-sm font-semibold mb-2">Additional Resources</h3>
                    <p className="text-sm text-muted-foreground">
                      Practice the concepts from this lesson by building small projects and reviewing the code examples above.
                      {video && <><br /><br />Rewatch the video for sections you found difficult.</>}
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'quiz' && (
                <div className="space-y-4">
                  {quizLoading ? (
                    <div className="text-center py-12 space-y-3">
                      <div className="h-8 w-8 mx-auto animate-spin rounded-full border-4 border-primary border-t-transparent" />
                      <p className="text-sm text-muted-foreground">Generating quiz questions...</p>
                    </div>
                  ) : quiz?.questions ? (
                    <>
                      {quiz.questions.map((q: any, i: number) => (
                        <div key={i} className="rounded-2xl border border-white/5 bg-muted/10 p-4 space-y-2">
                          <p className="text-sm font-medium">{i + 1}. {q.question}</p>
                          {q.type === 'mcq' && q.options ? (
                            <div className="space-y-1.5">
                              {q.options.map((opt: string, oi: number) => {
                                const isSelected = quizAnswers[i] === opt;
                                let border = 'border-white/5 hover:border-primary/30';
                                if (quizSubmitted) {
                                  border = opt === q.correctAnswer ? 'border-emerald-500 bg-emerald-500/10' : isSelected ? 'border-red-500 bg-red-500/10' : 'border-white/5';
                                }
                                return (
                                  <label key={oi} className={`flex items-center gap-2.5 rounded-xl border ${border} px-4 py-2.5 text-sm cursor-pointer transition-all`}>
                                    <input type="radio" name={`q${i}`} value={opt} checked={isSelected}
                                      onChange={() => setQuizAnswers(p => ({ ...p, [i]: opt }))} disabled={quizSubmitted} className="h-4 w-4" />
                                    {opt}
                                  </label>
                                );
                              })}
                            </div>
                          ) : (
                            <input value={quizAnswers[i] || ''} disabled={quizSubmitted}
                              onChange={(e) => setQuizAnswers(p => ({ ...p, [i]: e.target.value }))}
                              placeholder="Type your answer..." className="w-full rounded-xl border border-white/5 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                          )}
                          {quizSubmitted && q.explanation && <p className="text-xs text-muted-foreground mt-1">{q.explanation}</p>}
                        </div>
                      ))}
                      {!quizSubmitted ? (
                        <Button className="w-full rounded-2xl gradient-primary text-white" onClick={submitQuiz}>Submit Quiz</Button>
                      ) : (
                        <div className="text-center space-y-2 pt-4">
                          <p className="text-2xl font-bold gradient-text">Score: {getScore()}%</p>
                          <Button variant="outline" size="sm" onClick={() => { setQuiz(null); setQuizSubmitted(false); setQuizAnswers({}); }} className="rounded-xl">Retry</Button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-sm text-muted-foreground">Failed to generate quiz. <button onClick={genQuiz} className="text-primary hover:underline">Try again</button></p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Navigation */}
            <div className="flex items-center justify-between pt-6 border-t border-white/5">
              <Button variant="outline" onClick={() => navigate('prev')} disabled={!hasPrev} className="rounded-xl">
                <ChevronLeft className="mr-2 h-4 w-4" /> Previous
              </Button>
              <Button onClick={markComplete} variant={activeLesson.status === 'COMPLETED' ? 'outline' : 'default'}
                className={`rounded-xl ${activeLesson.status !== 'COMPLETED' ? 'gradient-primary text-white' : ''}`}>
                <CheckCircle2 className="mr-2 h-4 w-4" /> {activeLesson.status === 'COMPLETED' ? 'Completed ✓' : 'Mark Complete'}
              </Button>
              <Button variant="outline" onClick={() => navigate('next')} disabled={!hasNext} className="rounded-xl">
                Next <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating AI */}
      <FloatingAI lessonId={activeLesson.id} lessonTitle={activeLesson.title} lessonContent={activeLesson.content} moduleTitle={currentMod?.title || ''} courseTitle={space.title} />
    </AppShell>
  );
}

function VideoEmbed({ video }: { video: Video }) {
  const [error, setError] = useState(false);

  if (error) {
    return (
      <div className="max-w-[960px] rounded-2xl border border-white/10 bg-card overflow-hidden">
        <a href={`https://www.youtube.com/watch?v=${video.youtubeVideoId}`} target="_blank" rel="noopener noreferrer" className="block">
          <div className="aspect-video relative">
            {video.thumbnailUrl ? (
              <img src={video.thumbnailUrl} alt={video.title} className="h-full w-full object-cover" loading="lazy" />
            ) : <div className="h-full bg-muted/20" />}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/50 backdrop-blur-sm">
              <AlertTriangle className="h-10 w-10 text-amber-400" />
              <p className="text-sm text-white font-medium">Embedding disabled by creator</p>
              <span className="text-xs text-white/70 flex items-center gap-1 hover:underline">
                Watch on YouTube <ExternalLink className="h-3 w-3" />
              </span>
            </div>
          </div>
        </a>
        <div className="p-4">
          <p className="font-medium">{video.title}</p>
          <p className="text-sm text-muted-foreground">{video.channelName}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] rounded-2xl border border-white/10 bg-card overflow-hidden group">
      <div className="aspect-video relative bg-black">
        <iframe
          src={`https://www.youtube.com/embed/${video.youtubeVideoId}`}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
          onError={() => setError(true)}
          loading="lazy"
        />
      </div>
      <div className="p-4 flex items-center justify-between">
        <div className="min-w-0">
          <p className="font-medium truncate">{video.title}</p>
          <p className="text-sm text-muted-foreground">{video.channelName}</p>
        </div>
      </div>
    </div>
  );
}
