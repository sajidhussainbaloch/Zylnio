'use client';

import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Button } from '@zylnio/ui';
import { Sparkles, X, Send, BookMarked } from 'lucide-react';

interface FloatingAIProps {
  lessonId: string;
  lessonTitle: string;
  lessonContent: string;
  moduleTitle: string;
  courseTitle: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function FloatingAI({ lessonId, lessonTitle, lessonContent, moduleTitle, courseTitle }: FloatingAIProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [genFlashcards, setGenFlashcards] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const generateFlashcardsForLesson = async () => {
    setGenFlashcards(true);
    try {
      const res = await fetch('/api/ai/flashcards', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, lessonContent, lessonTitle, moduleTitle }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Generated ${data.cards?.length || 0} flashcards! 🎉\n\n${(data.cards || []).map((c: any, i: number) => `${i + 1}. **${c.front}** — ${c.back}`).join('\n\n')}\n\nGo to **Flashcards** in the sidebar to review them.`,
      }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Failed to generate flashcards. Try again.' }]);
    } finally {
      setGenFlashcards(false);
    }
  };

  const send = async () => {
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, context: { lessonTitle, lessonContent, moduleTitle, courseTitle }, history }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply || 'Sorry, try again.' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/40 transition-all hover:scale-105 active:scale-95 animate-fade-in"
        >
          <Sparkles className="h-6 w-6" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-primary" />
          </span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-card/95 backdrop-blur-2xl shadow-2xl shadow-black/20 animate-scale-in overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/5 gradient-hero">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> AI Tutor
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Learning: {lessonTitle}</p>
            </div>
            <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={chatRef} className="h-[320px] overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-12 space-y-2">
                <Sparkles className="h-8 w-8 mx-auto text-primary/40" />
                <p className="text-sm text-muted-foreground">Ask me anything about this lesson</p>
                <div className="flex flex-wrap gap-1.5 justify-center mt-3">
                  {['Explain this simply', 'Give me an example', 'Key points?'].map(q => (
                    <button key={q} onClick={() => { setInput(q); }}
                      className="px-2.5 py-1 text-[11px] rounded-lg bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors">{q}</button>
                  ))}
                  <button onClick={generateFlashcardsForLesson} disabled={genFlashcards}
                    className="px-2.5 py-1 text-[11px] rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors flex items-center gap-1 disabled:opacity-50">
                    <BookMarked className="h-3 w-3" /> {genFlashcards ? 'Generating...' : 'Gen Flashcards'}
                  </button>
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'bg-primary text-white' : 'bg-muted/50 prose prose-sm dark:prose-invert'}`}>
                  {m.role === 'assistant' ? <ReactMarkdown>{m.content}</ReactMarkdown> : m.content}
                </div>
              </div>
            ))}
            {loading && <div className="flex justify-start"><div className="rounded-2xl bg-muted/50 px-4 py-2.5 text-sm text-muted-foreground animate-pulse">Thinking...</div></div>}
          </div>

          {/* Input */}
          <div className="border-t border-white/5 p-3 flex gap-2">
            <input
              value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
              placeholder="Ask about this lesson..."
              className="flex-1 rounded-xl border border-white/5 bg-white/5 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground/40"
            />
            <Button size="sm" onClick={send} disabled={!input.trim() || loading} className="rounded-xl gradient-primary text-white">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
