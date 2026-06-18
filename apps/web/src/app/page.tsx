'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { Button } from '@zylnio/ui';
import {
  ArrowRight,
  Play,
  Brain,
  Youtube,
  Sparkles,
  GraduationCap,
  Users,
  BookOpen,
  Zap,
  CheckCircle,
  ChevronDown,
  Menu,
  X,
  Github,
  Twitter,
  Linkedin,
  Globe,
  Target,
  BarChart3,
  Clock,
  Repeat,
  Trophy,
  Layers,
} from 'lucide-react';

// ─── Variants ───────────────────────────────────────────────
const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.21, 0.47, 0.32, 0.98] } },
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: [0.21, 0.47, 0.32, 0.98] } },
};

// ─── Section Wrapper ─────────────────────────────────────────
function Section({ children, className = '', id }: { children: React.ReactNode; className?: string; id?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  return (
    <motion.section
      ref={ref}
      id={id}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      variants={fadeInUp}
      className={className}
    >
      {children}
    </motion.section>
  );
}

function AnimatedCounter({ to, suffix = '', decimals = 0 }: { to: number; suffix?: string; decimals?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let startTime: number | null = null;
    const duration = 2000;
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(eased * to);
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [isInView, to]);

  return (
    <span ref={ref}>
      {count.toFixed(decimals)}{suffix}
    </span>
  );
}

const navLinks = [
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#features', label: 'Features' },
  { href: '/pricing', label: 'Pricing' },
];

// ─── Header ──────────────────────────────────────────────────
function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-500 ${
        scrolled ? 'glass shadow-lg shadow-black/20' : 'bg-transparent'
      }`}
    >
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <svg viewBox="0 0 512 512" className="h-9 w-9">
            <rect width="512" height="512" rx="120" fill="#4F46E5" />
            <path d="M140 170 H372 L140 342 H372" stroke="white" strokeWidth="42" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="370" cy="340" r="14" fill="#3B82F6" />
          </svg>
          <span className="text-lg font-bold tracking-tight text-white">
            Zylnio
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="relative text-sm font-medium text-white/60 transition-colors hover:text-white"
            >
              {link.label}
              <span className="absolute -bottom-1 left-0 h-[2px] w-0 bg-blue-500 transition-all duration-300 group-hover:w-full" />
            </Link>
          ))}
          <div className="flex items-center gap-3 pl-4 border-l border-white/10">
            <Link href="/login" className="text-sm font-medium text-white/60 transition-colors hover:text-white">
              Log in
            </Link>
            <Button asChild className="bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25">
              <Link href="/signup">
                Get Started <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </nav>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="relative z-50 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5 text-white" /> : <Menu className="h-5 w-5 text-white" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-white/10 bg-black/95 backdrop-blur-xl md:hidden"
          >
            <nav className="container flex flex-col gap-4 px-4 py-6">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-base font-medium text-white/60 transition-colors hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
                <Link href="/login" className="text-base font-medium text-white/60 hover:text-white">
                  Log in
                </Link>
                <Button asChild className="bg-blue-600 hover:bg-blue-500 text-white w-full">
                  <Link href="/signup">
                    Get Started <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

// ─── Floating Elements Data ──────────────────────────────────
const floatingElements = [
  { Icon: Youtube, x: '10%', y: '20%', delay: 0, size: 24, color: 'text-red-400' },
  { Icon: Brain, x: '85%', y: '25%', delay: 1, size: 22, color: 'text-blue-400' },
  { Icon: BookOpen, x: '15%', y: '65%', delay: 2, size: 20, color: 'text-emerald-400' },
  { Icon: Zap, x: '80%', y: '70%', delay: 0.5, size: 18, color: 'text-yellow-400' },
  { Icon: Sparkles, x: '50%', y: '15%', delay: 1.5, size: 16, color: 'text-purple-400' },
  { Icon: Layers, x: '90%', y: '50%', delay: 2.5, size: 20, color: 'text-cyan-400' },
];

// ─── Hero ────────────────────────────────────────────────────
function HeroSection() {
  const title = "Turn YouTube into\npersonalized courses";
  const titleLines = title.split('\n');

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background mesh */}
      <div className="absolute inset-0 bg-mesh animate-gradient-shift" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(217_91%_60%/0.08),transparent_70%)]" />

      {/* Grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      {/* Beam */}
      <div className="absolute top-0 left-1/2 h-[600px] w-[1px] -translate-x-1/2 bg-gradient-to-b from-transparent via-blue-500/20 to-transparent animate-beam will-change-transform" />

      {/* Floating elements — CSS-only for zero JS overhead */}
      {floatingElements.map((el, i) => (
        <div
          key={i}
          className="absolute hidden lg:block will-change-transform"
          style={{ left: el.x, top: el.y, animation: `float ${4 + el.delay * 0.8}s ease-in-out ${el.delay * 0.5}s infinite` }}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/40 backdrop-blur-sm will-change-transform">
            <el.Icon className={`h-5 w-5 ${el.color}`} />
          </div>
        </div>
      ))}

      <div className="container relative z-10 px-4 py-20 text-center">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-1.5"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500" />
          </span>
          <span className="text-xs font-medium text-blue-300">AI-Powered YouTube Course Generator</span>
        </motion.div>

        {/* Title with staggered lines */}
        <motion.h1
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          className="mx-auto max-w-5xl text-4xl font-bold leading-tight tracking-tight md:text-6xl lg:text-7xl"
        >
          {titleLines.map((line, i) => (
            <motion.span
              key={i}
              variants={{
                hidden: { opacity: 0, y: 30 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] } },
              }}
              className={`block ${i === 1 ? 'bg-gradient-to-r from-blue-400 via-indigo-300 to-violet-400 bg-clip-text text-transparent' : 'text-white'}`}
            >
              {line}
            </motion.span>
          ))}
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.6 }}
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/85 md:text-lg"
        >
          Drop any YouTube URL. Zylnio generates a complete course — 
          roadmap, quizzes, flashcards, notes, projects, and AI tutoring — in under 60 seconds.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 0.6 }}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <Button
            size="lg"
            asChild
            className="group relative h-12 overflow-hidden rounded-xl bg-blue-600 px-8 text-base font-semibold text-white shadow-lg shadow-blue-600/30 transition-all duration-300 hover:bg-blue-500 hover:shadow-blue-500/40 active:scale-[0.98]"
          >
            <Link href="/signup">
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              <span className="relative flex items-center gap-2">
                Start Learning Free
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            asChild
            className="h-12 rounded-xl border-white/20 bg-white/5 px-8 text-base font-medium text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/10 hover:border-white/30 active:scale-[0.98]"
          >
            <Link href="#how-it-works">
              <Play className="mr-2 h-4 w-4" />
              See How It Works
            </Link>
          </Button>
        </motion.div>

        {/* Trust bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 0.6 }}
          className="mt-12 flex flex-wrap items-center justify-center gap-6 text-xs text-white/50"
        >
          <span className="flex items-center gap-1.5">
            <CheckCircle className="h-3.5 w-3.5 text-green-500" />
            No credit card
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle className="h-3.5 w-3.5 text-green-500" />
            Free plan available
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle className="h-3.5 w-3.5 text-green-500" />
            Bring your own API key
          </span>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden md:block"
        >
          <div className="will-change-transform" style={{ animation: 'float 3s ease-in-out infinite' }}>
            <ChevronDown className="h-5 w-5 text-white/50" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── How It Works ────────────────────────────────────────────
const steps = [
  {
    icon: Youtube,
    title: '1. Paste a YouTube URL',
    description: 'Enter any educational YouTube video or playlist. Zylnio analyzes the content and structure automatically.',
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
  },
  {
    icon: Brain,
    title: '2. AI Generates Your Course',
    description: 'Our AI creates a complete curriculum: roadmap, lessons, quizzes, flashcards, projects, and study schedule.',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
  },
  {
    icon: GraduationCap,
    title: '3. Start Learning & Master',
    description: 'Follow your personalized learning journey with spaced repetition, AI tutoring, and progress tracking.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
  },
];

function HowItWorksSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="how-it-works" className="relative py-24 md:py-32">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-500/5 to-transparent" />
      <div className="container relative z-10 px-4">
        <motion.div
          ref={ref}
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
          variants={fadeInUp}
          className="text-center"
        >
          <span className="inline-block rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-1.5 text-xs font-medium text-blue-300">
            How It Works
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white md:text-4xl">
            From YouTube URL to complete course
          </h2>
          <p className="mt-3 text-white/60 max-w-xl mx-auto">
            Three simple steps to transform any video into a structured learning experience.
          </p>
        </motion.div>

        <div className="relative mt-16">
          {/* Connecting line */}
          <div className="absolute top-12 left-[calc(16.67%+12px)] right-[calc(16.67%+12px)] hidden md:block">
            <div className="h-[2px] bg-gradient-to-r from-red-500/30 via-blue-500/30 to-emerald-500/30">
              <motion.div
                initial={{ width: '0%' }}
                animate={isInView ? { width: '100%' } : { width: '0%' }}
                transition={{ duration: 1.5, delay: 0.5, ease: 'easeInOut' }}
                className="h-full bg-gradient-to-r from-red-500 via-blue-500 to-emerald-500"
              />
            </div>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: 0.3 + i * 0.2 }}
                className="relative flex flex-col items-center text-center"
              >
                <div className={`flex h-24 w-24 items-center justify-center rounded-2xl ${step.bg} ${step.border} border`}>
                  <step.icon className={`h-10 w-10 ${step.color}`} />
                </div>
                <h3 className="mt-6 text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60 max-w-xs">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Demo Section ────────────────────────────────────────────
function DemoSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section className="relative py-24 md:py-32">
      <div className="container px-4">
        <motion.div
          ref={ref}
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
          variants={fadeInUp}
          className="text-center"
        >
          <span className="inline-block rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-300">
            See It In Action
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white md:text-4xl">
            YouTube Video → Structured Course
          </h2>
          <p className="mt-3 text-white/60 max-w-xl mx-auto">
            Watch how Zylnio transforms raw video content into an organized learning system.
          </p>
        </motion.div>

        <div className="mt-16 grid gap-8 lg:grid-cols-2 lg:gap-16 items-center">
          {/* Before — YouTube */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="relative"
          >
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/40 backdrop-blur-sm">
              <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-red-500" />
                  <div className="h-3 w-3 rounded-full bg-yellow-500" />
                  <div className="h-3 w-3 rounded-full bg-green-500" />
                </div>
                <div className="ml-3 flex-1 rounded-md bg-white/5 px-3 py-1.5 text-xs text-white/60">
                  youtube.com/watch?v=...
                </div>
              </div>
              <div className="relative flex aspect-video items-center justify-center bg-gradient-to-br from-gray-900 to-gray-950">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600/90 shadow-lg shadow-red-600/30">
                    <Play className="ml-1 h-6 w-6 text-white" />
                  </div>
                </div>
                <div className="absolute bottom-3 left-3 rounded bg-black/70 px-2 py-1 text-xs text-white">
                  15:24
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-800">
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={isInView ? { width: '35%' } : { width: '0%' }}
                    transition={{ duration: 1.5, delay: 1, ease: 'easeInOut' }}
                    className="h-full bg-red-500"
                  />
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600" />
              <div>
                <p className="text-sm font-medium text-white">React State Management Explained</p>
                <p className="text-xs text-white/50">WebDev Simplified · 124K views</p>
              </div>
            </div>

            {/* Arrow for desktop */}
            <motion.div
              initial={{ opacity: 0, x: 0 }}
              animate={isInView ? { opacity: 1, x: [0, 10, 0] } : {}}
              transition={{ duration: 1.5, delay: 1.5, repeat: Infinity }}
              className="absolute -right-12 top-1/2 -translate-y-1/2 hidden lg:flex"
            >
              <ArrowRight className="h-8 w-8 text-blue-400" />
            </motion.div>
          </motion.div>

          {/* After — Course Output */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="space-y-4"
          >
            <div className="rounded-2xl border border-white/10 bg-black/40 backdrop-blur-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">React State Management</h3>
                <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                  12 Lessons
                </span>
              </div>
              <div className="space-y-2">
                {['Introduction to State', 'useState Deep Dive', 'useReducer Pattern', 'Context API', 'State Management Libraries'].map((topic, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={isInView ? { opacity: 1, x: 0 } : {}}
                    transition={{ duration: 0.4, delay: 0.8 + i * 0.1 }}
                    className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2"
                  >
                    <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${i === 0 ? 'bg-blue-500 text-white' : 'bg-white/10 text-white/60'}`}>
                      {i + 1}
                    </div>
                    <span className={`text-sm ${i === 0 ? 'text-white' : 'text-white/60'}`}>{topic}</span>
                    {i === 0 && <span className="ml-auto text-xs text-blue-400">Current</span>}
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              {[
                { label: 'Quizzes', icon: Zap, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
                { label: 'Flashcards', icon: Layers, color: 'text-purple-400', bg: 'bg-purple-500/10' },
                { label: 'Notes', icon: BookOpen, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                { label: 'Projects', icon: Target, color: 'text-blue-400', bg: 'bg-blue-500/10' },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.4, delay: 1.5 + i * 0.1 }}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 ${item.bg} px-3 py-2.5`}
                >
                  <item.icon className={`h-3.5 w-3.5 ${item.color}`} />
                  <span className="text-xs font-medium text-gray-300">{item.label}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── Features ────────────────────────────────────────────────
const features = [
  {
    icon: Brain,
    title: 'AI-Generated Courses',
    description: 'Enter any learning goal and get a complete curriculum with lessons, quizzes, and projects in seconds.',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    icon: Youtube,
    title: 'YouTube-Powered Learning',
    description: 'Watch curated educational videos organized into lesson sequences with AI-generated summaries.',
    color: 'text-red-400',
    bg: 'bg-red-500/10',
  },
  {
    icon: Repeat,
    title: 'Spaced Repetition',
    description: 'Built-in flashcard system with smart scheduling for long-term retention and mastery.',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
  },
  {
    icon: Zap,
    title: 'AI Quizzes & Flashcards',
    description: 'Auto-generated questions and flashcards from any video or lesson content.',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
  },
  {
    icon: Users,
    title: 'Study Groups',
    description: 'Learn together with shared roadmaps, notes, accountability tracking, and group challenges.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: BarChart3,
    title: 'Progress Tracking',
    description: 'Detailed analytics on your learning journey — streaks, mastery levels, and time spent.',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
  },
];

function FeaturesSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="features" className="relative py-24 md:py-32">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-500/5 to-transparent" />
      <div className="container relative z-10 px-4">
        <motion.div
          ref={ref}
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
          variants={fadeInUp}
          className="text-center"
        >
          <span className="inline-block rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-1.5 text-xs font-medium text-blue-300">
            Features
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white md:text-4xl">
            Everything you need to master any topic
          </h2>
          <p className="mt-3 text-white/60 max-w-xl mx-auto">
            One platform. All the tools. Zero friction.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
          variants={staggerContainer}
          className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((feature, i) => (
            <motion.div
              key={i}
              variants={scaleIn}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 transition-all duration-300 hover:border-blue-500/20 hover:bg-blue-500/[0.03] hover:shadow-lg hover:shadow-blue-500/5"
            >
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${feature.bg} border border-white/10 mb-4 transition-transform duration-300 group-hover:scale-110`}>
                <feature.icon className={`h-5.5 w-5.5 ${feature.color}`} />
              </div>
              <h3 className="font-semibold text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Stats ───────────────────────────────────────────────────
const stats = [
  { value: 50000, label: 'Courses Generated', suffix: '+', icon: Layers },
  { value: 100000, label: 'Active Learners', suffix: '+', icon: Users },
  { value: 95, label: 'Retention Rate', suffix: '%', icon: Trophy },
  { value: 60, label: 'Seconds to Generate', suffix: 's', icon: Clock },
];

function StatsSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <section className="relative py-20">
      <div className="container px-4">
        <motion.div
          ref={ref}
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
          variants={fadeInUp}
          className="rounded-3xl border border-white/[0.06] bg-gradient-to-br from-blue-500/5 to-transparent p-10 md:p-16"
        >
          <div className="grid gap-10 md:grid-cols-4">
            {stats.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.2 + i * 0.15 }}
                className="text-center"
              >
                <stat.icon className="mx-auto h-6 w-6 text-blue-400 mb-3" />
                <div className="text-3xl font-bold text-white md:text-4xl">
                  <AnimatedCounter to={stat.value} suffix={stat.suffix} />
                </div>
                <p className="mt-1.5 text-sm text-white/60">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── CTA ─────────────────────────────────────────────────────
