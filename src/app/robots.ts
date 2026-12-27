import { MetadataRoute } from 'next';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

type RobotRule = {
  userAgent: string | string[];
  allow?: string | string[];
  disallow?: string | string[];
  crawlDelay?: number;
};

function parseRobotsTxt(raw: string, fallbackSitemap: string): MetadataRoute.Robots {
  const lines = raw.split(/\r?\n/);
  const rules: RobotRule[] = [];
  const sitemaps: string[] = [];
  let host: string | undefined;

  let currentAgents: string[] = [];
  let currentAllows: string[] = [];
  let currentDisallows: string[] = [];
  let currentCrawlDelay: number | undefined;
  let hasDirectives = false;

  const flushRule = () => {
    if (currentAgents.length === 0) return;
    if (!hasDirectives) {
      currentAgents = [];
      return;
    }
    const rule: RobotRule = {
      userAgent: currentAgents.length === 1 ? currentAgents[0] : [...currentAgents],
    };
    if (currentAllows.length > 0) {
      rule.allow = currentAllows.length === 1 ? currentAllows[0] : [...currentAllows];
    }
    if (currentDisallows.length > 0) {
      rule.disallow = currentDisallows.length === 1 ? currentDisallows[0] : [...currentDisallows];
    }
    if (currentCrawlDelay !== undefined && Number.isFinite(currentCrawlDelay) && currentCrawlDelay >= 0) {
      rule.crawlDelay = currentCrawlDelay;
    }
    rules.push(rule);
    currentAgents = [];
    currentAllows = [];
    currentDisallows = [];
    currentCrawlDelay = undefined;
    hasDirectives = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const directive = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (directive === 'user-agent') {
      if (!value) continue;
      if (hasDirectives) {
        flushRule();
      }
      currentAgents.push(value);
    } else if (directive === 'allow') {
      if (currentAgents.length === 0 || !value) continue;
      currentAllows.push(value);
      hasDirectives = true;
    } else if (directive === 'disallow') {
      if (currentAgents.length === 0) continue;
      currentDisallows.push(value);
      hasDirectives = true;
    } else if (directive === 'crawl-delay') {
      if (currentAgents.length === 0) continue;
      const parsed = Number(value);
      if (Number.isFinite(parsed) && parsed >= 0) {
        currentCrawlDelay = parsed;
        hasDirectives = true;
      }
    } else if (directive === 'sitemap') {
      if (/^https?:\/\//i.test(value)) {
        sitemaps.push(value);
      }
    } else if (directive === 'host') {
      if (value) host = value;
    }
  }
  flushRule();

  if (rules.length === 0) {
    return {
      rules: [
        {
          userAgent: '*',
          allow: '/',
          disallow: ['/admin/', '/dashboard/', '/api/'],
        },
      ],
      sitemap: sitemaps.length > 0 ? (sitemaps.length === 1 ? sitemaps[0] : sitemaps) : fallbackSitemap,
      ...(host ? { host } : {}),
    };
  }

  return {
    rules,
    sitemap: sitemaps.length > 0 ? (sitemaps.length === 1 ? sitemaps[0] : sitemaps) : fallbackSitemap,
    ...(host ? { host } : {}),
  };
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');
  const fallbackSitemap = `${baseUrl}/sitemap.xml`;

  try {
    const settings = await serverApi.getPlatformSettings();
    const customRobots = typeof settings?.seo?.robotsTxtContent === 'string'
      ? settings.seo.robotsTxtContent.trim()
      : '';
    if (customRobots) {
      return parseRobotsTxt(customRobots, fallbackSitemap);
    }
  } catch {
    // Fall back to default rules if settings API is unavailable
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/dashboard/', '/api/'],
      },
    ],
    sitemap: fallbackSitemap,
  };
}
