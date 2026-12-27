import { NextResponse } from 'next/server';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export async function GET() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

  let settings: any = null;
  try {
    settings = await serverApi.getPlatformSettings();
  } catch {
    settings = null;
  }

  const customLlms = typeof settings?.seo?.llmsTxtContent === 'string'
    ? settings.seo.llmsTxtContent.trim()
    : '';

  if (customLlms) {
    return new NextResponse(customLlms, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=600',
      },
    });
  }

  let latestJobs: any[] = [];
  try {
    latestJobs = await serverApi.getPublicJobs(15);
  } catch {
    latestJobs = [];
  }

  const siteName = settings?.general?.siteName || 'চাকরি সেবা (Chakri Sheba)';
  const description =
    settings?.seo?.defaultDescription ||
    settings?.general?.tagline ||
    'বাংলাদেশের সকল সরকারি, ব্যাংক ও বেসরকারি চাকরির নিয়মিত আপডেট এবং ঘরে বসেই নির্ভুল আবেদনের বিশ্বস্ত প্ল্যাটফর্ম।';

  const jobLines = latestJobs.length > 0
    ? latestJobs.map((job) => {
        const title = String(job.titleBn || job.title || 'Job Circular').replace(/\s+/g, ' ').trim();
        const org = String(job.organization || '').replace(/\s+/g, ' ').trim();
        const slugOrId = encodeURIComponent(String(job.slug || job.id || ''));
        const deadline = job.deadline ? ` — Deadline: ${String(job.deadline).slice(0, 10)}` : '';
        return `- [${title}](${siteUrl}/jobs/${slugOrId})${org ? ` (${org})` : ''}${deadline}`;
      })
    : ['- Browse all active job circulars at ' + `${siteUrl}/jobs`];

  const markdown = [
    `# ${siteName}`,
    '',
    `> ${description}`,
    '',
    `Website: ${siteUrl}`,
    `Language: bn (Bengali) / en (English)`,
    '',
    '## Key Sections',
    `- [All Active Jobs](${siteUrl}/jobs): চলমান সকল সরকারি ও বেসরকারি চাকরির বিজ্ঞপ্তি`,
    `- [Government Jobs](${siteUrl}/government-jobs): সরকারি মন্ত্রণালয়, অধিদপ্তর ও বিপিএসসি নিয়োগ বিজ্ঞপ্তি`,
    `- [Private Jobs](${siteUrl}/private-jobs): শীর্ষ বেসরকারি প্রতিষ্ঠান ও কর্পোরেট চাকরি`,
    `- [Bank Jobs](${siteUrl}/bank-jobs): বাংলাদেশ ব্যাংক ও বাণিজ্যিক ব্যাংকের নিয়োগ`,
    `- [NGO Jobs](${siteUrl}/ngo-jobs): জাতীয় ও আন্তর্জাতিক এনজিও চাকরি`,
    `- [Latest Jobs](${siteUrl}/latest-jobs): সর্বশেষ প্রকাশিত নিয়োগ বিজ্ঞপ্তিসমূহ`,
    `- [Deadline Approaching](${siteUrl}/deadline-approaching): যেসব চাকরির আবেদনের সময় শীঘ্রই শেষ হচ্ছে`,
    `- [Organizations](${siteUrl}/organizations): সকল নিয়োগকারী প্রতিষ্ঠানের ডিরেক্টরি`,
    `- [Job Categories](${siteUrl}/job-categories): যোগ্যতা ও খাত অনুযায়ী চাকরির ক্যাটাগরি`,
    `- [Exam Notices](${siteUrl}/exam-notices): পরীক্ষার তারিখ, প্রবেশপত্র ও ফলাফল`,
    `- [Admit Cards](${siteUrl}/admit-cards): চলমান প্রবেশপত্র ডাউনলোড নোটিশ`,
    `- [Career Guides](${siteUrl}/career-guides): সিভি লেখা, আবেদন ও ভাইভা প্রস্তুতি গাইড`,
    `- [Blog](${siteUrl}/blog): ক্যারিয়ার পরামর্শ ও আপডেট`,
    '',
    '## Latest Public Job Circulars',
    ...jobLines,
    '',
    '## Feeds & Sitemaps',
    `- [XML Sitemap](${siteUrl}/sitemap.xml)`,
    `- [RSS Feed](${siteUrl}/rss.xml)`,
    `- [Robots](${siteUrl}/robots.txt)`,
    '',
  ].join('\n');

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=600',
    },
  });
}
