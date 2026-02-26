import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Simple Notes',
  description: 'Notes app with Next.js, Hono, Supabase'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-50 flex items-center justify-center">
        {children}
      </body>
    </html>
  );
}

