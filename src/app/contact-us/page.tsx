import type { Metadata } from 'next';
import ContactPage from '@/app/contact/page';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'যোগাযোগ ও সাপোর্ট | চাকরি সেবা',
  description: 'চাকরি সেবা হেল্পডেস্ক, হোয়াটসঅ্যাপ ও ইমেইল সাপোর্ট। যেকোনো আবেদন সংক্রান্ত সহায়তার জন্য যোগাযোগ করুন।',
  alternates: {
    canonical: `${SITE_URL}/contact`,
  },
  openGraph: {
    title: 'যোগাযোগ ও সাপোর্ট | চাকরি সেবা',
    description: 'চাকরি সেবা হেল্পডেস্ক ও কাস্টমার সাপোর্ট।',
    url: `${SITE_URL}/contact`,
  },
};

export default ContactPage;
