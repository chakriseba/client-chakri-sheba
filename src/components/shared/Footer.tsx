'use client';
import React from 'react';
import { usePathname } from 'next/navigation';
import { usePlatformSettings, getPlatformContacts } from '@/hooks/usePlatformQueries';

import Link from 'next/link';
import Image from 'next/image';
import { Phone, Globe } from 'lucide-react';

const STATIC_JOB_LISTING_SLUGS = new Set([
  'jsc-pass',
  'ssc-pass',
  'hsc-pass',
  'diploma-pass',
  'bachelor-degree',
  'masters-degree',
  'no-experience',
]);

export interface SocialLinkItem {
  platform: string;
  label?: string;
  url: string;
}

const FacebookIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

const YoutubeIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

const TelegramIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
  </svg>
);

const LinkedinIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const InstagramIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
  </svg>
);

const XIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const WhatsappIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
  </svg>
);

const isValidPublicSocialUrl = (raw?: unknown): raw is string => {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || /chakrisheba/i.test(trimmed)) return false;
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const normalizeSocialPlatform = (platform?: string): string => {
  const p = String(platform || '').trim().toLowerCase();
  if (p === 'fb') return 'facebook';
  if (p === 'yt') return 'youtube';
  if (p === 'tg') return 'telegram';
  if (p === 'x' || p === 'twitter/x') return 'twitter';
  if (p === 'wa') return 'whatsapp';
  return p || 'website';
};

const getSocialPlatformMeta = (platform: string) => {
  switch (normalizeSocialPlatform(platform)) {
    case 'facebook':
      return {
        defaultLabel: 'Facebook',
        hoverClass: 'hover:bg-[#1877F2] hover:border-[#1877F2] hover:text-white',
        Icon: FacebookIcon,
      };
    case 'youtube':
      return {
        defaultLabel: 'YouTube',
        hoverClass: 'hover:bg-[#FF0000] hover:border-[#FF0000] hover:text-white',
        Icon: YoutubeIcon,
      };
    case 'telegram':
      return {
        defaultLabel: 'Telegram',
        hoverClass: 'hover:bg-[#229ED9] hover:border-[#229ED9] hover:text-white',
        Icon: TelegramIcon,
      };
    case 'linkedin':
      return {
        defaultLabel: 'LinkedIn',
        hoverClass: 'hover:bg-[#0A66C2] hover:border-[#0A66C2] hover:text-white',
        Icon: LinkedinIcon,
      };
    case 'instagram':
      return {
        defaultLabel: 'Instagram',
        hoverClass: 'hover:bg-[#E4405F] hover:border-[#E4405F] hover:text-white',
        Icon: InstagramIcon,
      };
    case 'twitter':
      return {
        defaultLabel: 'X (Twitter)',
        hoverClass: 'hover:bg-slate-100 hover:border-slate-100 hover:text-slate-900',
        Icon: XIcon,
      };
    case 'whatsapp':
      return {
        defaultLabel: 'WhatsApp',
        hoverClass: 'hover:bg-[#25D366] hover:border-[#25D366] hover:text-white',
        Icon: WhatsappIcon,
      };
    default:
      return {
        defaultLabel: 'Website',
        hoverClass: 'hover:bg-emerald-600 hover:border-emerald-600 hover:text-white',
        Icon: Globe,
      };
  }
};

