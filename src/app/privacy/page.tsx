import type { Metadata } from 'next';
import PrivacyPolicyPage, { metadata as baseMetadata } from '@/app/privacy-policy/page';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...baseMetadata,
  alternates: {
    canonical: `${SITE_URL}/privacy-policy`,
  },
};

export default PrivacyPolicyPage;

