import type { Metadata, Viewport } from 'next';
import './globals.css';
import ConditionalLayout from '@/components/shared/layout/ConditionalLayout';
import SweetAlertInitializer from '@/components/shared/SweetAlertInitializer';
import LabtoAiWidgetOffset from '@/components/shared/LabtoAiWidgetOffset';
import PwaInstallPrompt from '@/components/shared/PwaInstallPrompt';
import { QueryProvider } from '@/providers/QueryProvider';
import { serverApi } from '@/lib/server-api';

export const revalidate = 60;

export const viewport: Viewport = {
  themeColor: '#047857',
};

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

const defaultMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'চাকরি সেবা',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
  },
  title: {
    default: 'চাকরি সেবা • Chakri Sheba | বিডি চাকরির খবর ও আবেদন সার্ভিস',
    template: '%s'
  },
  description: 'বাংলাদেশের সকল সরকারি ও বেসরকারি চাকরির নিয়মিত আপডেট এবং ঘরে বসেই নির্ভুল আবেদনের বিশ্বস্ত প্ল্যাটফর্ম।',
  keywords: 'চাকরির খবর, সরকারি চাকরি, ব্যাংক জব, bd jobs, teletalk job application, chakri sheba, সার্কুলার ২০২৬',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'চাকরি সেবা • Chakri Sheba | বিডি চাকরির খবর ও আবেদন সার্ভিস',
    description: 'বাংলাদেশের সকল সরকারি ও বেসরকারি চাকরির নিয়মিত আপডেট এবং ঘরে বসেই নির্ভুল আবেদনের বিশ্বস্ত প্ল্যাটফর্ম।',
    url: SITE_URL,
    siteName: 'Chakri Sheba (চাকরি সেবা)',
    locale: 'bn_BD',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'চাকরি সেবা • Chakri Sheba',
    description: 'বাংলাদেশের সকল সরকারি ও বেসরকারি চাকরির নিয়মিত আপডেট এবং নির্ভুল আবেদন সার্ভিস।',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

const SITE_HOST = (() => {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return 'job-portal.moshiur.pro';
  }
})();

const sanitizeText = (val: any, fallback: string): string => {
  const s = typeof val === 'string' ? val.trim() : '';
  if (!s || /\?{3,}/.test(s)) return fallback;
  return s.replace(/chakrisheba\.com/gi, SITE_HOST);
};

export async function generateMetadata(): Promise<Metadata> {
  const [settings, homePage] = await Promise.all([
    serverApi.getPlatformSettings(),
    serverApi.getCmsPageBySlug('home'),
  ]);
  const legacyShortHomeTitle = 'চাকরি সেবা • চাকরির খবর ও আবেদন পোর্টাল';
  const rawHomeTitle =
    homePage?.metaTitle && homePage.metaTitle.trim() !== legacyShortHomeTitle
      ? homePage.metaTitle
      : undefined;
  const title = sanitizeText(
    settings?.seo?.defaultTitle || settings?.seoDefaults?.defaultTitle || rawHomeTitle,
    'চাকরি সেবা • Chakri Sheba | বিডি চাকরির খবর ও আবেদন সার্ভিস',
  );
  const description = sanitizeText(
    settings?.seo?.defaultDescription || settings?.seoDefaults?.defaultDescription || homePage?.metaDescription,
    'বাংলাদেশের সকল সরকারি ও বেসরকারি চাকরির নিয়মিত আপডেট এবং ঘরে বসেই নির্ভুল আবেদনের বিশ্বস্ত প্ল্যাটফর্ম।',
  );
  const rawOgImage = (homePage as any)?.ogImage || (homePage as any)?.content?.ogImage || settings?.seo?.defaultOgImage || '';
  const cleanedOg =
    typeof rawOgImage === 'string' && rawOgImage.trim() && !/chakrisheba\.com/i.test(rawOgImage)
      ? rawOgImage.trim()
      : `${SITE_URL}/og-image.png`;
  const ogImage = cleanedOg.startsWith('/') ? `${SITE_URL}${cleanedOg}` : cleanedOg;
  const rawGoogleVerification =
    settings?.seo?.googleSiteVerification ||
    process.env.NEXT_PUBLIC_GSC_VERIFICATION ||
    '';
  const cleanedGsc = typeof rawGoogleVerification === 'string'
    ? rawGoogleVerification.trim().replace(/^google-site-verification=/i, '')
    : '';
  const googleVerification =
    cleanedGsc && !cleanedGsc.includes('cs_live_bd_2026_verify_meta')
      ? cleanedGsc
      : undefined;
  return {
    ...defaultMetadata,
    title: { default: title, template: '%s' },
    description,
    keywords: settings?.seo?.defaultKeywords || defaultMetadata.keywords,
    ...(googleVerification ? { verification: { google: googleVerification } } : {}),
    openGraph: { ...defaultMetadata.openGraph, title, description, images: [ogImage] },
    twitter: { ...defaultMetadata.twitter, title, description, images: [ogImage] }
  };
}

