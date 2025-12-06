import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Aura - AI-Powered Personal Productivity Assistant',
  description: 'Unify task management, note-taking, and contextual AI assistance into a single, privacy-first experience.',
  keywords: ['productivity', 'ai', 'tasks', 'notes', 'meetings', 'assistant'],
  authors: [{ name: 'Aura Team' }],
  creator: 'Aura Team',
  publisher: 'Aura',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
    title: 'Aura - AI-Powered Personal Productivity Assistant',
    description: 'Unify task management, note-taking, and contextual AI assistance into a single, privacy-first experience.',
    siteName: 'Aura',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aura - AI-Powered Personal Productivity Assistant',
    description: 'Unify task management, note-taking, and contextual AI assistance into a single, privacy-first experience.',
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
        <div id="root">
          {children}
        </div>
      </body>
    </html>
  );
}