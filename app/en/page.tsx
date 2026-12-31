import type { Metadata } from 'next';
import Home from '../riga/home';
import { approvedDescriptionEn } from '../italian-site-copy.mjs';

export const metadata: Metadata = {
  metadataBase: new URL('https://getmediflow.dev'),
  alternates: {
    canonical: '/en',
    languages: { it: '/', en: '/en', 'x-default': '/' },
  },
  title: 'MediFlow · Medical records for community care',
  description: approvedDescriptionEn,
};

export default function EnglishPage() {
  return <Home locale="en" />;
}
