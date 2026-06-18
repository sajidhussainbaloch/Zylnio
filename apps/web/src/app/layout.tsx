import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { Providers } from '@/components/providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Zylnio - AI-Powered Learning OS',
  description: 'AI-powered personalized learning platform. Set a learning goal and get a full structured course with modules, lessons, videos, and quizzes.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
  },
  openGraph: {
    title: 'Zylnio - AI-Powered Learning OS',
    description: 'Turn any learning goal into a complete course with AI-generated lessons, curated YouTube videos, and interactive quizzes.',
    type: 'website',
    siteName: 'Zylnio',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Zylnio - AI-Powered Learning OS',
    description: 'Turn any learning goal into a complete course with AI-generated lessons, curated YouTube videos, and interactive quizzes.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
