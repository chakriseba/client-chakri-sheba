import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'যোগাযোগ ও সহায়তা কেন্দ্র | চাকরি সেবা',
  description: 'চাকরি সেবা হেল্পডেস্ক, অভিযোগ, সাপোর্ট টিকেট ও সরাসরি যোগাযোগের তথ্য।',
  alternates: {
    canonical: 'https://job-portal.moshiur.pro/contact',
  },
  openGraph: {
    title: 'যোগাযোগ ও সহায়তা কেন্দ্র | চাকরি সেবা',
    description: 'চাকরি সেবা হেল্পডেস্ক ও সরাসরি যোগাযোগ।',
    url: 'https://job-portal.moshiur.pro/contact',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
