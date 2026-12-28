import React from 'react';
import { Metadata } from 'next';
import CareerGuidesListClient from '@/components/guides_components/CareerGuidesListClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://job-portal.moshiur.pro').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'ক্যারিয়ার পরামর্শ ও চাকরির প্রস্তুতি টিপস (Career Advice) | চাকরি সেবা',
  description: 'চাকরিপ্রার্থীদের জন্য প্রফেশনাল ক্যারিয়ার অ্যাডভাইস, সিভি রাইটিং টিপস এবং ভাইভা সহায়িকা।',
  alternates: {
    canonical: `${SITE_URL}/career-guides`,
  },
  openGraph: {
    title: 'ক্যারিয়ার পরামর্শ ও চাকরির গাইডলাইন | চাকরি সেবা',
    description: 'চাকরি সেবা ক্যারিয়ার পরামর্শ ও বিশেষজ্ঞ টিপস পোর্টাল।',
    url: `${SITE_URL}/career-guides`,
  },
};

export default function CareerAdvicePage() {
  return <CareerGuidesListClient />;
}