// Master layout width configuration for public pages (controls Navbar, Hero, Search, Content & Footer alignment)
const PUBLIC_SITE_CONTAINER = 'w-full lg:w-10/12 lg:mx-auto';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, homePage] = await Promise.all([
    serverApi.getPlatformSettings(),
    serverApi.getCmsPageBySlug('home'),
  ]);
  const initialHomeHero = (homePage as any)?.sections?.find((s: any) => s.type === 'hero' && s.isVisible !== false) || null;
  const initialHomeSections = (homePage as any)?.sections || [];
  const siteName = settings?.general?.siteName || 'চাকরি সেবা (Chakri Sheba)';
  const rawGaId =
    settings?.seo?.googleAnalyticsId ||
    settings?.seo?.ga4Id ||
    settings?.analytics?.ga4Id ||
    process.env.NEXT_PUBLIC_GA_ID ||
    '';
  const cleanedGaId = typeof rawGaId === 'string' ? rawGaId.trim() : '';
  const gaId =
    cleanedGaId &&
    cleanedGaId.toUpperCase() !== 'G-CSBD2026LIVE' &&
    /^G-[A-Z0-9]+$/i.test(cleanedGaId)
      ? cleanedGaId
      : '';

  const rawGtmId =
    settings?.seo?.gtmId ||
    settings?.analytics?.gtmId ||
    process.env.NEXT_PUBLIC_GTM_ID ||
    '';
  const cleanedGtmId = typeof rawGtmId === 'string' ? rawGtmId.trim() : '';
  const gtmId = /^GTM-[A-Z0-9]+$/i.test(cleanedGtmId) ? cleanedGtmId : '';

  const rawClarityId =
    settings?.seo?.clarityId ||
    settings?.analytics?.clarityId ||
    process.env.NEXT_PUBLIC_CLARITY_ID ||
    '';
  const cleanedClarityId = typeof rawClarityId === 'string' ? rawClarityId.trim() : '';
  const clarityId = /^[a-z0-9]{6,20}$/i.test(cleanedClarityId) ? cleanedClarityId : '';

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/jobs?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  const rawOrgLogo =
    settings?.general?.logoUrl && !/icon-192x192\.png|chakrisheba\.com/i.test(settings.general.logoUrl)
      ? settings.general.logoUrl.trim()
      : settings?.seo?.defaultOgImage && !/chakrisheba\.com/i.test(settings.seo.defaultOgImage)
      ? settings.seo.defaultOgImage.trim()
      : `${SITE_URL}/og-image.png`;
  const orgLogo = rawOrgLogo.startsWith('/') ? `${SITE_URL}${rawOrgLogo}` : rawOrgLogo;

  const dynamicSocialUrls = Array.isArray(settings?.general?.socialLinks)
    ? settings.general.socialLinks.map((item: any) => (typeof item?.url === 'string' ? item.url.trim() : ''))
    : [];
  const legacySocialUrls = [
    settings?.general?.facebookUrl,
    settings?.general?.telegramUrl,
    settings?.general?.youtubeUrl,
  ];
  const orgSocialUrls = Array.from(
    new Set(
      [...dynamicSocialUrls, ...legacySocialUrls]
        .filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim()) && !/chakrisheba/i.test(u))
        .map((u) => u.trim()),
    ),
  );

  const orgSchema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteName,
    url: SITE_URL,
    logo: orgLogo,
    ...(orgSocialUrls.length > 0 ? { sameAs: orgSocialUrls } : {}),
    ...(settings?.general?.supportPhone || settings?.general?.contactEmail
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            ...(settings?.general?.supportPhone ? { telephone: settings.general.supportPhone } : {}),
            ...(settings?.general?.contactEmail ? { email: settings.general.contactEmail } : {}),
          },
        }
      : {}),
  };

  return (
    <html lang="bn" translate="no" className="overflow-x-clip max-w-full notranslate" suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema).replace(/</g, '\\u003c') }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema).replace(/</g, '\\u003c') }}
        />
        <link rel="preload" href="/fonts/solaimanlipi-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/solaimanlipi-bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {gtmId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
            }}
          />
        )}
        {gaId && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`,
              }}
            />
          </>
        )}
        {clarityId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId}");`,
            }}
          />
        )}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(window.location.pathname.indexOf('/admin')===0)return;var s=document.createElement('script');s.src='https://api.labtoai.com/widget.js';s.setAttribute('data-api-key','aiw_live_68fa0cfc8dd474fb8009c0b36090fc3ef7a8cfffe419ec64');s.async=true;document.head.appendChild(s);}catch(e){}})();`,
          }}
        />
      </head>
      <body 
        className="font-solaiman min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-emerald-600 selection:text-white overflow-x-clip max-w-full"
        suppressHydrationWarning
      >
        {gtmId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        )}
        <SweetAlertInitializer />
        <LabtoAiWidgetOffset />
        <PwaInstallPrompt />
        <QueryProvider>
          <ConditionalLayout 
            initialSettings={settings} 
            initialHomeHero={initialHomeHero}
            initialHomeSections={initialHomeSections}
            initialJobs={[]}
            siteContainerClass={PUBLIC_SITE_CONTAINER}
          >
            {children}
          </ConditionalLayout>
        </QueryProvider>
      </body>
    </html>
  );
}
