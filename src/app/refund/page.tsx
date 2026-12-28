import type { Metadata } from 'next';
import RefundPolicyPage, { metadata as baseMetadata } from '@/app/refund-policy/page';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...baseMetadata,
  alternates: {
    canonical: `${SITE_URL}/refund-policy`,
  },
};

export default RefundPolicyPage;

