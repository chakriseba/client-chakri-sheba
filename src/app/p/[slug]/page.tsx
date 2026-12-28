import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { serverApi } from '@/lib/server-api';
import CmsPageRenderer from '@/components/shared/CmsPageRenderer';
import { PageRecord } from '@/types';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
}

async function resolvePage(rawSlug: string): Promise<PageRecord | null> {
  if (!rawSlug) return null;
  return await serverApi.getCmsPageBySlug(rawSlug);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const rawSlug = params?.slug || '';
  const page = await resolvePage(rawSlug);

  if (!page) {
    return { 
      title: 'পৃষ্ঠা পাওয়া যায়নি | চাকরি সেবা',
      robots: { index: false }
    };
  }

  const rawCanonical = String(page.slug || '').trim();
  const canonicalPath = rawCanonical
    ? rawCanonical.startsWith('/')
      ? rawCanonical
      : `/p/${rawCanonical}`
    : `/p/${rawSlug}`;

  return {
    title: page.metaTitle || `${page.title} | চাকরি সেবা`,
    description: page.metaDescription || `${page.title} — চাকরি সেবা প্ল্যাটফর্মের অফিসিয়াল পেজ।`,
    alternates: {
      canonical: canonicalPath
    },
    openGraph: {
      title: page.metaTitle || page.title,
      description: page.metaDescription,
      type: 'website'
    }
  };
}

export default async function DynamicCmsPage(props: Props) {
  const params = await props.params;
  const rawSlug = params?.slug || '';
  const page = await resolvePage(rawSlug);

  if (!page) {
    notFound();
  }

  const publicJobs = await serverApi.getPublicJobs(60);
  return <CmsPageRenderer page={page} initialJobs={publicJobs} />;
}
