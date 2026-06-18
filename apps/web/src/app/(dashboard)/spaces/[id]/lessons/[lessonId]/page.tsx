'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { Button, Card, CardContent, Badge } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import { BookOpen, CheckCircle2, ArrowLeft, Clock, ExternalLink, AlertTriangle } from 'lucide-react';

interface LessonData {
  id: string;
  title: string;
  content: string;
  status: string;
  estimatedMinutes: number | null;
  learningObjectives: string[];
  keyConcepts: string[];
  summary: string;
  moduleId: string;
  module?: { title: string; learningSpaceId: string };
}

interface Video {
  id: string;
  youtubeVideoId: string;
  title: string;
  channelName: string;
  thumbnailUrl: string | null;
}

export default function LessonDetailPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [, setSpaceTitle] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const lessonId = params.lessonId as string;
      const spaceId = params.id as string;
      if (!lessonId || !spaceId) return;

      const { data: lessonData } = await supabase
        .from('lessons')
        .select('*, module:modules(title, learningSpaceId)')
        .eq('id', lessonId)
        .single();

      if (!lessonData) { router.push(`/spaces/${spaceId}`); return; }

      setLesson(lessonData as unknown as LessonData);

      const { data: spaceData } = await supabase
        .from('learning_spaces')
        .select('title')
        .eq('id', spaceId)
        .single();
      if (spaceData) setSpaceTitle(spaceData.title);

      const { data: videoData } = await supabase
        .from('videos')
        .select('*')
        .eq('lessonId', lessonId);
      if (videoData) setVideos(videoData as Video[]);

      setLoading(false);
    }
    load();
  }, [params.lessonId, params.id]);

  const markComplete = async () => {
    if (!lesson) return;
    await supabase.from('lessons').update({ status: 'COMPLETED', completedAt: new Date().toISOString() }).eq('id', lesson.id);
    setLesson({ ...lesson, status: 'COMPLETED' });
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

  if (!lesson) return null;

  return (
    <AppShell title={lesson.title}>
      <div className="max-w-3xl mx-auto p-6 lg:p-10 space-y-6">
        {/* Back link */}
        <Link
          href={`/spaces/${params.id}/learn`}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to learning
        </Link>

        {/* Header */}
        <div>
          <Badge variant="outline" className="mb-2">
            {lesson.module?.title ?? 'Lesson'}
          </Badge>
          <h1 className="text-2xl font-bold">{lesson.title}</h1>
          {lesson.estimatedMinutes && (
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-3 w-3" />
              {lesson.estimatedMinutes} minutes
            </p>
          )}
        </div>

        {/* Objectives */}
        {lesson.learningObjectives?.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-2">Learning Objectives</h3>
              <ul className="space-y-1">
                {lesson.learningObjectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    {obj}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Videos */}
        {videos.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Videos</h2>
            {videos.map((video) => (
              <VideoEmbed key={video.id} video={video} />
            ))}
          </div>
        )}

        {/* Content */}
        <Card>
          <CardContent className="p-6 lg:p-8 prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown>{lesson.content}</ReactMarkdown>
          </CardContent>
        </Card>

        {/* Summary */}
        {lesson.summary && (
          <Card className="bg-primary/5 border-primary/10">
            <CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-1">Summary</h3>
              <p className="text-sm text-muted-foreground">{lesson.summary}</p>
            </CardContent>
          </Card>
        )}

        {/* Key Concepts */}
        {lesson.keyConcepts?.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2">Key Concepts</h3>
            <div className="flex flex-wrap gap-2">
              {lesson.keyConcepts.map((concept, i) => (
                <Badge key={i} variant="secondary">{concept}</Badge>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <Button onClick={markComplete} variant={lesson.status === 'COMPLETED' ? 'outline' : 'default'}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            {lesson.status === 'COMPLETED' ? 'Completed' : 'Mark Complete'}
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/spaces/${params.id}/learn`}>
              <BookOpen className="mr-2 h-4 w-4" />
              All Lessons
            </Link>
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

function VideoEmbed({ video }: { video: Video }) {
  const [error, setError] = useState(false);

  if (error) {
    return (
      <div className="overflow-hidden rounded-xl border bg-card">
        <a
          href={`https://www.youtube.com/watch?v=${video.youtubeVideoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="block"
        >
          <div className="aspect-video flex flex-col items-center justify-center gap-2 bg-muted p-4">
            <AlertTriangle className="h-8 w-8 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Video unavailable in embed</span>
            <span className="text-xs text-primary flex items-center gap-1">
              Watch on YouTube <ExternalLink className="h-3 w-3" />
            </span>
          </div>
        </a>
        <div className="p-3">
          <p className="text-sm font-medium">{video.title}</p>
          <p className="text-xs text-muted-foreground">{video.channelName}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="aspect-video">
        <iframe
          src={`https://www.youtube.com/embed/${video.youtubeVideoId}`}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
          onError={() => setError(true)}
        />
      </div>
      <div className="p-3">
        <p className="text-sm font-medium">{video.title}</p>
        <p className="text-xs text-muted-foreground">{video.channelName}</p>
      </div>
    </div>
  );
}
