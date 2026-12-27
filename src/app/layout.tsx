import type { Metadata } from 'next';
import { Anton, Heebo, JetBrains_Mono, Montserrat, Rubik } from 'next/font/google';
import './globals.css';

const heebo = Heebo({
  subsets: ['hebrew', 'latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-heebo',
  display: 'swap',
});

const rubik = Rubik({
  subsets: ['hebrew', 'latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-rubik',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['800', '900'],
  variable: '--font-montserrat',
  display: 'swap',
});

const anton = Anton({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-anton',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'עיר הסוכנים GLOBAL | סטודיו AI ליצירת Shorts ויראליים באנגלית',
  description:
    'סטודיו דו-לשוני מרובה-סוכנים עם ממשק עברי (RTL) ותוכן אנגלי בינלאומי ל-YouTube Shorts, Reels ו-TikTok — מבוסס Next.js 15, Supabase ו-Gemini.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="he"
      dir="rtl"
      className={`${heebo.variable} ${rubik.variable} ${montserrat.variable} ${anton.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-slate-950 font-sans text-zinc-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
