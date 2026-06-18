'use client';

import { Card, CardContent, Badge } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { ArrowRight, CheckCircle, Target, Clock, Lightbulb, Code, FlaskConical } from 'lucide-react';

const PROJECT_TEMPLATES = [
  { id: 'beginner', label: 'Beginner', icon: Lightbulb, color: 'emerald', description: 'Practice fundamentals' },
  { id: 'intermediate', label: 'Intermediate', icon: Code, color: 'amber', description: 'Build real apps' },
  { id: 'advanced', label: 'Advanced', icon: FlaskConical, color: 'violet', description: 'Master concepts' },
];

const PLACEHOLDER_PROJECTS = [
  { title: 'Personal Portfolio Website', module: 'HTML & CSS', difficulty: 'beginner', tasks: 5, hours: 4 },
  { title: 'ToDo App with State', module: 'React Basics', difficulty: 'beginner', tasks: 4, hours: 3 },
  { title: 'Weather Dashboard', module: 'APIs & Fetching', difficulty: 'intermediate', tasks: 6, hours: 6 },
  { title: 'Full-Stack Blog', module: 'Backend', difficulty: 'intermediate', tasks: 8, hours: 10 },
  { title: 'Real-time Chat App', module: 'WebSockets', difficulty: 'advanced', tasks: 10, hours: 14 },
  { title: 'E-Commerce Platform', module: 'Full Stack', difficulty: 'advanced', tasks: 12, hours: 20 },
];

export default function ProjectsPage() {
  return (
    <AppShell title="Projects">
      <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-sm text-muted-foreground mt-1">Apply what you learn by building real projects</p>
        </div>

        {/* Difficulty Tiers */}
        <div className="grid gap-4 sm:grid-cols-3">
          {PROJECT_TEMPLATES.map(tier => (
            <Card key={tier.id} className={`border-${tier.color}-500/20 bg-${tier.color}-500/5 card-hover`}>
              <CardContent className="p-5 space-y-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-${tier.color}-500/10`}>
                  <tier.icon className={`h-5 w-5 text-${tier.color}-400`} />
                </div>
                <div>
                  <h3 className="font-semibold">{tier.label}</h3>
                  <p className="text-xs text-muted-foreground">{tier.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Project Cards */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Suggested Projects</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PLACEHOLDER_PROJECTS.map(project => (
              <Card key={project.title} className="card-hover group cursor-pointer">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-sm">{project.title}</h3>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px]">{project.module}</Badge>
                    <Badge variant="outline" className={`text-[10px] ${project.difficulty === 'beginner' ? 'text-emerald-400 border-emerald-400/20' : project.difficulty === 'intermediate' ? 'text-amber-400 border-amber-400/20' : 'text-violet-400 border-violet-400/20'}`}>
                      {project.difficulty}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3" /> {project.tasks} tasks</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> ~{project.hours}h</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* CTA */}
        <Card className="border-dashed border-white/10 gradient-hero">
          <CardContent className="flex items-center gap-6 py-8">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
              <Target className="h-7 w-7 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">AI-Powered Project Generator</h3>
              <p className="text-sm text-muted-foreground">Coming soon — describe your skill level and get a custom project plan with requirements and AI code review.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
