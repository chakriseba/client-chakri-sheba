import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'সচরাচর জিজ্ঞাসিত প্রশ্নাবলী (FAQ) | চাকরি সেবা',
  description: 'চাকরির আবেদন, পেমেন্ট, অ্যাডমিট কার্ড, জব অ্যালার্ট ও ডকুমেন্ট ভল্ট সম্পর্কিত সাধারণ প্রশ্নের উত্তর।',
  alternates: {
    canonical: 'https://job-portal.moshiur.pro/faq',
  },
  openGraph: {
    title: 'সচরাচর জিজ্ঞাসিত প্রশ্নাবলী (FAQ) | চাকরি সেবা',
    description: 'চাকরির আবেদন ও সেবা সম্পর্কিত সাধারণ প্রশ্নের উত্তর।',
    url: 'https://job-portal.moshiur.pro/faq',
  },
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}
