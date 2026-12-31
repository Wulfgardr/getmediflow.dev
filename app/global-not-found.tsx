import type { Metadata } from 'next';
import RegisterNotFound, { notFoundTitle } from './register-not-found';
import './globals.css';
import './riga/riga.css';
import './registro-interno.css';

export const metadata: Metadata = {
  title: notFoundTitle,
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="it">
      <body>
        <RegisterNotFound locale="it" />
      </body>
    </html>
  );
}
