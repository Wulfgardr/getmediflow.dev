import type { Metadata } from 'next';
import RegisterNotFound, { notFoundTitle } from '../../register-not-found';

export const metadata: Metadata = {
  title: notFoundTitle,
  robots: { index: false },
};

export default function Page() {
  return <RegisterNotFound locale="en" />;
}
