import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CareerGuideDetailClient from '@/components/guides_components/CareerGuideDetailClient';
import { CURATED_CAREER_GUIDES } from '@/lib/curated-career-guides';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const curated = CURATED_CAREER_GUIDES.find((g) => g.slug === slug);
  const serverGuide = await serverApi.getContentPostBySlug(slug);
  const guide = serverGuide || curated;

  if (!guide) {
    return {
      title: 'ক্যারিয়ার গাইড পাওয়া যায়নি | চাকরি সেবা',
      robots: { index: false },
    };
  }

  const title = `${guide.title} | চাকরি সেবা`;
  const description = guide.excerpt || 'চাকরির প্রস্তুতি ও ক্যারিয়ার উন্নয়নমূলক পূর্ণাঙ্গ বাংলা গাইডলাইন।';
  const canonical = `${SITE_URL}/career-guides/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
    },
  };
}

export default async function DynamicCareerGuidePage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const curated = CURATED_CAREER_GUIDES.find((g) => g.slug === slug);
  const serverGuide = await serverApi.getContentPostBySlug(slug);

  if (!curated && !serverGuide) {
    notFound();
  }

  return <CareerGuideDetailClient slug={slug} />;
}
