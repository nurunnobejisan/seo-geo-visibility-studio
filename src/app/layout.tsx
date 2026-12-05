import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SEO & AI Visibility (GEO) Studio',
  description:
    '4-Step Hospitality SEO & Generative Engine Optimization pipeline, brand-safety domain crawler, and 6-slide executive report builder.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
