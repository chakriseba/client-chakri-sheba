import type { Metadata } from 'next';
import TermsPage, { metadata as baseMetadata } from '@/app/terms-and-conditions/page';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...baseMetadata,
  alternates: {
    canonical: `${SITE_URL}/terms-and-conditions`,
  },
};

export default TermsPage;

