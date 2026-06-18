'use client';

import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Button } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { Sparkles, Send, Zap, FileText, HelpCircle, MessageCircle } from 'lucide-react';

interface Message { role: 'user' | 'assistant'; content: string; }

export default function TutorPage() {
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: 'Hi! I\'m your AI tutor. Ask me anything about your courses, or I can help you understand concepts, generate study guides, and test your knowledge. What would you like to learn today?',
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, context: {}, history: messages.map(m => ({ role: m.role, content: m.content })) }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply || 'Sorry, try again.' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error.' }]);
    } finally { setLoading(false); }
  };

  const quickActions = [
    { label: 'Summarize my progress', icon: FileText, prompt: 'Summarize what I have learned so far and suggest next steps.' },
    { label: 'Explain a concept', icon: HelpCircle, prompt: 'I want to understand a difficult concept. Help me learn it step by step.' },
    { label: 'Generate flashcards', icon: Zap, prompt: 'Generate 5 flashcards to help me study from my recent lessons.' },
    { label: 'Quiz me', icon: MessageCircle, prompt: 'Give me a quick quiz on topics I\'ve been studying.' },
  ];

  return (
    <AppShell title="AI Tutor">
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        {/* Header */}
        <div className="shrink-0 p-4 border-b border-white/5 bg-card/50 backdrop-blur-xl">
          <h1 className="text-xl font-bold flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> AI Tutor</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Your personal learning assistant</p>
        </div>

        {/* Messages */}
        <div ref={chatRef} className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] lg:max-w-[60%] rounded-2xl px-5 py-3 text-sm leading-relaxed ${m.role === 'user' ? 'bg-primary text-white' : 'bg-muted/40 border border-white/5 prose prose-sm dark:prose-invert'}`}>
                {m.role === 'assistant' ? <ReactMarkdown>{m.content}</ReactMarkdown> : m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-muted/40 border border-white/5 px-5 py-3 text-sm text-muted-foreground">Thinking...</div>
            </div>
          )}
        </div>

        {/* Quick actions + Input */}
        <div className="shrink-0 border-t border-white/5 bg-card/50 backdrop-blur-xl p-4 space-y-3">
          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-2">
              {quickActions.map(action => (
                <button key={action.label} onClick={() => setInput(action.prompt)}
                  className="flex items-center gap-1.5 rounded-xl border border-white/5 px-3 py-2 text-xs text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors">
                  <action.icon className="h-3.5 w-3.5" /> {action.label}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
              placeholder="Ask anything..."
              className="flex-1 rounded-2xl border border-white/5 bg-white/5 px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground/40" />
            <Button onClick={send} disabled={!input.trim() || loading} className="rounded-2xl gradient-primary text-white px-5">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
