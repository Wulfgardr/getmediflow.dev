import type { Metadata } from 'next';
import Home from '../riga/home';
import { approvedDescription } from '../italian-site-copy.mjs';

export const metadata: Metadata = {
  metadataBase: new URL('https://getmediflow.dev'),
  alternates: {
    canonical: '/',
    languages: { it: '/', en: '/en', 'x-default': '/' },
  },
  title: 'MediFlow · Cartella clinica per la medicina del territorio',
  description: approvedDescription,
};

export default function ItalianPage() {
  return <Home locale="it" />;
}
