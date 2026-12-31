import type { Metadata } from 'next';
import '../globals.css';
import '../atlas.css';
import '../riga/riga.css';
import '../registro-interno.css';
import '../percorsi.css';
import '../schedario/edizione.css';

export const metadata: Metadata = {
  icons: { icon: '/favicon.svg', apple: '/brand/punto-giorno-192.png' },
};

export default function EnglishLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