function CTASection() {
  return (
    <Section className="relative py-24 md:py-32">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-500/10 to-transparent" />
      <div className="container relative z-10 px-4 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <h2 className="text-3xl font-bold text-white md:text-5xl leading-tight">
            Ready to transform your{' '}
            <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-violet-400 bg-clip-text text-transparent">learning journey</span>?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-white/60">
            Join thousands of learners who are turning YouTube into their personal classroom.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button
              size="lg"
              asChild
              className="group relative h-14 overflow-hidden rounded-xl bg-blue-600 px-10 text-base font-semibold text-white shadow-lg shadow-blue-600/30 animate-pulse-glow transition-all duration-300 hover:bg-blue-500 active:scale-[0.98]"
            >
              <Link href="/signup">
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <span className="relative flex items-center gap-2">
                  Get Started Free
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="h-14 rounded-xl border-white/20 bg-white/5 px-10 text-base font-medium text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/10 hover:border-white/30"
            >
              <Link href="/pricing">View Pricing</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </Section>
  );
}

// ─── Footer ──────────────────────────────────────────────────
function FooterSection() {
  const footerLinks = {
    Product: ['Features', 'Pricing', 'How It Works', 'Changelog'],
    Resources: ['Documentation', 'API Reference', 'Community', 'Blog'],
    Company: ['About', 'Careers', 'Contact', 'Privacy'],
  };

  return (
    <footer className="relative border-t border-white/[0.06] bg-black/60">
      <div className="container px-4 py-16">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand */}
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <svg viewBox="0 0 512 512" className="h-8 w-8">
                <rect width="512" height="512" rx="120" fill="#4F46E5" />
                <path d="M140 170 H372 L140 342 H372" stroke="white" strokeWidth="42" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <circle cx="370" cy="340" r="14" fill="#3B82F6" />
              </svg>
              <span className="text-base font-bold text-white">Zylnio</span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-white/50 max-w-xs">
              Turn any YouTube video into a complete personalized learning course with AI-powered tools.
            </p>
            <div className="mt-6 flex gap-3">
              {[Twitter, Github, Linkedin, Globe].map((Icon, i) => (
                <Link
                  key={i}
                  href="#"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-white/50 transition-all duration-200 hover:border-blue-500/30 hover:text-blue-400 hover:bg-blue-500/10"
                >
                  <Icon className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-sm font-semibold text-white">{title}</h4>
              <ul className="mt-4 space-y-3">
                {links.map((link) => (
                  <li key={link}>
                    <Link
                      href="#"
                      className="text-sm text-white/50 transition-colors duration-200 hover:text-blue-400"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-white/[0.06] pt-8 flex flex-col items-center justify-between gap-4 md:flex-row">
          <p className="text-xs text-gray-600">
            &copy; {new Date().getFullYear()} Zylnio. All rights reserved.
          </p>
          <div className="flex gap-6 text-xs text-gray-600">
            <Link href="#" className="hover:text-white/60 transition-colors">Terms</Link>
            <Link href="#" className="hover:text-white/60 transition-colors">Privacy</Link>
            <Link href="#" className="hover:text-white/60 transition-colors">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── Main Page ───────────────────────────────────────────────
export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#05080f]">
      <Header />
      <main>
        <HeroSection />
        <HowItWorksSection />
        <DemoSection />
        <FeaturesSection />
        <StatsSection />
        <CTASection />
      </main>
      <FooterSection />
    </div>
  );
}