const resolveFooterSocialLinks = (general?: Record<string, any>, fallbackWhatsapp?: string): SocialLinkItem[] => {
  const fromArray: SocialLinkItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: SocialLinkItem) => {
    const trimmedUrl = item.url.trim();
    if (!isValidPublicSocialUrl(trimmedUrl)) return;
    const dedupeKey = trimmedUrl.toLowerCase().replace(/\/+$/, '');
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    const platform = normalizeSocialPlatform(item.platform);
    fromArray.push({
      platform,
      label: item.label?.trim() || getSocialPlatformMeta(platform).defaultLabel,
      url: trimmedUrl,
    });
  };

  if (Array.isArray(general?.socialLinks)) {
    for (const entry of general.socialLinks) {
      if (entry && typeof entry === 'object' && typeof entry.url === 'string') {
        pushUnique({
          platform: String(entry.platform || 'website'),
          label: typeof entry.label === 'string' ? entry.label : undefined,
          url: entry.url,
        });
      }
    }
  }

  if (fromArray.length > 0) return fromArray;

  const fallbackEntries: SocialLinkItem[] = [
    { platform: 'facebook', label: 'Facebook', url: String(general?.facebookUrl || '') },
    { platform: 'telegram', label: 'Telegram', url: String(general?.telegramUrl || '') },
    { platform: 'youtube', label: 'YouTube', url: String(general?.youtubeUrl || '') },
    { platform: 'linkedin', label: 'LinkedIn', url: String(general?.linkedinUrl || '') },
    { platform: 'instagram', label: 'Instagram', url: String(general?.instagramUrl || '') },
    { platform: 'twitter', label: 'X (Twitter)', url: String(general?.twitterUrl || '') },
  ];

  const rawWa = String(general?.whatsappNumber || fallbackWhatsapp || '').trim();
  const waDigits = rawWa.replace(/\D/g, '');
  if (waDigits.length >= 10 && !/chakrisheba/i.test(rawWa) && !/01700000000/.test(waDigits)) {
    fallbackEntries.push({
      platform: 'whatsapp',
      label: 'WhatsApp',
      url: `https://wa.me/${waDigits}`,
    });
  }

  for (const entry of fallbackEntries) {
    pushUnique(entry);
  }
  return fromArray;
};


export interface FooterColumnLink {
  label: string;
  url: string;
}

export interface FooterColumnItem {
  id: string;
  title: string;
  links: FooterColumnLink[];
}

export const DEFAULT_FOOTER_COLUMNS: FooterColumnItem[] = [
  {
    id: 'col-jobs',
    title: 'চাকরি ও পরীক্ষা',
    links: [
      { label: 'চলমান সকল চাকরি', url: '/jobs' },
      { label: 'সরকারি চাকরির বিজ্ঞপ্তি', url: '/government-jobs' },
      { label: 'বেসরকারি ও কোম্পানি জবস', url: '/private-jobs' },
      { label: 'ব্যাংক ও ফাইন্যান্স চাকরি', url: '/bank-jobs' },
      { label: 'প্রবাসী ও আন্তর্জাতিক চাকরি', url: '/international-jobs' },
      { label: 'আবেদনের শেষ সময় কাছাকাছি', url: '/deadline-approaching' },
      { label: 'পরীক্ষার নোটিশ ও সময়সূচি', url: '/exam-notices' },
      { label: 'প্রবেশপত্র / অ্যাডমিট কার্ড', url: '/admit-cards' },
      { label: 'ভাইভা পরীক্ষার সময়সূচি', url: '/viva-notices' },
      { label: 'নিয়োগ পরীক্ষার ফলাফল', url: '/exam-results' },
      { label: 'বিগত বছরের প্রশ্ন ও সমাধান', url: '/previous-year-questions' }
    ]
  },
  {
    id: 'col-education',
    title: 'শিক্ষাগত যোগ্যতা ও অভিজ্ঞতা',
    links: [
      { label: 'জেএসসি / ৮ম শ্রেণি পাস চাকরি', url: '/jobs/jsc-pass' },
      { label: 'এসএসসি পাস সরকারি চাকরি', url: '/jobs/ssc-pass' },
      { label: 'এইচএসসি পাস চাকরি', url: '/jobs/hsc-pass' },
      { label: 'ডিপ্লোমা প্রকৌশলী চাকরি', url: '/jobs/diploma-pass' },
      { label: 'স্নাতক / ডিগ্রি পাস চাকরি', url: '/jobs/bachelor-degree' },
      { label: 'স্নাতকোত্তর / মাস্টার্স চাকরি', url: '/jobs/masters-degree' },
      { label: 'অভিজ্ঞতা ছাড়া চাকরি', url: '/jobs/no-experience' },
      { label: 'ফ্রেশারদের চাকরি হাব', url: '/fresher-jobs' }
    ]
  },
  {
    id: 'col-guides',
    title: 'ক্যারিয়ার গাইড ও সার্ভিস',
    links: [
      { label: 'সকল চাকরির ক্যাটাগরি', url: '/job-categories' },
      { label: 'সকল নিয়োগকারী প্রতিষ্ঠান', url: '/organizations' },
      { label: 'ক্যারিয়ার গাইড হাব', url: '/career-guides' },
      { label: 'সিভি লেখার সঠিক নিয়ম', url: '/career-guides/cv-writing' },
      { label: 'অনলাইনে চাকরির আবেদন গাইড', url: '/career-guides/online-job-application' },
      { label: 'ইন্টারভিউ ও ভাইভা প্রস্তুতি', url: '/career-guides/interview-preparation' },
      { label: 'সব ব্লগ ও ক্যারিয়ার আর্টিকেল', url: '/blog' },
      { label: 'ফ্রি জব এলার্ট নোটিফিকেশন', url: '/job-alerts' }
    ]
  },
  {
    id: 'col-policies',
    title: 'নীতিমালা ও সহায়তা',
    links: [
      { label: 'আমাদের সম্পর্কে (About Us)', url: '/about-us' },
      { label: 'যোগাযোগ করুন (Contact)', url: '/contact-us' },
      { label: 'সাধারণ জিজ্ঞাসা (FAQ)', url: '/faq' },
      { label: 'সম্পাদকীয় নীতিমালা', url: '/editorial-policy' },
      { label: 'চাকরি যাচাই নীতিমালা', url: '/job-verification-policy' },
      { label: 'ভুল তথ্য সংশোধন নীতিমালা', url: '/corrections-policy' },
      { label: 'ভুল বিজ্ঞপ্তি রিপোর্ট করুন', url: '/report-a-job' }
    ]
  }
];

