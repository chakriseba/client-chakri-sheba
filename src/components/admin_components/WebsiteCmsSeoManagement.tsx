'use client';


import { showAlert, showConfirm } from '@/lib/sweetalert';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Briefcase,
  Layers, 
  Layout,
  Phone,
  Mail,
  MapPin,
  Megaphone, 
  Search, 
  History, 
  Globe, 
  ExternalLink, 
  Edit3, 
  CheckCircle2, 
  Eye, 
  Sparkles, 
  Copy, 
  Check, 
  RefreshCw, 
  Share2, 
  Code2, 
  Smartphone, 
  Monitor,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  List,
  ChevronDown,
  ChevronRight,
  X,
  Palette,
  Save,
  Menu,
  AlertCircle,
  Upload,
  Image as ImageIcon
} from 'lucide-react';
import { fetchAdmin, uploadAdminMedia } from '@/lib/axios';

const CMS_SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/$/, '');
import { toBanglaNumber } from '@/lib/utils';

interface WebsiteCmsSeoManagementProps {
  activeTab?: string;
  onTabChange?: (tab: string, pageId?: string) => void;
}

interface CmsPage {
  id: string;
  title: string;
  path: string;
  sectionsCount: number;
  status: 'published' | 'draft';
  lastModified: string;
  views: number;
  isSystemPage?: boolean;
}

interface DropdownItem {
  label: string;
  href: string;
  badge?: string;
}

interface NavMenuItem {
  id: string;
  label: string;
  href: string;
  badge?: string;
  dropdown?: DropdownItem[];
}

interface SocialLinkItem {
  platform: string;
  label?: string;
  url: string;
}

const SOCIAL_PLATFORM_OPTIONS: Array<{ value: string; label: string; placeholder: string }> = [
  { value: 'facebook', label: 'Facebook (ফেসবুক)', placeholder: 'https://facebook.com/yourpage' },
  { value: 'youtube', label: 'YouTube (ইউটিউব)', placeholder: 'https://youtube.com/@yourchannel' },
  { value: 'telegram', label: 'Telegram (টেলিগ্রাম)', placeholder: 'https://t.me/yourchannel' },
  { value: 'linkedin', label: 'LinkedIn (লিংকডইন)', placeholder: 'https://linkedin.com/company/yourorg' },
  { value: 'instagram', label: 'Instagram (ইনস্টাগ্রাম)', placeholder: 'https://instagram.com/yourhandle' },
  { value: 'twitter', label: 'X / Twitter', placeholder: 'https://x.com/yourhandle' },
  { value: 'whatsapp', label: 'WhatsApp (হোয়াটসঅ্যাপ)', placeholder: 'https://wa.me/8801XXXXXXXXX' },
  { value: 'tiktok', label: 'TikTok (টিকটক)', placeholder: 'https://tiktok.com/@yourhandle' },
  { value: 'custom', label: 'Custom / অন্যান্য', placeholder: 'https://example.com' },
];

const DEFAULT_ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /dashboard/
Disallow: /api/

Sitemap: https://job-portal.moshiur.pro/sitemap.xml`;

const isFakeSocialUrl = (url: string) => /chakrisheba/i.test(url);
const isFakeGa4Id = (id: string) => id.trim().toUpperCase() === 'G-CSBD2026LIVE';
const isFakeGscToken = (token: string) => token.includes('cs_live_bd_2026_verify_meta');

interface RevisionItem {
  id: string;
  version: string;
  author: string;
  timestamp: string;
  scope: string;
  notes: string;
  canRollback: boolean;
}

const INITIAL_REVISIONS: RevisionItem[] = [];

const DEFAULT_HEADER_ITEMS: NavMenuItem[] = [
  {
    id: 'home',
    label: 'হোম',
    href: '/'
  },
  {
    id: 'all-jobs',
    label: 'সকল চাকরি',
    href: '/jobs',
    badge: 'হট',
    dropdown: [
      { label: 'চলমান সকল বিজ্ঞপ্তি', href: '/jobs' },
      { label: 'সর্বশেষ প্রকাশিত চাকরি', href: '/latest-jobs' },
      { label: 'আবেদনের শেষ সময় কাছাকাছি', href: '/deadline-approaching' },
      { label: 'সকল চাকরির প্রতিষ্ঠান', href: '/organizations' },
      { label: 'যোগ্যতা অনুযায়ী চাকরি', href: '/job-categories' }
    ]
  },
  {
    id: 'govt',
    label: 'সরকারি চাকরি',
    href: '/government-jobs',
    dropdown: [
      { label: 'সকল সরকারি চাকরি', href: '/government-jobs' },
      { label: 'বিপিএসসি (BPSC) চাকরি', href: '/organizations/bpsc' },
      { label: 'বাংলাদেশ ব্যাংক নিয়োগ', href: '/organizations/bangladesh-bank' },
      { label: 'সরকারি মন্ত্রণালয়সমূহ', href: '/organizations/government-ministries' },
      { label: 'সরকারি অধিদপ্তরসমূহ', href: '/organizations/government-directorates' }
    ]
  },
  {
    id: 'private',
    label: 'বেসরকারি চাকরি',
    href: '/private-jobs',
    dropdown: [
      { label: 'সকল বেসরকারি চাকরি', href: '/private-jobs' },
      { label: 'ব্যাংক ও আর্থিক প্রতিষ্ঠান', href: '/bank-jobs' },
      { label: 'এনজিও (NGO) চাকরি', href: '/ngo-jobs' },
      { label: 'আইটি ও সফটওয়্যার জবস', href: '/it-jobs' },
      { label: 'মেডিকেল ও ফার্মাসিউটিক্যাল', href: '/medical-jobs' }
    ]
  },
  {
    id: 'categories',
    label: 'চাকরির ক্যাটাগরি',
    href: '/job-categories',
    dropdown: [
      { label: 'সকল ক্যাটাগরি ব্রাউজ করুন', href: '/job-categories' },
      { label: 'শিক্ষক নিয়োগ', href: '/teacher-jobs' },
      { label: 'ইঞ্জিনিয়ারিং চাকরি', href: '/engineering-jobs' },
      { label: 'মার্কেটিং ও সেলস', href: '/marketing-jobs' },
      { label: 'ফ্রেশারদের চাকরি', href: '/fresher-jobs' },
      { label: 'পার্ট-টাইম ও ইন্টার্নশিপ', href: '/part-time-jobs' }
    ]
  },
  {
    id: 'exam',
    label: 'পরীক্ষা ও ফলাফল',
    href: '/exam-notices',
    dropdown: [
      { label: 'পরীক্ষার নোটিশ ও তারিখ', href: '/exam-notices' },
      { label: 'প্রবেশপত্র / Admit Card', href: '/admit-cards' },
      { label: 'লিখিত পরীক্ষার ফলাফল', href: '/written-exam-results' },
      { label: 'মৌখিক পরীক্ষার সময়সূচি', href: '/viva-notices' }
    ]
  },
  {
    id: 'career',
    label: 'ক্যারিয়ার গাইড',
    href: '/career-guides',
    dropdown: [
      { label: 'ক্যারিয়ার গাইড হাব', href: '/career-guides' },
      { label: 'সিভি লেখার সঠিক নিয়ম', href: '/career-guides/cv-writing' },
      { label: 'অনলাইনে চাকরির আবেদন গাইড', href: '/career-guides/online-job-application' },
      { label: 'ইন্টারভিউ ও ভাইভা প্রস্তুতি', href: '/career-guides/interview-preparation' },
      { label: 'চাকরির পরীক্ষার প্রস্তুতি', href: '/career-guides/job-exam-preparation' },
      { label: 'ক্যারিয়ার পরামর্শ ও ব্লগ', href: '/blog' }
    ]
  }
];

