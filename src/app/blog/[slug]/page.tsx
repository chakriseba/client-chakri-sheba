import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SingleBlogClient from '@/components/guides_components/SingleBlogClient';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  const slug = params?.slug || '';
  const post = await serverApi.getContentPostBySlug(slug);

  if (!post) {
    return {
      title: 'আর্টিকেল পাওয়া যায়নি | চাকরি সেবা ব্লগ',
      description: 'সরকারি ও ব্যাংক চাকরি প্রস্তুতি ও ক্যারিয়ার বিশ্লেষণ।',
      robots: { index: false },
    };
  }

  const canonical = `${SITE_URL}/blog/${encodeURIComponent(slug)}`;

  return {
    title: `${post.title} | চাকরি সেবা ব্লগ`,
    description: post.excerpt || '',
    alternates: { canonical },
    openGraph: {
      title: `${post.title} | চাকরি সেবা`,
      description: post.excerpt || '',
      url: canonical,
    },
  };
}

export default async function SingleBlogPage(props: PageProps) {
  const params = await props.params;
  const slug = params?.slug || '';
  const post = await serverApi.getContentPostBySlug(slug);

  if (!post) {
    notFound();
  }

  return <SingleBlogClient slug={slug} />;
}