export default function Footer({ initialSettings }: { initialSettings?: any } = {}) {
  const pathname = usePathname() || '';
  const jobSlugMatch = pathname.match(/^\/jobs\/([^/]+)$/);
  const hasFloatingBookingBar = Boolean(
    jobSlugMatch && !STATIC_JOB_LISTING_SLUGS.has(jobSlugMatch[1])
  );
  const { data: settings } = usePlatformSettings(initialSettings);
  const contacts = getPlatformContacts(settings);
  const phone = contacts.supportPhone;
  const aboutText = settings?.general?.footerAboutText || 'বাংলাদেশের চাকরিপ্রার্থীদের বিশ্বস্ত ডিজিটাল প্ল্যাটফর্ম। ঘরে বসেই সকল সরকারি, ব্যাংক ও শীর্ষ বেসরকারি চাকরির শতভাগ যাচাইকৃত বিজ্ঞপ্তি ও সঠিক নিয়মে অনলাইন আবেদন সহায়তা।';
  const socialItems = resolveFooterSocialLinks(settings?.general, contacts.whatsappNumber);
  const footerCols: FooterColumnItem[] = (settings?.general?.footerColumns && Array.isArray(settings.general.footerColumns))
    ? settings.general.footerColumns
    : DEFAULT_FOOTER_COLUMNS;
  return (
    <footer className="w-full bg-slate-900 text-slate-300 border-t border-slate-800 text-sm mt-12 overflow-hidden">
      <div
        className={`w-full lg:w-10/12 mx-auto px-4 sm:px-6 lg:px-0 pt-10 sm:pt-12 ${
          hasFloatingBookingBar
            ? 'pb-[calc(11.5rem+env(safe-area-inset-bottom))] md:pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-12'
            : 'pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-12'
        }`}
      >
        <div className={`grid grid-cols-2 ${footerCols.length >= 4 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-x-4 gap-y-7 sm:gap-8`}>
          
          {/* Col 1: About & Trust & Socials */}
          <div className="col-span-2 lg:col-span-1 space-y-4">
            <div className="flex items-center gap-2.5">
              {settings?.general?.logoUrl &&
                !/icon-192x192\.png|og-image\.png/i.test(String(settings.general.logoUrl)) && (
                <Image
                  src={settings.general.logoUrl}
                  alt={settings.general.siteName || 'চাকরি সেবা'}
                  width={128}
                  height={32}
                  unoptimized
                  className="h-8 w-auto object-contain"
                />
              )}
              <span className="text-xl font-black text-white tracking-tight">
                {settings?.general?.siteName || <>চাকরি<span className="text-emerald-400">সেবা</span></>}
              </span>
            </div>
            <p className="text-[14px] text-slate-400 leading-relaxed">
              {aboutText}
            </p>

            <div className="pt-1">
              <div className="bg-slate-800/80 px-3.5 py-2.5 rounded-xl border border-slate-700/60 text-xs text-slate-400 space-y-1 w-full sm:inline-block sm:w-auto">
                <div className="text-emerald-400 font-bold flex items-center gap-1.5 whitespace-nowrap">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{phone}</span>
                </div>
                <div className="text-[11px] sm:text-xs">সকাল ৯:০০টা - রাত ১১:০০টা (প্রতিদিন)</div>
              </div>
            </div>

            {socialItems.length > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-2" role="list" aria-label="সোশ্যাল মিডিয়া লিংক">
                {socialItems.map((item) => {
                  const { Icon, hoverClass, defaultLabel } = getSocialPlatformMeta(item.platform);
                  const ariaLabel = item.label || defaultLabel;
                  return (
                    <a
                      key={`${item.platform}-${item.url}`}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      role="listitem"
                      aria-label={ariaLabel}
                      title={ariaLabel}
                      className={`w-9 h-9 rounded-xl bg-slate-800/90 border border-slate-700/70 text-slate-300 flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-emerald-400/70 ${hoverClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dynamic Footer Link Columns (Col 2, 3, 4) */}
          {footerCols.map((col, idx) => {
            const isOddLastCol =
              footerCols.length % 2 === 1 && idx === footerCols.length - 1;
            return (
            <div
              key={col.id || idx}
              className={isOddLastCol ? 'col-span-2 lg:col-span-1' : undefined}
            >
              <h4 className="text-white font-bold text-sm sm:text-base mb-3 sm:mb-3.5 border-b border-slate-800 pb-2">
                {col.title}
              </h4>
              <ul
                className={`text-[13px] sm:text-[14px] text-slate-400 ${
                  isOddLastCol
                    ? 'grid grid-cols-2 gap-x-4 gap-y-2 lg:block lg:space-y-2'
                    : 'space-y-2'
                }`}
              >
                {(col.links || []).map((link, lIdx) => (
                  <li key={lIdx}>
                    <Link href={link.url} className="hover:text-emerald-400 transition-colors flex items-start gap-1.5 leading-snug">
                      <span className="text-emerald-500 shrink-0">›</span>
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            );
          })}
        </div>

        {/* Legal Pages Quick Links (Always visible for SEO & compliance) */}
        <div className="border-t border-slate-800/80 mt-6 pt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] sm:text-[13px] font-medium text-slate-400">
          <Link href="/privacy-policy" className="hover:text-emerald-400 transition-colors whitespace-nowrap">
            গোপনীয়তা নীতি (Privacy Policy)
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link href="/terms-and-conditions" className="hover:text-emerald-400 transition-colors whitespace-nowrap">
            ব্যবহারের শর্তাবলী (Terms)
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link href="/disclaimer" className="hover:text-emerald-400 transition-colors whitespace-nowrap">
            দায়মুক্তি (Disclaimer)
          </Link>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <Link href="/refund-policy" className="hover:text-emerald-400 transition-colors whitespace-nowrap">
            রিফান্ড নীতি (Refund Policy)
          </Link>
        </div>

        {/* Disclaimer & Copyright */}
        <div className="border-t border-slate-800/60 mt-4 pt-4 text-center text-[13px] text-slate-500 space-y-1.5">
          <p className="max-w-4xl mx-auto leading-relaxed">
            {settings?.general?.footerDisclaimer || 'সতর্কতা: চাকরি সেবা কোনো সরকারি বা নিয়োগকারী প্রতিষ্ঠান নয়। আমরা বিভিন্ন অফিশিয়াল ওয়েবসাইট ও জাতীয় পত্রিকা থেকে সংগৃহীত চাকরির তথ্য ও সার্কুলার প্রকাশ করি এবং চাকরিপ্রার্থীদের সুবিধার্থে সঠিক নিয়মে ফর্ম পূরণে পেশাদার সহায়তা প্রদান করি।'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 text-[12px] text-slate-500">
            <p className="text-center sm:text-left">
              {((settings?.general?.footerCopyright || settings?.general?.copyrightText) &&
                !/chakrisheba/i.test(settings?.general?.footerCopyright || settings?.general?.copyrightText || ''))
                ? (settings?.general?.footerCopyright || settings?.general?.copyrightText)
                : `© ২০২৬ ${settings?.general?.siteName || 'চাকরি সেবা'} (job-portal.moshiur.pro) • সর্বস্বত্ব সংরক্ষিত।`}
            </p>
            <p className="text-center sm:text-right shrink-0">
              Crafted by{' '}
              <a
                href="https://moshiur.pro"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Moshiur
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