const DEFAULT_FOOTER_COLS = [
  {
    id: 'col-jobs',
    title: 'চাকরি ও পরীক্ষা',
    links: [
      { label: 'চলমান সকল চাকরি', url: '/jobs' },
      { label: 'সরকারি চাকরির বিজ্ঞপ্তি', url: '/government-jobs' },
      { label: 'বেসরকারি ও কোম্পানি জবস', url: '/private-jobs' },
      { label: 'ব্যাংক ও ফাইন্যান্স চাকরি', url: '/bank-jobs' },
      { label: 'আবেদনের শেষ সময় কাছাকাছি', url: '/deadline-approaching' },
      { label: 'পরীক্ষার নোটিশ ও সময়সূচি', url: '/exam-notices' },
      { label: 'প্রবেশপত্র / অ্যাডমিট কার্ড', url: '/admit-cards' },
      { label: 'বিগত বছরের প্রশ্ন ও সমাধান', url: '/previous-year-questions' },
      { label: 'অনলাইন মডেল টেস্ট', url: '/model-tests' }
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

export default function WebsiteCmsSeoManagement({
  activeTab = 'pages-sections',
  onTabChange
}: WebsiteCmsSeoManagementProps) {
  // Navigation tabs
  const [currentSubTab, setCurrentSubTab] = useState<'pages-sections' | 'seo-meta' | 'header-footer' | 'revisions'>(
    activeTab === 'header-footer' ? 'header-footer' :
    activeTab === 'seo-meta' ? 'seo-meta' :
    activeTab === 'revisions' ? 'revisions' : 'pages-sections'
  );

  useEffect(() => {
    if (activeTab === 'pages-sections' || activeTab === 'seo-meta' || activeTab === 'header-footer' || activeTab === 'revisions') {
      setCurrentSubTab(activeTab as any);
    }
  }, [activeTab]);

  const handleSubTabSwitch = (tab: 'pages-sections' | 'seo-meta' | 'header-footer' | 'revisions') => {
    setCurrentSubTab(tab);
    if (onTabChange) onTabChange(tab);
  };

  // 1. Pages State
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [pageSearch, setPageSearch] = useState('');
  const [isLoadingPages, setIsLoadingPages] = useState(false);

  // New Page Modal State
  const [showCreatePageModal, setShowCreatePageModal] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newPageMetaDesc, setNewPageMetaDesc] = useState('');
  const [isCreatingPage, setIsCreatingPage] = useState(false);
  const [pageCreateError, setPageCreateError] = useState<string | null>(null);

  // 2. SEO Meta State
  const rawSeoDefaultsRef = React.useRef<Record<string, any>>({});
  const [siteTitle, setSiteTitle] = useState('চাকরি সেবা | সরকারি ও ব্যাংক চাকরির সার্কুলার ও অনলাইন আবেদন');
  const [siteDescription, setSiteDescription] = useState('বাংলাদেশ সরকারি, ব্যাংক ও স্বায়ত্তশাসিত প্রতিষ্ঠানের সকল চাকরির সার্কুলার, নির্ভুল টেলিটক অনলাইন আবেদন এবং পরীক্ষার প্রবেশপত্র ট্র্যাকিং সেবা।');
  const [keywords, setKeywords] = useState('চাকরির খবর, সরকারি চাকরি সার্কুলার ২০২৬, বিসিএস, ব্যাংক জব, টেলিটক আবেদন, chakri sheba bd');
  const [ogImageUrl, setOgImageUrl] = useState('https://job-portal.moshiur.pro/og-image.png');
  const [gscVerification, setGscVerification] = useState('');
  const [ga4Id, setGa4Id] = useState('');
  const [gtmId, setGtmId] = useState('');
  const [clarityId, setClarityId] = useState('');
  const [indexNowKey, setIndexNowKey] = useState('');
  const [robotsTxtContent, setRobotsTxtContent] = useState('');
  const [llmsTxtContent, setLlmsTxtContent] = useState('');
  const [googleIndexUrl, setGoogleIndexUrl] = useState('https://job-portal.moshiur.pro/');
  const [isSubmittingGoogleIndex, setIsSubmittingGoogleIndex] = useState(false);
  const [googleIndexStatus, setGoogleIndexStatus] = useState<{ type: 'success' | 'warning' | 'error'; message: string } | null>(null);
  const [enableJsonLd, setEnableJsonLd] = useState(true);
  const [seoSavedToast, setSeoSavedToast] = useState<string | null>(null);

  // 3. Header & Footer Settings State
  const [siteName, setSiteName] = useState('চাকরি সেবা');
  const [siteTagline, setSiteTagline] = useState('নিউজ ও ১০০% নির্ভুল আবেদন পোর্টাল');
  const [siteLogo, setSiteLogo] = useState('');
  const [faviconUrl, setFaviconUrl] = useState('/favicon.ico');
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementUrl, setAnnouncementUrl] = useState('/jobs');
  const [announcementEnabled, setAnnouncementEnabled] = useState(false);
  const [supportPhone, setSupportPhone] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappButtonText, setWhatsappButtonText] = useState('WhatsApp');
  const [loginButtonText, setLoginButtonText] = useState('লগইন / রেজিস্ট্রেশন');
  const [officeAddress, setOfficeAddress] = useState('');
  const [footerAboutText, setFooterAboutText] = useState('বাংলাদেশের চাকরিপ্রার্থীদের বিশ্বস্ত ডিজিটাল প্ল্যাটফর্ম। ঘরে বসেই সকল সরকারি, ব্যাংক ও শীর্ষ বেসরকারি চাকরির শতভাগ যাচাইকৃত বিজ্ঞপ্তি ও সঠিক নিয়মে অনলাইন আবেদন সহায়তা।');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [telegramUrl, setTelegramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [headerMenuItems, setHeaderMenuItems] = useState<NavMenuItem[]>(DEFAULT_HEADER_ITEMS);
  const [footerColumns, setFooterColumns] = useState<any[]>(DEFAULT_FOOTER_COLS);
  const [footerDisclaimer, setFooterDisclaimer] = useState('সতর্কতা: চাকরি সেবা কোনো সরকারি বা নিয়োগকারী প্রতিষ্ঠান নয়। আমরা বিভিন্ন অফিশিয়াল ওয়েবসাইট ও জাতীয় পত্রিকা থেকে সংগৃহীত চাকরির তথ্য ও সার্কুলার প্রকাশ করি এবং চাকরিপ্রার্থীদের সুবিধার্থে সঠিক নিয়মে ফর্ম পূরণে পেশাদার সহায়তা প্রদান করি।');
  const [copyrightText, setCopyrightText] = useState('© ২০২৬ চাকরি সেবা • সর্বস্বত্ব সংরক্ষিত।');
  const [schemaCopied, setSchemaCopied] = useState(false);
  const [enableEmergencyHotlines, setEnableEmergencyHotlines] = useState(true);
  const [emergencyHotlines, setEmergencyHotlines] = useState([
    { id: '333', name: 'জাতীয় কল সেন্টার ও সরকারি তথ্য সেবা', number: '৩৩৩', desc: 'সরকারি সেবা ও সামাজিক সমাধান' },
    { id: '999', name: 'জাতীয় জরুরি সেবা', number: '৯৯৯', desc: 'পুলিশ, অ্যাম্বুলেন্স ও ফায়ার সার্ভিস' },
    { id: '109', name: 'নারী ও শিশু নির্যাতন প্রতিরোধ সেল', number: '১০৯', desc: 'টোল ফ্রি ২৪/৭ আইনি সহায়তা' },
    { id: '105', name: 'জাতীয় পরিচয়পত্র (NID) হেল্পলাইন', number: '১০৫', desc: 'নির্বাচন কমিশন এনআইডি সেবা' }
  ]);
  const [expandedDropdownId, setExpandedDropdownId] = useState<string | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewActiveDropdown, setPreviewActiveDropdown] = useState<string | null>(null);
  const [previewMobileMenuOpen, setPreviewMobileMenuOpen] = useState(false);

  // 4. Revisions State
  const [revisions, setRevisions] = useState<RevisionItem[]>(INITIAL_REVISIONS);
  const [rollbackSuccess, setRollbackSuccess] = useState<string | null>(null);

  // Function to load all pages from serverDB
  const loadPages = () => {
    setIsLoadingPages(true);

    fetchAdmin('/api/admin/pages', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.pages)) {
          const mapped: CmsPage[] = data.pages.map((p: any) => ({
            id: p.id,
            title: p.title,
            path: p.slug,
            sectionsCount: Array.isArray(p.sections) ? p.sections.length : 0,
            status: p.status || 'published',
            lastModified: p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('bn-BD') : 'আজ',
            views: Number(p.viewsCount || 0),
            isSystemPage: Boolean(p.isSystemPage)
          }));
          setPages(mapped);
        }
      })
      .catch((e) => console.error('Failed to load pages:', e))
      .finally(() => setIsLoadingPages(false));
  };

  const loadCmsSettings = React.useCallback(() => {
    fetchAdmin('/api/admin/settings', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.settings) {
          const s = data.settings;
          if (s.general) {
            if (s.general.siteName) setSiteName(s.general.siteName);
            if (s.general.tagline || s.general.siteDescription) {
              setSiteTagline(s.general.tagline || s.general.siteDescription);
              if (!(s.seo?.defaultDescription || s.seoDefaults?.defaultDescription)) {
                setSiteDescription(s.general.siteDescription || s.general.tagline);
              }
            }
            if (s.general.logoUrl) {
              setSiteLogo(s.general.logoUrl === '/icons/icon-192x192.png' ? '/og-image.png' : s.general.logoUrl);
            }
            if (s.general.faviconUrl) setFaviconUrl(s.general.faviconUrl);
            if (s.general.supportPhone) setSupportPhone(s.general.supportPhone);
            if (s.general.supportEmail) setSupportEmail(s.general.supportEmail);
            if (s.general.whatsappNumber) setWhatsappNumber(s.general.whatsappNumber);
            if (s.general.whatsappButtonText) setWhatsappButtonText(s.general.whatsappButtonText);
            if (s.general.loginButtonText) setLoginButtonText(s.general.loginButtonText);
            if (s.general.officeAddress) setOfficeAddress(s.general.officeAddress);
            if (s.general.announcementText) setAnnouncementText(s.general.announcementText);
            if (s.general.announcementUrl) setAnnouncementUrl(s.general.announcementUrl);
            if (s.general.announcementEnabled !== undefined) setAnnouncementEnabled(s.general.announcementEnabled);
            if (s.general.footerAboutText) setFooterAboutText(s.general.footerAboutText);
            if (s.general.footerDisclaimer) setFooterDisclaimer(s.general.footerDisclaimer);
            if (s.general.copyrightText) setCopyrightText(s.general.copyrightText);
            const loadedFb = typeof s.general.facebookUrl === 'string' && !isFakeSocialUrl(s.general.facebookUrl) ? s.general.facebookUrl.trim() : '';
            const loadedTg = typeof s.general.telegramUrl === 'string' && !isFakeSocialUrl(s.general.telegramUrl) ? s.general.telegramUrl.trim() : '';
            const loadedYt = typeof s.general.youtubeUrl === 'string' && !isFakeSocialUrl(s.general.youtubeUrl) ? s.general.youtubeUrl.trim() : '';
            setFacebookUrl(loadedFb);
            setTelegramUrl(loadedTg);
            setYoutubeUrl(loadedYt);

            if (Array.isArray(s.general.socialLinks)) {
              const cleanedLinks: SocialLinkItem[] = s.general.socialLinks
                .filter((item: any) => item && typeof item.url === 'string' && item.url.trim() && !isFakeSocialUrl(item.url))
                .map((item: any) => ({
                  platform: String(item.platform || 'custom').trim().toLowerCase(),
                  label: typeof item.label === 'string' ? item.label : '',
                  url: item.url.trim(),
                }));
              setSocialLinks(cleanedLinks);
            } else {
              const seeded: SocialLinkItem[] = [];
              if (loadedFb) seeded.push({ platform: 'facebook', label: 'Facebook', url: loadedFb });
              if (loadedTg) seeded.push({ platform: 'telegram', label: 'Telegram', url: loadedTg });
              if (loadedYt) seeded.push({ platform: 'youtube', label: 'YouTube', url: loadedYt });
              setSocialLinks(seeded);
            }
            if (s.general.headerMenuItems && Array.isArray(s.general.headerMenuItems)) {
              setHeaderMenuItems(s.general.headerMenuItems);
            }
            if (s.general.footerColumns && Array.isArray(s.general.footerColumns)) {
              setFooterColumns(s.general.footerColumns);
            }
            if (s.general.enableEmergencyHotlines !== undefined) {
              setEnableEmergencyHotlines(Boolean(s.general.enableEmergencyHotlines));
            }
            if (Array.isArray(s.general.emergencyHotlines)) {
              setEmergencyHotlines(s.general.emergencyHotlines);
            }
          }
          const seoSrc = s.seo || s.seoDefaults;
          if (seoSrc && typeof seoSrc === 'object') {
            rawSeoDefaultsRef.current = { ...seoSrc };
            if (seoSrc.defaultTitle) setSiteTitle(seoSrc.defaultTitle);
            if (seoSrc.defaultDescription) setSiteDescription(seoSrc.defaultDescription);
            if (Array.isArray(seoSrc.defaultKeywords)) {
              const cleanKeywords = seoSrc.defaultKeywords.map((k: any) => String(k).trim()).filter(Boolean);
              if (cleanKeywords.length > 0) setKeywords(cleanKeywords.join(', '));
            }
            if (seoSrc.defaultOgImage) setOgImageUrl(seoSrc.defaultOgImage);
            if (typeof seoSrc.googleSiteVerification === 'string' && !isFakeGscToken(seoSrc.googleSiteVerification)) {
              setGscVerification(seoSrc.googleSiteVerification);
            } else {
              setGscVerification('');
            }
            const loadedGa4 = String(seoSrc.ga4Id || seoSrc.googleAnalyticsId || '').trim();
            setGa4Id(loadedGa4 && !isFakeGa4Id(loadedGa4) ? loadedGa4 : '');
            setGtmId(typeof seoSrc.gtmId === 'string' ? seoSrc.gtmId.trim() : '');
            setClarityId(typeof seoSrc.clarityId === 'string' ? seoSrc.clarityId.trim() : '');
            setIndexNowKey(typeof seoSrc.indexNowKey === 'string' ? seoSrc.indexNowKey.trim() : '');
            setRobotsTxtContent(typeof seoSrc.robotsTxtContent === 'string' ? seoSrc.robotsTxtContent : '');
            setLlmsTxtContent(typeof seoSrc.llmsTxtContent === 'string' ? seoSrc.llmsTxtContent : '');
          }
        }
      })
      .catch(() => {});
  }, []);

  // Load server settings and pages on mount and tab switch
  useEffect(() => {
    loadPages();
    loadCmsSettings();

    fetchAdmin('/api/admin/audit-logs', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && Array.isArray(data.logs)) {
          const mapped: RevisionItem[] = data.logs.slice(0, 20).map((log: any, idx: number) => ({
            id: log.id,
            version: idx === 0 ? 'সর্বশেষ অডিট' : `v-${data.logs.length - idx}`,
            author: `${log.actorId || 'ADMIN'} (${log.actorRole || 'ADMIN'})`,
            timestamp: log.createdAt ? new Date(log.createdAt).toLocaleString('bn-BD') : 'সাম্প্রতিক',
            scope: `${log.action || 'UPDATE'} • ${log.targetType || 'CMS'}`,
            notes: typeof log.details === 'string' ? log.details : JSON.stringify(log.details || {}),
            canRollback: false,
          }));
          setRevisions(mapped);
        }
      })
      .catch(() => {});
  }, [activeTab, loadCmsSettings]);

  useEffect(() => {
    const onSettingsChanged = () => {
      loadCmsSettings();
    };
    window.addEventListener('cs_settings_changed', onSettingsChanged);
    return () => window.removeEventListener('cs_settings_changed', onSettingsChanged);
  }, [loadCmsSettings]);

  // Save Settings handler
  const handleSaveAllSettings = async () => {
    setIsSaving(true);
    setSeoSavedToast(null);

    try {
      const cleanedSocialLinks: SocialLinkItem[] = socialLinks
        .map((item) => ({
          platform: String(item.platform || 'custom').trim().toLowerCase(),
          ...(item.label?.trim() ? { label: item.label.trim() } : {}),
          url: String(item.url || '').trim(),
        }))
        .filter((item) => item.url && /^https?:\/\//i.test(item.url) && !isFakeSocialUrl(item.url));

      const syncedFacebook = cleanedSocialLinks.find((l) => l.platform === 'facebook')?.url || '';
      const syncedTelegram = cleanedSocialLinks.find((l) => l.platform === 'telegram')?.url || '';
      const syncedYoutube = cleanedSocialLinks.find((l) => l.platform === 'youtube')?.url || '';

      const cleanGa4 = ga4Id.trim();
      const safeGa4 = cleanGa4 && !isFakeGa4Id(cleanGa4) ? cleanGa4 : '';
      const cleanGsc = gscVerification.trim();
      const safeGsc = cleanGsc && !isFakeGscToken(cleanGsc) ? cleanGsc : '';

      const seoPayload = {
        ...rawSeoDefaultsRef.current,
        defaultTitle: siteTitle,
        defaultDescription: siteDescription,
        defaultKeywords: keywords.split(',').map(s => s.trim()).filter(Boolean),
        defaultOgImage: ogImageUrl,
        googleSiteVerification: safeGsc,
        ga4Id: safeGa4,
        googleAnalyticsId: safeGa4,
        gtmId: gtmId.trim(),
        clarityId: clarityId.trim(),
        indexNowKey: indexNowKey.trim(),
        robotsTxtContent,
        llmsTxtContent,
      };

      const payload = {
        general: {
          siteName,
          tagline: siteTagline,
          siteDescription: siteTagline || siteDescription,
          logoUrl: siteLogo || '',
          faviconUrl,
          supportPhone,
          supportEmail,
          officeAddress,
          whatsappNumber,
          whatsappButtonText,
          loginButtonText,
          announcementText,
          announcementUrl,
          announcementEnabled,
          headerMenuItems,
          footerColumns,
          footerAboutText,
          footerDisclaimer,
          copyrightText,
          enableEmergencyHotlines,
          emergencyHotlines,
          facebookUrl: syncedFacebook,
          telegramUrl: syncedTelegram,
          youtubeUrl: syncedYoutube,
          socialLinks: cleanedSocialLinks,
        },
        seo: seoPayload,
      };

      const res = await fetchAdmin('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        rawSeoDefaultsRef.current = seoPayload;
        setFacebookUrl(syncedFacebook);
        setTelegramUrl(syncedTelegram);
        setYoutubeUrl(syncedYoutube);
        setSocialLinks(cleanedSocialLinks);
        const revalRes = await fetch('/api/revalidate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'settings',
            paths: ['/', '/jobs', '/latest-jobs', '/todays-jobs', '/rss.xml', '/sitemap.xml', '/robots.txt', '/llms.txt', '/indexnow.txt'],
          }),
        }).catch(() => null);
        const revalWarning = !revalRes || !revalRes.ok ? ' (সতর্কতা: ক্যাশ রিভ্যালিডেশন সম্পন্ন হয়নি)' : '';
        setSeoSavedToast(
          currentSubTab === 'seo-meta'
            ? `এসইও সেটিংস ও স্কিমা সফলভাবে সংরক্ষিত হয়েছে!${revalWarning}`
            : `হেডার লোগো, মেনু ও ফুটার সেটিংস সফলভাবে সংরক্ষিত হয়েছে!${revalWarning}`
        );
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('cs_settings_changed'));
        }
        setTimeout(() => setSeoSavedToast(null), 4000);
      } else {
        showAlert(data.error || 'সেটিংস সংরক্ষণে ব্যর্থ হয়েছে');
      }
    } catch (e: any) {
      showAlert('নেটওয়ার্ক ত্রুটি: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const [isPingingIndexNow, setIsPingingIndexNow] = useState(false);

  const handleTriggerIndexNow = async () => {
    setIsPingingIndexNow(true);
    setSeoSavedToast(null);
    try {
      const res = await fetchAdmin('/api/admin/seo/indexnow', {
        method: 'POST',
        body: JSON.stringify({
          urls: [`${CMS_SITE_ORIGIN}/`, `${CMS_SITE_ORIGIN}/jobs`, `${CMS_SITE_ORIGIN}/sitemap.xml`],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success !== false) {
        setSeoSavedToast('IndexNow পিং সফলভাবে সার্চ ইঞ্জিনে পাঠানো হয়েছে!');
        setTimeout(() => setSeoSavedToast(null), 4000);
      } else {
        showAlert(data.error || data.message || 'IndexNow পিং ব্যর্থ হয়েছে');
      }
    } catch {
      showAlert('IndexNow পিং পাঠাতে সমস্যা হয়েছে');
    } finally {
      setIsPingingIndexNow(false);
    }
  };

  const handleSubmitGoogleIndex = async () => {
    const trimmedUrl = googleIndexUrl.trim();
    if (!trimmedUrl) {
      setGoogleIndexStatus({ type: 'error', message: 'অনুগ্রহ করে ইনডেক্স করার জন্য একটি সঠিক URL লিখুন।' });
      return;
    }
    setIsSubmittingGoogleIndex(true);
    setGoogleIndexStatus(null);
    try {
      const res = await fetchAdmin('/api/admin/seo/google-index', {
        method: 'POST',
        body: JSON.stringify({ url: trimmedUrl, type: 'URL_UPDATED' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setGoogleIndexStatus({
          type: 'success',
          message: data.message || 'URL সফলভাবে Google Instant Indexing-এ পাঠানো হয়েছে!',
        });
      } else if (data.configured === false) {
        setGoogleIndexStatus({
          type: 'warning',
          message:
            data.message ||
            'Google Indexing API কনফিগার করা নেই। সার্ভারের .env ফাইলে GOOGLE_INDEXING_CLIENT_EMAIL এবং GOOGLE_INDEXING_PRIVATE_KEY যুক্ত করুন।',
        });
      } else {
        setGoogleIndexStatus({
          type: 'error',
          message: data.message || data.error || 'Google Indexing API-তে পাঠানো ব্যর্থ হয়েছে।',
        });
      }
    } catch {
      setGoogleIndexStatus({
        type: 'error',
        message: 'নেটওয়ার্ক ত্রুটির কারণে Google Indexing API-তে রিকোয়েস্ট পাঠানো যায়নি।',
      });
    } finally {
      setIsSubmittingGoogleIndex(false);
    }
  };

  // Create new page handler
  const handleCreateNewPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim() || !newPageSlug.trim()) {
      setPageCreateError('অনুগ্রহ করে পৃষ্ঠার শিরোনাম ও স্লাগ পূরণ করুন।');
      return;
    }

    setIsCreatingPage(true);
    setPageCreateError(null);

    try {
      const cleanSlug = '/' + newPageSlug.replace(/^\/+|\/+$/g, '');

      const res = await fetchAdmin('/api/admin/pages', {
        method: 'POST',
        body: JSON.stringify({
          title: newPageTitle.trim(),
          slug: cleanSlug,
          metaDescription: newPageMetaDesc.trim() || `${newPageTitle} — চাকরি সেবা অফিসিয়াল গাইড ও তথ্য পেজ।`
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'নতুন পেজ তৈরি করা যায়নি।');
      }

      setShowCreatePageModal(false);
      setNewPageTitle('');
      setNewPageSlug('');
      setNewPageMetaDesc('');

      loadPages();

      // If user wants to edit immediately, switch to builder
      if (onTabChange && data.page?.id) {
        onTabChange('builder', data.page.id);
      }
    } catch (err: any) {
      setPageCreateError(err.message);
    } finally {
      setIsCreatingPage(false);
    }
  };

  // Delete page handler
  const handleDeletePage = async (pageId: string, pageTitle: string) => {
    if (!await showConfirm(`আপনি কি নিশ্চিতভাবে "${pageTitle}" পেজটি মুছে ফেলতে চান?`)) return;

    try {
      const res = await fetchAdmin(`/api/admin/pages/${pageId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showAlert(data.error || 'পেজ মোছা ব্যর্থ হয়েছে');
        return;
      }
      setPages(prev => prev.filter(p => p.id !== pageId));
    } catch (e: any) {
      showAlert('ত্রুটি: ' + e.message);
    }
  };

  const handleRollback = (rev: RevisionItem) => {
    if (!rev.canRollback) {
      showAlert('অডিট স্ন্যাপশট শুধুমাত্র পর্যবেক্ষণের জন্য — পূর্বের সংস্করণ রিস্টোর করতে ওয়েবসাইট বিল্ডার > হিস্টোরি ব্যবহার করুন।');
      return;
    }
  };

  const filteredPages = pages.filter(p => 
    p.title.toLowerCase().includes(pageSearch.toLowerCase()) || 
    p.path.toLowerCase().includes(pageSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {seoSavedToast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{seoSavedToast}</span>
        </div>
      )}

      {/* SUBTAB 1: PAGES & SECTIONS DIRECTORY (WordPress-like Pages -> All Pages & Add New) */}
      {currentSubTab === 'pages-sections' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-sm text-slate-900">ওয়েবসাইট পেইজ ডিরেক্টরি ({toBanglaNumber(pages.length)}টি পেইজ)</h3>
                <p className="text-xs text-slate-500">সকল সক্রিয় পেজ এডিট করুন অথবা নতুন পেজ তৈরি করুন</p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={pageSearch}
                  onChange={(e) => setPageSearch(e.target.value)}
                  placeholder="পেইজ খুঁজুন..."
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-44"
                />

                <button
                  type="button"
                  onClick={loadPages}
                  disabled={isLoadingPages}
                  className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                  title="রিফ্রেশ করুন"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingPages ? 'animate-spin text-emerald-600' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => handleSubTabSwitch('revisions')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>রিভিশন</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCreatePageModal(true)}
                  className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>নতুন পেইজ তৈরি</span>
                </button>

                <button
                  type="button"
                  onClick={() => onTabChange && onTabChange('builder')}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>ভিজ্যুয়াল বিল্ডার</span>
                </button>
              </div>
            </div>

            {/* Pages Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-600 uppercase font-black text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">পেইজের শিরোনাম</th>
                    <th className="py-2.5 px-3 font-mono">রুট পাথ (URL)</th>
                    <th className="py-2.5 px-3">সেকশন সংখ্যা</th>
                    <th className="py-2.5 px-3">স্ট্যাটাস</th>
                    <th className="py-2.5 px-3">ভিউ</th>
                    <th className="py-2.5 px-3 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredPages.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                        {isLoadingPages ? 'পেইজ তালিকা লোড হচ্ছে...' : 'কোনো পেইজ পাওয়া যায়নি।'}
                      </td>
                    </tr>
                  ) : filteredPages.map((p) => {
                    const publicHref = p.id === 'home' || p.path === 'home' ? '/' : (p.path.startsWith('/') ? p.path : `/${p.path}`);
                    return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{p.title}</div>
                        <div className="text-[10px] text-slate-400">আপডেট: {p.lastModified}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-emerald-800">{publicHref}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          {toBanglaNumber(p.sectionsCount)}টি সেকশন
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 w-fit ${
                          p.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {p.status === 'published' ? <Check className="w-3 h-3" /> : null}
                          {p.status === 'published' ? 'লাইভ' : 'খসড়া'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-700">
                        {Number(p?.views ?? 0).toLocaleString('bn-BD')}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={publicHref}
                            target="_blank"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                            title="পাবলিক পেজ দেখুন"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => onTabChange && onTabChange('builder', p.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                            title="ভিজ্যুয়াল বিল্ডারে ডিজাইন করুন"
                          >
                            <Edit3 className="w-3 h-3" /> এডিট
                          </button>
                          {!p.isSystemPage && p.id !== 'home' && (
                            <button
                              type="button"
                              onClick={() => handleDeletePage(p.id, p.title)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal: Add New Page */}
          {showCreatePageModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4 animate-scaleUp">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-800">
                      <Plus className="w-5 h-5" />
                    </span>
                    <h3 className="text-base font-black text-slate-900">নতুন ওয়েবসাইট পেজ তৈরি করুন</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreatePageModal(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {pageCreateError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{pageCreateError}</span>
                  </div>
                )}

                <form onSubmit={handleCreateNewPage} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">পৃষ্ঠার শিরোনাম *</label>
                    <input
                      type="text"
                      required
                      value={newPageTitle}
                      onChange={(e) => {
                        setNewPageTitle(e.target.value);
                        if (!newPageSlug) {
                          const autoSlug = e.target.value
                            .toLowerCase()
                            .trim()
                            .replace(/[^\p{L}\p{N}]+/gu, '-')
                            .replace(/^-+|-+$/g, '');
                          if (autoSlug) setNewPageSlug(autoSlug);
                        }
                      }}
                      placeholder="যেমন: বৃত্তি ও স্কলারশিপ নির্দেশিকা ২০২৬"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ইউআরএল পাথ / স্লাগ (URL Slug) *</label>
                    <div className="flex items-center">
                      <span className="px-3 py-2.5 bg-slate-200 border border-r-0 border-slate-300 rounded-l-xl text-xs font-mono text-slate-600 font-bold">
                        /
                      </span>
                      <input
                        type="text"
                        required
                        value={newPageSlug.replace(/^\//, '')}
                        onChange={(e) => setNewPageSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                        placeholder="scholarship-guide"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-r-xl text-xs font-mono text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">মেটা বিবরণী (Meta Description)</label>
                    <textarea
                      rows={2}
                      value={newPageMetaDesc}
                      onChange={(e) => setNewPageMetaDesc(e.target.value)}
                      placeholder="সার্চ ইঞ্জিনের জন্য সংক্ষিপ্ত বিবরণী লিখুন..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowCreatePageModal(false)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      disabled={isCreatingPage}
                      className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      {isCreatingPage ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>তৈরি করুন এবং এডিটর খুলুন</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: WORDPRESS-GRADE THEME CUSTOMIZER (Site Identity, Logo, Header Menus, Dropdowns, Action Buttons & Footer) */}
      {currentSubTab === 'header-footer' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column: Form Controls (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Card 1: Site Identity & Logo (WordPress Appearance -> Customize -> Site Identity) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <ImageIcon className="w-4 h-4 text-emerald-700" />
                  <h3 className="font-black text-sm text-slate-900">সাইট পরিচিতি ও হেডার লোগো (Site Identity & Logo)</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">সাইট লোগো ইমেজ URL</label>
                    <input
                      type="text"
                      value={siteLogo}
                      onChange={(e) => setSiteLogo(e.target.value)}
                      placeholder="/icons/icon-192x192.png অথবা https://..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">খালি রাখলে সুন্দর ডিফল্ট ব্রিফকেস ব্যাজ প্রদর্শিত হবে</p>
                    <div className="flex items-center gap-2 mt-2">
                      <label className="cursor-pointer px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 shadow-2xs">
                        <Upload className="w-3 h-3" />
                        <span>কম্পিউটার থেকে লোগো আপলোড</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            try {
                              const fd = new FormData();
                              fd.append('file', file);
                              fd.append('category', 'site-logo');
                              fd.append('altText', 'Site Logo');
                              const { uploadedUrl } = await uploadAdminMedia(fd);
                              setSiteLogo(uploadedUrl);
                            } catch (err: any) {
                              showAlert(err?.message || 'লোগো আপলোড করার সময় নেটওয়ার্ক সমস্যা হয়েছে।');
                            }
                          }}
                        />
                      </label>
                      {siteLogo && (
                        <button
                          type="button"
                          onClick={() => setSiteLogo('')}
                          className="px-2 py-1 text-red-600 hover:bg-red-50 rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          রিমুভ
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">লোগো প্রিভিউ</label>
                    <div className="h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center">
                      {siteLogo ? (
                        <img
                          src={siteLogo}
                          alt="Logo"
                          className="h-8 max-w-[140px] object-contain"
                          onError={(e) => {
                            if (!e.currentTarget.src.endsWith('/og-image.png')) {
                              e.currentTarget.src = '/og-image.png';
                            }
                          }}
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-xs">
                            <Briefcase className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-black text-slate-700">ডিফল্ট আইকন সক্রিয়</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">সাইটের নাম (Site Title)</label>
                    <input
                      type="text"
                      value={siteName}
                      onChange={(e) => setSiteName(e.target.value)}
                      placeholder="চাকরি সেবা"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">সাইট স্লোগান / ট্যাগলাইন</label>
                    <input
                      type="text"
                      value={siteTagline}
                      onChange={(e) => setSiteTagline(e.target.value)}
                      placeholder="নিউজ ও ১০০% নির্ভুল আবেদন পোর্টাল"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Top Announcement Bar */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-emerald-700" />
                    <h3 className="font-black text-sm text-slate-900">টপ জরুরি নোটিশ বার (Top Announcement Bar)</h3>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <span>ব্যানার চালু:</span>
                    <input
                      type="checkbox"
                      checked={announcementEnabled}
                      onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ব্যানার টেক্সট</label>
                  <textarea
                    rows={2}
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="জরুরি নোটিশ টেক্সট লিখুন..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ক্লিক করার লিংক / গন্তব্য ইউআরএল</label>
                    <input
                      type="text"
                      value={announcementUrl}
                      onChange={(e) => setAnnouncementUrl(e.target.value)}
                      placeholder="/jobs অথবা https://..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">টপ বার হেল্পলাইন নম্বর</label>
                    <input
                      type="text"
                      value={supportPhone}
                      onChange={(e) => setSupportPhone(e.target.value)}
                      placeholder="+৮৮০ ১XXXXXXXXX"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: Header Navigation Menu & Dropdown Builder (WordPress Appearance -> Menus) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <List className="w-4 h-4 text-emerald-700" />
                    <div>
                      <h3 className="font-black text-sm text-slate-900">ন্যাভিগেশন মেনু ও ড্রপডাউন বিল্ডার</h3>
                      <p className="text-[11px] text-slate-500">মেনু টেক্সট, ইউআরএল ও সাবমেনু ড্রপডাউন সরাসরি এডিট করুন</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setHeaderMenuItems(DEFAULT_HEADER_ITEMS)}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 bg-slate-100 rounded-lg cursor-pointer"
                    >
                      ডিফল্ট রিস্টোর
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const newItem: NavMenuItem = { id: 'nav-' + Date.now(), label: 'নতুন লিংক', href: '/jobs', dropdown: [] };
                        setHeaderMenuItems(prev => [...prev, newItem]);
                      }}
                      className="text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1 rounded-lg border border-emerald-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>মেনু আইটেম যোগ</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {headerMenuItems.map((item, idx) => {
                    const isExpanded = expandedDropdownId === item.id;
                    const dropdownCount = Array.isArray(item.dropdown) ? item.dropdown.length : 0;

                    return (
                      <div key={item.id || idx} className="p-3.5 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-500 font-mono">#{idx + 1} মেনু আইটেম</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const arr = [...headerMenuItems];
                                const temp = arr[idx];
                                arr[idx] = arr[idx - 1];
                                arr[idx - 1] = temp;
                                setHeaderMenuItems(arr);
                              }}
                              className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                              title="উপরে নিন"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === headerMenuItems.length - 1}
                              onClick={() => {
                                const arr = [...headerMenuItems];
                                const temp = arr[idx];
                                arr[idx] = arr[idx + 1];
                                arr[idx + 1] = temp;
                                setHeaderMenuItems(arr);
                              }}
                              className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                              title="নিচে নিন"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setHeaderMenuItems(prev => prev.filter((_, i) => i !== idx));
                              }}
                              className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Top-level menu fields */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <div className="sm:col-span-5">
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">মেনু টেক্সট / লেবেল</label>
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) => {
                                const arr = [...headerMenuItems];
                                arr[idx] = { ...arr[idx], label: e.target.value };
                                setHeaderMenuItems(arr);
                              }}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">লিংক ইউআরএল (URL)</label>
                            <input
                              type="text"
                              value={item.href}
                              onChange={(e) => {
                                const arr = [...headerMenuItems];
                                arr[idx] = { ...arr[idx], href: e.target.value };
                                setHeaderMenuItems(arr);
                              }}
                              placeholder="/jobs অথবা /about"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-800"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="text-[10px] font-bold text-slate-500 block mb-0.5">ব্যাজ (ঐচ্ছিক)</label>
                            <input
                              type="text"
                              value={item.badge || ''}
                              onChange={(e) => {
                                const arr = [...headerMenuItems];
                                arr[idx] = { ...arr[idx], badge: e.target.value };
                                setHeaderMenuItems(arr);
                              }}
                              placeholder="হট / নতুন"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-emerald-800"
                            />
                          </div>
                        </div>

                        {/* Dropdown toggle and manager */}
                        <div className="pt-2 border-t border-slate-200/80">
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setExpandedDropdownId(isExpanded ? null : item.id)}
                              className="text-xs font-bold text-emerald-800 hover:text-emerald-900 flex items-center gap-1.5 cursor-pointer"
                            >
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                              <span>ড্রপডাউন সাব-মেনু ({dropdownCount}টি লিংক)</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const arr = [...headerMenuItems];
                                const currentDropdown = arr[idx].dropdown || [];
                                arr[idx] = {
                                  ...arr[idx],
                                  dropdown: [...currentDropdown, { label: 'নতুন সাব-লিংক', href: '/jobs' }]
                                };
                                setHeaderMenuItems(arr);
                                setExpandedDropdownId(item.id);
                              }}
                              className="text-[10px] font-bold text-emerald-800 bg-white hover:bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300 flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>সাবমেনু লিংক যোগ</span>
                            </button>
                          </div>

                          {/* Sub-menu items editor */}
                          {isExpanded && (
                            <div className="mt-2.5 space-y-1.5 pl-2 border-l-2 border-emerald-500">
                              {(item.dropdown || []).map((sub, sIdx) => (
                                <div key={sIdx} className="p-2 bg-white border border-slate-200 rounded-xl grid grid-cols-12 gap-2 items-center">
                                  <div className="col-span-5">
                                    <input
                                      type="text"
                                      value={sub.label}
                                      onChange={(e) => {
                                        const arr = [...headerMenuItems];
                                        const drop = [...(arr[idx].dropdown || [])];
                                        drop[sIdx] = { ...drop[sIdx], label: e.target.value };
                                        arr[idx] = { ...arr[idx], dropdown: drop };
                                        setHeaderMenuItems(arr);
                                      }}
                                      placeholder="সাবমেনু টেক্সট"
                                      className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-slate-800"
                                    />
                                  </div>
                                  <div className="col-span-5">
                                    <input
                                      type="text"
                                      value={sub.href}
                                      onChange={(e) => {
                                        const arr = [...headerMenuItems];
                                        const drop = [...(arr[idx].dropdown || [])];
                                        drop[sIdx] = { ...drop[sIdx], href: e.target.value };
                                        arr[idx] = { ...arr[idx], dropdown: drop };
                                        setHeaderMenuItems(arr);
                                      }}
                                      placeholder="/url"
                                      className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono text-slate-800"
                                    />
                                  </div>
                                  <div className="col-span-2 text-right">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const arr = [...headerMenuItems];
                                        const drop = (arr[idx].dropdown || []).filter((_, i) => i !== sIdx);
                                        arr[idx] = { ...arr[idx], dropdown: drop };
                                        setHeaderMenuItems(arr);
                                      }}
                                      className="text-red-500 hover:text-red-700 text-xs font-bold px-1.5 py-0.5 rounded cursor-pointer"
                                      title="সাবমেনু মুছুন"
                                    >
<X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                              {dropdownCount === 0 && (
                                <p className="text-[11px] text-slate-400 italic py-1">কোনো ড্রপডাউন সাব-লিংক নেই। সরাসরি ক্লিক লিংক হিসেবে কাজ করবে।</p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 4: Action Buttons Customizer */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  <h3 className="font-black text-sm text-slate-900">হেডার অ্যাকশন বাটনসমূহ (Action Buttons)</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">হোয়াটসঅ্যাপ বাটন টেক্সট</label>
                    <input
                      type="text"
                      value={whatsappButtonText}
                      onChange={(e) => setWhatsappButtonText(e.target.value)}
                      placeholder="WhatsApp"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">হোয়াটসঅ্যাপ নম্বর (দেশের কোড সহ)</label>
                    <input
                      type="text"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="8801XXXXXXXXX"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">লগইন বাটন টেক্সট</label>
                  <input
                    type="text"
                    value={loginButtonText}
                    onChange={(e) => setLoginButtonText(e.target.value)}
                    placeholder="লগইন / রেজিস্ট্রেশন"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Card 5: Footer Link Columns Builder */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Layout className="w-4 h-4 text-emerald-700" />
                    <div>
                      <h3 className="font-black text-sm text-slate-900">ফুটার লিংক কলাম বিল্ডার</h3>
                      <p className="text-[11px] text-slate-500">ফুটারের কলাম শিরোনাম এবং প্রতিটি কলামের লিংকসমূহ সম্পাদন করুন</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const newCol = {
                          id: `col-${Date.now()}`,
                          title: 'নতুন কলাম',
                          links: [{ label: 'নতুন লিংক', url: '/jobs' }]
                        };
                        setFooterColumns(prev => [...prev, newCol]);
                      }}
                      className="text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন কলাম যোগ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFooterColumns(DEFAULT_FOOTER_COLS)}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 bg-slate-100 rounded-lg cursor-pointer"
                    >
                      ডিফল্ট কলাম রিস্টোর
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {footerColumns.map((col, cIdx) => (
                    <div key={col.id || cIdx} className="p-3.5 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900">কলাম #{cIdx + 1} শিরোনাম:</span>
                          <input
                            type="text"
                            value={col.title}
                            onChange={(e) => {
                              const cols = [...footerColumns];
                              cols[cIdx] = { ...cols[cIdx], title: e.target.value };
                              setFooterColumns(cols);
                            }}
                            className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 w-44"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={cIdx === 0}
                            onClick={() => {
                              const cols = [...footerColumns];
                              const temp = cols[cIdx];
                              cols[cIdx] = cols[cIdx - 1];
                              cols[cIdx - 1] = temp;
                              setFooterColumns(cols);
                            }}
                            className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                            title="কলাম উপরে নিন"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={cIdx === footerColumns.length - 1}
                            onClick={() => {
                              const cols = [...footerColumns];
                              const temp = cols[cIdx];
                              cols[cIdx] = cols[cIdx + 1];
                              cols[cIdx + 1] = temp;
                              setFooterColumns(cols);
                            }}
                            className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-20 cursor-pointer"
                            title="কলাম নিচে নিন"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (await showConfirm(`আপনি কি "${col.title}" কলামটি মুছে ফেলতে চান?`)) {
                                setFooterColumns(prev => prev.filter((_, i) => i !== cIdx));
                              }
                            }}
                            className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                            title="কলাম মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFooterColumns((prev) =>
                                prev.map((c, i) =>
                                  i === cIdx
                                    ? { ...c, links: [...(c.links || []), { label: 'নতুন লিংক', url: '/jobs' }] }
                                    : c
                                )
                              );
                            }}
                            className="text-[10px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-300 flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>লিংক যোগ</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {(col.links || []).map((link: any, lIdx: number) => (
                          <div key={`${col.id || cIdx}-link-${lIdx}-${link.url || ''}`} className="p-2 bg-white border border-slate-200 rounded-xl grid grid-cols-12 gap-2 items-center">
                            <div className="col-span-5">
                              <input
                                type="text"
                                value={link.label}
                                onChange={(e) => {
                                  const nextLabel = e.target.value;
                                  setFooterColumns((prev) =>
                                    prev.map((c, i) =>
                                      i === cIdx
                                        ? {
                                            ...c,
                                            links: (c.links || []).map((l: any, li: number) =>
                                              li === lIdx ? { ...l, label: nextLabel } : l
                                            ),
                                          }
                                        : c
                                    )
                                  );
                                }}
                                placeholder="লেবেল..."
                                className="w-full px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-bold"
                              />
                            </div>
                            <div className="col-span-6">
                              <input
                                type="text"
                                value={link.url}
                                onChange={(e) => {
                                  const nextUrl = e.target.value;
                                  setFooterColumns((prev) =>
                                    prev.map((c, i) =>
                                      i === cIdx
                                        ? {
                                            ...c,
                                            links: (c.links || []).map((l: any, li: number) =>
                                              li === lIdx ? { ...l, url: nextUrl } : l
                                            ),
                                          }
                                        : c
                                    )
                                  );
                                }}
                                placeholder="/path..."
                                className="w-full px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-mono"
                              />
                            </div>
                            <div className="col-span-1 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setFooterColumns((prev) =>
                                    prev.map((c, i) =>
                                      i === cIdx
                                        ? { ...c, links: (c.links || []).filter((_: any, li: number) => li !== lIdx) }
                                        : c
                                    )
                                  );
                                }}
                                className="text-red-500 hover:text-red-700 text-xs font-bold cursor-pointer"
                              >
<X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 6: Footer About Us & Socials */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Layout className="w-4 h-4 text-emerald-700" />
                  <h3 className="font-black text-sm text-slate-900">ফুটার পরিচিতি বক্তব্য ও সোশ্যাল মিডিয়া লিংক</h3>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ফুটার পরিচিতি বক্তব্য (About Us)</label>
                  <textarea
                    rows={3}
                    value={footerAboutText}
                    onChange={(e) => setFooterAboutText(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed font-medium"
                  />
                </div>

                {/* Dynamic Social Media Links Editor */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-emerald-700" />
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">ডায়নামিক সোশ্যাল মিডিয়া লিংকসমূহ</h4>
                        <p className="text-[10px] text-slate-500">ফুটার ও Google Organization Schema (sameAs)-এ স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSocialLinks((prev) => [
                          ...prev,
                          { platform: 'facebook', label: '', url: '' },
                        ])
                      }
                      className="text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-lg flex items-center gap-1 w-fit cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>সোশ্যাল লিংক যোগ</span>
                    </button>
                  </div>

                  {socialLinks.length === 0 ? (
                    <div className="p-3 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-[11px] text-slate-500 text-center">
                      এখনো কোনো সোশ্যাল মিডিয়া লিংক যুক্ত করা হয়নি। উপরে “সোশ্যাল লিংক যোগ” বাটনে ক্লিক করে Facebook, YouTube, Telegram, LinkedIn ইত্যাদি যুক্ত করুন।
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {socialLinks.map((item, idx) => {
                        const platformMeta =
                          SOCIAL_PLATFORM_OPTIONS.find((p) => p.value === item.platform) ||
                          SOCIAL_PLATFORM_OPTIONS[SOCIAL_PLATFORM_OPTIONS.length - 1];
                        return (
                          <div
                            key={`${item.platform}-${idx}`}
                            className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                          >
                            <div className="sm:col-span-3">
                              <select
                                value={item.platform}
                                onChange={(e) => {
                                  const next = [...socialLinks];
                                  next[idx] = { ...next[idx], platform: e.target.value };
                                  setSocialLinks(next);
                                }}
                                className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800"
                              >
                                {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="sm:col-span-3">
                              <input
                                type="text"
                                value={item.label || ''}
                                onChange={(e) => {
                                  const next = [...socialLinks];
                                  next[idx] = { ...next[idx], label: e.target.value };
                                  setSocialLinks(next);
                                }}
                                placeholder="লেবেল (ঐচ্ছিক)"
                                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800"
                              />
                            </div>
                            <div className="sm:col-span-5">
                              <input
                                type="url"
                                value={item.url}
                                onChange={(e) => {
                                  const next = [...socialLinks];
                                  next[idx] = { ...next[idx], url: e.target.value };
                                  setSocialLinks(next);
                                }}
                                placeholder={platformMeta.placeholder}
                                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-800"
                              />
                            </div>
                            <div className="sm:col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => setSocialLinks((prev) => prev.filter((_, i) => i !== idx))}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                title="লিংক মুছুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Footer Disclaimer & Copyright Text */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ফুটার সতর্কবার্তা ও দায়-অস্বীকার (Disclaimer)</label>
                    <textarea
                      rows={2}
                      value={footerDisclaimer}
                      onChange={(e) => setFooterDisclaimer(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                      placeholder="সতর্কতা: চাকরি সেবা কোনো সরকারি বা নিয়োগকারী প্রতিষ্ঠান নয়..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">কপিরাইট নোটিশ (Copyright Text)</label>
                    <input
                      type="text"
                      value={copyrightText}
                      onChange={(e) => setCopyrightText(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800"
                      placeholder="© ২০২৬ চাকরি সেবা • সর্বস্বত্ব সংরক্ষিত।"
                    />
                  </div>

                  {/* Government Emergency Hotlines (৩৩৩, ৯৯৯, ১০৯, ১০৫) */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-emerald-600" />
                        <div>
                          <h4 className="font-bold text-xs text-slate-800">সরকারি জরুরি হটলাইন ও নাগরিক সেবা (৩৩৩, ৯৯৯)</h4>
                          <p className="text-[10px] text-slate-500">ফুটারের নিম্নাংশে ও যোগাযোগ পেজে প্রদর্শিত জাতীয় হেল্পলাইন</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enableEmergencyHotlines}
                          onChange={(e) => setEnableEmergencyHotlines(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-600"></div>
                      </label>
                    </div>

                    {enableEmergencyHotlines && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {emergencyHotlines.map((hotline) => (
                          <div key={hotline.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-slate-800">{hotline.name}</div>
                              <div className="text-[10px] text-slate-500">{hotline.desc}</div>
                            </div>
                            <span className="px-2.5 py-1 bg-red-100 text-red-800 font-black text-xs rounded-lg border border-red-200 shrink-0">
                              {hotline.number}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveAllSettings}
                    disabled={isSaving}
                    className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>সকল হেডার ও ফুটার ডিজাইন পরিবর্তন সংরক্ষণ করুন</span>
                  </button>
                </div>
              </div>

            </div>

            {/* Right Column: 100% Real-Time Live Visual Mockup (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Header Live Preview Card */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3 sticky top-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-emerald-700" />
                    <h3 className="font-black text-xs uppercase tracking-wider text-slate-700">লাইভ ইন্টারেক্টিভ প্রিভিউ</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('desktop')}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                        previewViewport === 'desktop' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      ডেস্কটপ
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('mobile')}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                        previewViewport === 'mobile' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      মোবাইল
                    </button>
                  </div>
                </div>

                {/* Simulated Announcement */}
                {announcementEnabled && (
                  <div className="bg-slate-900 text-white text-[11px] p-2.5 rounded-xl border border-emerald-900/40 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="bg-red-600 text-white px-1.5 py-0.5 rounded text-[10px] font-black uppercase">
                        জরুরি
                      </span>
                      <span className="truncate text-slate-200 font-medium">{announcementText}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                      <span>হোয়াটসঅ্যাপ: {supportPhone}</span>
                      <span className="text-emerald-400 font-bold">সকাল ৯টা - রাত ১০টা</span>
                    </div>
                  </div>
                )}

                {/* Simulated Header Navbar */}
                {previewViewport === 'desktop' ? (
                  /* DESKTOP PREVIEW */
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      {/* Logo & Brand Identity */}
                      <div className="flex items-center gap-2">
                        {siteLogo ? (
                          <img
                            src={siteLogo}
                            alt={siteName}
                            className="h-8 max-w-[100px] object-contain"
                            onError={(e) => {
                              if (!e.currentTarget.src.endsWith('/og-image.png')) {
                                e.currentTarget.src = '/og-image.png';
                              }
                            }}
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                            <Briefcase className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <div className="font-black text-xs text-slate-900">{siteName}</div>
                          <div className="text-[9px] text-slate-500 font-medium">{siteTagline}</div>
                        </div>
                      </div>

                      {/* Action buttons preview */}
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-1 rounded-lg border border-emerald-600 text-emerald-700 bg-white text-[10px] font-bold">
                          {whatsappButtonText}
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-emerald-700 text-white text-[10px] font-black">
                          {loginButtonText}
                        </span>
                      </div>
                    </div>

                    {/* Interactive Menu items preview */}
                    <div className="pt-2 border-t border-slate-200 relative">
                      <div className="flex items-center gap-1 overflow-x-auto text-[11px] font-bold text-slate-700 pb-1">
                        {headerMenuItems.map((item, idx) => {
                          const hasDropdown = item.dropdown && item.dropdown.length > 0;
                          const isOpen = previewActiveDropdown === item.id;
                          return (
                            <div 
                              key={item.id || idx}
                              className="relative"
                              onMouseEnter={() => hasDropdown && setPreviewActiveDropdown(item.id)}
                              onMouseLeave={() => hasDropdown && setPreviewActiveDropdown(null)}
                            >
                              <button
                                type="button"
                                onClick={() => hasDropdown && setPreviewActiveDropdown(isOpen ? null : item.id)}
                                className={`whitespace-nowrap px-2 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                                  isOpen ? 'bg-emerald-100 text-emerald-800' : 'hover:bg-white text-slate-800'
                                }`}
                              >
                                <span>{item.label}</span>
                                {hasDropdown && (
                                  <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-emerald-700' : ''}`} />
                                )}
                              </button>

                              {/* Interactive Dropdown Preview Popover */}
                              {hasDropdown && isOpen && (
                                <div className="absolute top-full left-0 z-50 pt-1 w-48 animate-in fade-in slide-in-from-top-1 duration-100">
                                  <div className="bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 divide-y divide-slate-100">
                                    {item.dropdown!.map((sub, sIdx) => (
                                      <div
                                        key={sIdx}
                                        className="px-3 py-1.5 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 font-semibold cursor-pointer"
                                      >
                                        {sub.label}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* MOBILE PREVIEW */
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-xs">
                          <Briefcase className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-black text-xs text-slate-900">{siteName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewMobileMenuOpen(!previewMobileMenuOpen)}
                        className="p-1 text-slate-700 hover:bg-slate-200 rounded-lg cursor-pointer text-xs font-bold"
                      >
                        {previewMobileMenuOpen ? (
                          <span className="inline-flex items-center gap-1"><X className="w-3.5 h-3.5" /> বন্ধ</span>
                        ) : (
                          <span className="inline-flex items-center gap-1"><Menu className="w-3.5 h-3.5" /> মেনু</span>
                        )}
                      </button>
                    </div>

                    {previewMobileMenuOpen && (
                      <div className="p-2 bg-white rounded-lg border border-slate-200 divide-y divide-slate-100 space-y-1">
                        {headerMenuItems.map((item, idx) => (
                          <div key={idx} className="py-1 text-xs font-bold text-slate-800">
                            <div className="flex items-center justify-between">
                              <span>{item.label}</span>
                              {item.dropdown && item.dropdown.length > 0 && (
                                <span className="text-[10px] text-emerald-700">({item.dropdown.length}টি)</span>
                              )}
                            </div>
                            {item.dropdown && item.dropdown.length > 0 && (
                              <div className="pl-2 pt-1 space-y-0.5 border-l border-emerald-300 ml-1 mt-1 text-[11px] text-slate-600 font-normal">
                                {item.dropdown.map((sub, sIdx) => (
                                  <div key={sIdx}>• {sub.label}</div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Preview Mockup */}
                <div className="bg-slate-900 text-slate-300 rounded-xl border border-slate-800 p-4 space-y-3 mt-4">
                  <div className="flex items-center gap-2 pb-1.5 border-b border-slate-800 text-white text-xs font-black">
                    <Layout className="w-3.5 h-3.5 text-emerald-400" />
                    <span>ফুটার প্রিভিউ (৩টি কলাম)</span>
                  </div>
                  <div className="font-black text-white text-xs">{siteName}</div>
                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                    {footerAboutText}
                  </p>
                  
                  {/* Footer Columns Preview */}
                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800 text-[10px]">
                    {footerColumns.map((col, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <span className="font-bold text-emerald-400 block truncate">{col.title}</span>
                        <span className="text-slate-500 font-mono text-[9px]">{(col.links || []).length}টি লিংক</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                    <span>হোয়াটসঅ্যাপ: {whatsappNumber}</span>
                    <span className="text-emerald-400 font-bold">সক্রিয়</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleSaveAllSettings}
                    disabled={isSaving}
                    className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>সকল হেডার ও ফুটার ডিজাইন পরিবর্তন সংরক্ষণ করুন</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: GLOBAL SEO META & SOCIAL PREVIEWS */}
      {currentSubTab === 'seo-meta' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: SEO Inputs Form (7 cols) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Search className="w-4 h-4 text-emerald-700" />
                <h3 className="font-black text-sm text-slate-900">গ্লোবাল মেটাডাটা ও সার্চ ইঞ্জিন অপটিমাইজেশন</h3>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">সাইট মেটা টাইটেল (Title Tag)</label>
                <input
                  type="text"
                  value={siteTitle}
                  onChange={(e) => setSiteTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">সাইট মেটা বিবরণী (Description Tag)</label>
                <textarea
                  rows={3}
                  value={siteDescription}
                  onChange={(e) => setSiteDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">এসইও কিওয়ার্ডস (কমা দিয়ে পৃথক)</label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">OpenGraph ইমেজ লিঙ্ক (সোশ্যাল প্রিভিউ)</label>
                <input
                  type="text"
                  value={ogImageUrl}
                  onChange={(e) => setOgImageUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Tracking & Verification IDs */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  <h4 className="font-black text-xs text-slate-900">ট্র্যাকিং ও ভেরিফিকেশন (GA4, GTM, Clarity, GSC, IndexNow)</h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Google Analytics 4 (GA4) ID</label>
                    <input
                      type="text"
                      value={ga4Id}
                      onChange={(e) => setGa4Id(e.target.value)}
                      placeholder="G-XXXXXXXXXX"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Google Tag Manager (GTM) ID</label>
                    <input
                      type="text"
                      value={gtmId}
                      onChange={(e) => setGtmId(e.target.value)}
                      placeholder="GTM-XXXXXXX"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Microsoft Clarity Project ID</label>
                    <input
                      type="text"
                      value={clarityId}
                      onChange={(e) => setClarityId(e.target.value)}
                      placeholder="e.g. abc123def4"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">IndexNow Key</label>
                      <a
                        href="/indexnow.txt"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-bold text-sky-700 hover:underline flex items-center gap-0.5"
                      >
                        <span>/indexnow.txt</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                    <input
                      type="text"
                      value={indexNowKey}
                      onChange={(e) => setIndexNowKey(e.target.value)}
                      placeholder="chakrisheba-indexnow-2026"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Google Search Console Verification টোকেন</label>
                  <input
                    type="text"
                    value={gscVerification}
                    onChange={(e) => setGscVerification(e.target.value)}
                    placeholder="google-site-verification=..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">শুধু কনটেন্ট টোকেন অথবা সম্পূর্ণ google-site-verification=... উভয়ই কাজ করবে।</p>
                </div>
              </div>

              {/* robots.txt & llms.txt Editor */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-emerald-700" />
                  <h4 className="font-black text-xs text-slate-900">robots.txt ও llms.txt ডায়নামিক এডিটর</h4>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">robots.txt কনটেন্ট</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRobotsTxtContent(DEFAULT_ROBOTS_TXT)}
                        className="text-[10px] font-bold text-slate-600 hover:text-emerald-700 bg-slate-100 px-2 py-0.5 rounded cursor-pointer"
                      >
                        ডিফল্ট বসান
                      </button>
                      <a
                        href="/robots.txt"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-bold text-sky-700 hover:underline flex items-center gap-0.5"
                      >
                        <span>/robots.txt</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                  <textarea
                    rows={5}
                    value={robotsTxtContent}
                    onChange={(e) => setRobotsTxtContent(e.target.value)}
                    placeholder={DEFAULT_ROBOTS_TXT}
                    className="w-full px-3 py-2 bg-slate-900 text-emerald-300 border border-slate-700 rounded-xl text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">খালি রাখলে ডিফল্ট নিরাপদ নিয়ম (/admin/, /dashboard/, /api/ ব্লক সহ) কার্যকর থাকবে।</p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">llms.txt কনটেন্ট (AI ক্রলার সারাংশ)</label>
                    <a
                      href="/llms.txt"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-bold text-sky-700 hover:underline flex items-center gap-0.5"
                    >
                      <span>/llms.txt</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                  <textarea
                    rows={5}
                    value={llmsTxtContent}
                    onChange={(e) => setLlmsTxtContent(e.target.value)}
                    placeholder="# চাকরি সেবা (Chakri Sheba)&#10;&#10;> খালি রাখলে সর্বশেষ ১৫টি চাকরিসহ স্বয়ংক্রিয় Markdown llms.txt তৈরি হবে।"
                    className="w-full px-3 py-2 bg-slate-900 text-sky-200 border border-slate-700 rounded-xl text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">খালি রাখলে সাইটের গুরুত্বপূর্ণ লিংক ও সর্বশেষ ১৫টি পাবলিক চাকরি দিয়ে স্বয়ংক্রিয়ভাবে llms.txt তৈরি হবে।</p>
                </div>
              </div>

              {/* Google Instant Indexing API */}
              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-700" />
                  <div>
                    <h4 className="font-black text-xs text-slate-900">Google Instant Indexing API</h4>
                    <p className="text-[10px] text-slate-500">নতুন বা আপডেট হওয়া পেজ সরাসরি গুগল ইনডেক্সে রিকোয়েস্ট পাঠান (URL_UPDATED)</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={googleIndexUrl}
                    onChange={(e) => setGoogleIndexUrl(e.target.value)}
                    placeholder="https://job-portal.moshiur.pro/jobs/..."
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleSubmitGoogleIndex}
                    disabled={isSubmittingGoogleIndex}
                    className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Globe className={`w-3.5 h-3.5 ${isSubmittingGoogleIndex ? 'animate-spin' : ''}`} />
                    <span>{isSubmittingGoogleIndex ? 'পাঠানো হচ্ছে...' : 'গুগল ইনডেক্সে পাঠান'}</span>
                  </button>
                </div>

                {googleIndexStatus && (
                  <div
                    className={`p-3 rounded-xl text-xs font-bold flex items-start gap-2 border ${
                      googleIndexStatus.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : googleIndexStatus.type === 'warning'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {googleIndexStatus.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span className="leading-relaxed">{googleIndexStatus.message}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={handleTriggerIndexNow}
                  disabled={isPingingIndexNow}
                  className="px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Globe className={`w-4 h-4 ${isPingingIndexNow ? 'animate-spin' : ''}`} />
                  <span>{isPingingIndexNow ? 'IndexNow পাঠানো হচ্ছে...' : 'IndexNow পিং পাঠান'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveAllSettings}
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>এসইও সেটিংস সংরক্ষণ করুন</span>
                </button>
              </div>
            </div>

            {/* Right: Google SERP Preview (5 cols) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Eye className="w-4 h-4 text-emerald-700" />
                <h3 className="font-black text-xs uppercase tracking-wider text-slate-700">গুগল সার্চ ফলাফল প্রিভিউ</h3>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="text-[11px] text-slate-500 font-mono truncate">https://job-portal.moshiur.pro</div>
                <div className="text-sm font-bold text-blue-700 hover:underline cursor-pointer line-clamp-1">{siteTitle}</div>
                <div className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{siteDescription}</div>
              </div>

              {/* Google JobPosting Rich Snippet Schema (JSON-LD) Inspector */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Code2 className="w-4 h-4 text-emerald-700" />
                    <h3 className="font-black text-xs uppercase tracking-wider text-slate-700">Google JobPosting স্কিমা মার্কআপ (JSON-LD)</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const todayIso = new Date().toISOString().slice(0, 10);
                      const validThroughIso = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) + 'T23:59:59+06:00';
                      const schemaStr = JSON.stringify({
                        "@context": "https://schema.org/",
                        "@type": "JobPosting",
                        "title": "সহকারী পরিচালক (সাধারণ) পদে নিয়োগ বিজ্ঞপ্তি",
                        "description": siteDescription,
                        "datePosted": todayIso,
                        "validThrough": validThroughIso,
                        "employmentType": "FULL_TIME",
                        "hiringOrganization": {
                          "@type": "Organization",
                          "name": "বাংলাদেশ ব্যাংক / রাষ্ট্রায়ত্ত সংস্থা",
                          "sameAs": CMS_SITE_ORIGIN,
                          "logo": siteLogo || `${CMS_SITE_ORIGIN}/og-image.png`
                        },
                        "jobLocation": {
                          "@type": "Place",
                          "address": {
                            "@type": "PostalAddress",
                            "addressLocality": "ঢাকা",
                            "addressCountry": "BD"
                          }
                        }
                      }, null, 2);
                      navigator.clipboard?.writeText(schemaStr).then(() => {
                        setSchemaCopied(true);
                        setTimeout(() => setSchemaCopied(false), 2500);
                      }).catch(() => {
                        showAlert('ক্লিপবোর্ডে কপি করা যায়নি।');
                      });
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {schemaCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{schemaCopied ? 'কপি হয়েছে!' : 'JSON-LD কপি'}</span>
                  </button>
                </div>

                <div className="relative">
                  <pre className="p-3 bg-slate-900 text-emerald-300 rounded-xl text-[10px] font-mono overflow-x-auto max-h-56 leading-relaxed border border-slate-800">
{`{
  "@context": "https://schema.org/",
  "@type": "JobPosting",
  "title": "সহকারী পরিচালক (সাধারণ) পদে নিয়োগ বিজ্ঞপ্তি ২০২৬",
  "description": "${siteDescription.slice(0, 60)}...",
  "datePosted": "${new Date().toISOString().slice(0, 10)}",
  "validThrough": "${new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)}T23:59:59+06:00",
  "employmentType": "FULL_TIME",
  "hiringOrganization": {
    "@type": "Organization",
    "name": "বাংলাদেশ ব্যাংক",
    "sameAs": "${CMS_SITE_ORIGIN}",
    "logo": "${siteLogo || `${CMS_SITE_ORIGIN}/og-image.png`}"
  },
  "jobLocation": {
    "@type": "Place",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "ঢাকা",
      "addressCountry": "BD"
    }
  }
}`}
                  </pre>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                  <span className="flex items-center gap-1 text-emerald-700 font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    Schema.org ও Google Rich Result প্রস্তুত
                  </span>
                  <a
                    href="https://search.google.com/test/rich-results"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline flex items-center gap-0.5 font-bold"
                  >
                    <span>গুগল টেস্ট টুল</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: REVISIONS & AUDIT LOGS */}
      {currentSubTab === 'revisions' && (
        <div className="space-y-6">
          {rollbackSuccess && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{rollbackSuccess}</span>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-sm text-slate-900">সিএমএস সংস্করণ ও পরিবর্তন লগ</h3>
                <p className="text-xs text-slate-500">পূর্ববর্তী যেকোনো সংস্করণে এক ক্লিকে রোলব্যাক করুন</p>
              </div>
            </div>

            <div className="space-y-3">
              {revisions.map((rev) => (
                <div key={rev.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">{rev.version}</span>
                      <span className="text-[10px] text-slate-500">{rev.timestamp}</span>
                      <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded">
                        {rev.scope}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{rev.notes}</p>
                    <div className="text-[10px] text-slate-400 mt-1">লেখক: {rev.author}</div>
                  </div>

                  {rev.canRollback && (
                    <button
                      type="button"
                      onClick={() => handleRollback(rev)}
                      className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>রোলব্যাক</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
