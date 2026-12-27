import { NextResponse } from 'next/server';
import { serverApi } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

const cleanIndexNowKey = (value: unknown): string => {
  const s = typeof value === 'string' ? value.trim() : '';
  return /^[a-zA-Z0-9-]{8,128}$/.test(s) ? s : '';
};

export async function GET() {
  let settingsKey = '';
  try {
    const settings = await serverApi.getPlatformSettings();
    settingsKey = cleanIndexNowKey(settings?.seo?.indexNowKey);
  } catch {
    settingsKey = '';
  }

  const key =
    settingsKey ||
    cleanIndexNowKey(process.env.INDEXNOW_KEY) ||
    'chakrisheba-indexnow-2026';

  return new NextResponse(key, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
