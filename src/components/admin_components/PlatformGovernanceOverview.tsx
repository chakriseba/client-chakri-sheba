'use client';

import React, { useState, useEffect } from 'react';
import { fetchAdmin } from '@/lib/axios';
import { toBanglaNumber, formatSafeDateBn } from '@/lib/utils';
import {
  ShieldCheck,
  Users,
  Briefcase,
  Clock,
  FileText,
  Activity,
  Sparkles,
  RefreshCw,
  Bell,
  Award,
  AlertTriangle,
} from 'lucide-react';

interface GovernanceMetrics {
  complianceScore?: number;
  pendingAudits?: number;
  openTickets?: number;
  unverifiedDocs?: number;
  auditLogsCount?: number;
  totalJobs?: number;
  totalCandidates?: number;
}

interface GovernanceActivityItem {
  id: string;
  actor?: string | null;
  role?: string | null;
  action?: string | null;
  target?: string | null;
  timestamp?: string | null;
}

interface GovernanceHealthReport {
  overallStatus?: string;
  uptimePercentage?: number;
  complianceScore?: number;
  pendingAudits?: number;
  checkedAt?: string;
}

interface PlatformGovernanceOverviewProps {
  onNavigate: (tab: string, detailId?: string) => void;
}

export default function PlatformGovernanceOverview({ onNavigate }: PlatformGovernanceOverviewProps) {
  const [timeframe, setTimeframe] = useState<'today' | '7d' | '30d'>('7d');
  const [metrics, setMetrics] = useState<GovernanceMetrics | null>(null);
  const [policyVersion, setPolicyVersion] = useState<string>('v2.5.0');
  const [activityStream, setActivityStream] = useState<GovernanceActivityItem[]>([]);
  const [healthReport, setHealthReport] = useState<GovernanceHealthReport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>('');

  const fetchOverviewData = async (selectedTimeframe = timeframe) => {
    setIsRefreshing(true);
    setLoadError('');
    try {
      const [overviewRes, healthRes] = await Promise.all([
        fetchAdmin(`/api/admin/governance/overview?timeframe=${selectedTimeframe}`),
        fetchAdmin('/api/admin/governance/health'),
      ]);

      if (!overviewRes.ok) {
        throw new Error(`ওভারভিউ লোড ব্যর্থ হয়েছে (${overviewRes.status})`);
      }
      const overviewData = await overviewRes.json().catch(() => ({}));
      if (overviewData?.success && overviewData?.metrics) {
        setMetrics(overviewData.metrics);
        setActivityStream(Array.isArray(overviewData.activityStream) ? overviewData.activityStream : []);
        if (overviewData.activePolicyVersion) {
          setPolicyVersion(overviewData.activePolicyVersion);
        }
        if (overviewData.report) {
          setHealthReport(overviewData.report);
        }
      }

      if (healthRes.ok) {
        const healthData = await healthRes.json().catch(() => ({}));
        if (healthData?.success && healthData?.report) {
          setHealthReport(healthData.report);
        }
      }
    } catch (err: any) {
      console.error('Failed to load governance overview:', err);
      setLoadError(err?.message || 'গভর্নেন্স ডাটা লোড করতে সমস্যা হয়েছে।');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOverviewData(timeframe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeframe]);

  const toBnNumber = (val: number | string | undefined | null): string => toBanglaNumber(val ?? 0);

  const isHealthy = String(healthReport?.overallStatus || '').toLowerCase() === 'healthy';

  const renderMetricValue = (val: number | undefined | null, colorClass: string, suffix = '') => {
    if (isLoading && !metrics) {
      return <div className="h-8 w-20 bg-slate-200/70 animate-pulse rounded-lg my-1" />;
    }
    return (
      <div className={`text-2xl font-black ${colorClass} transition-colors`}>
        {toBnNumber(val ?? 0)}{suffix}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Governance & Platform Health Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-black text-lg sm:text-xl tracking-tight text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                সেন্ট্রালাইজড অ্যাডমিন কন্ট্রোল সেন্টার
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border flex items-center gap-1.5 ${
                  isHealthy
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full animate-pulse ${
                    isHealthy ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {healthReport
                  ? isHealthy
                    ? 'সব সিস্টেম স্বাভাবিক'
                    : 'সিস্টেম পর্যবেক্ষণাধীন'
                  : 'যাচাই হচ্ছে...'}
              </span>
              {healthReport?.uptimePercentage !== undefined && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                  {toBnNumber(healthReport.uptimePercentage)}% আপটাইম
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                নীতিমালা {policyVersion}
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl font-medium">
              চাকরি সেবা সমন্বিত প্ল্যাটফর্ম গভর্নেন্স • লাইভ ডাটাবেজ, অডিট লগ, রিপোর্ট ও ডকুমেন্ট যাচাইকরণ পর্যবেক্ষণ
            </p>
          </div>

          {/* Timeframe Selector & Refresh */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
            <div className="bg-slate-800/90 p-1 rounded-xl border border-slate-700 flex items-center text-xs font-bold">
              {(['today', '7d', '30d'] as const).map((tf) => {
                const labels: Record<string, string> = {
                  today: 'আজ',
                  '7d': '৭ দিন',
                  '30d': '৩০ দিন',
                };
                const isActive = timeframe === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      isActive ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {labels[tf]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => fetchOverviewData()}
              disabled={isRefreshing}
              title="তথ্য রিফ্রেশ করুন"
              className="p-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-xl border border-slate-700 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {loadError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* 2. Flat Backend-Aligned Governance KPI Matrix */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('candidate-directory')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-blue-400 hover:bg-blue-50/20 shadow-2xs hover:shadow-md transition-all text-left cursor-pointer group w-full"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 group-hover:text-blue-700 transition-colors">মোট প্রার্থী</span>
            <div className="p-2 bg-blue-50 text-blue-700 rounded-xl group-hover:scale-110 transition-transform shadow-2xs">
              <Users className="w-4 h-4" />
            </div>
          </div>
          {renderMetricValue(metrics?.totalCandidates, 'text-slate-900 group-hover:text-blue-900')}
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-slate-500 font-medium">নিবন্ধিত প্রার্থী</span>
            <span className="text-blue-600 font-bold group-hover:underline">দেখুন →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('circulars')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-emerald-400 hover:bg-emerald-50/20 shadow-2xs hover:shadow-md transition-all text-left cursor-pointer group w-full"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 group-hover:text-emerald-700 transition-colors">মোট সার্কুলার</span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl group-hover:scale-110 transition-transform shadow-2xs">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          {renderMetricValue(metrics?.totalJobs, 'text-slate-900 group-hover:text-emerald-900')}
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-slate-500 font-medium">সক্রিয় ডাটাবেজ রেকর্ড</span>
            <span className="text-emerald-600 font-bold group-hover:underline">তালিকা →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('system-health')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-purple-400 hover:bg-purple-50/20 shadow-2xs hover:shadow-md transition-all text-left cursor-pointer group w-full"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 group-hover:text-purple-700 transition-colors">কমপ্লায়েন্স স্কোর</span>
            <div className="p-2 bg-purple-50 text-purple-700 rounded-xl group-hover:scale-110 transition-transform shadow-2xs">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          {renderMetricValue(metrics?.complianceScore, 'text-purple-700 group-hover:text-purple-900', '%')}
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-purple-700 font-bold">প্ল্যাটফর্ম স্বাস্থ্য</span>
            <span className="text-purple-600 font-bold group-hover:underline">অডিট →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('job-reports')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-amber-400 hover:bg-amber-50/20 shadow-2xs hover:shadow-md transition-all text-left cursor-pointer group w-full"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 group-hover:text-amber-700 transition-colors">পেন্ডিং অডিট</span>
            <div className="p-2 bg-amber-50 text-amber-700 rounded-xl group-hover:scale-110 transition-transform shadow-2xs">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          {renderMetricValue(metrics?.pendingAudits, 'text-amber-600 group-hover:text-amber-700')}
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-amber-700 font-bold">রিপোর্ট ও মেয়াদোত্তীর্ণ</span>
            <span className="text-amber-700 font-bold group-hover:underline">রিভিউ →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('candidate-directory')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-teal-400 hover:bg-teal-50/20 shadow-2xs hover:shadow-md transition-all text-left cursor-pointer group w-full"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 group-hover:text-teal-700 transition-colors">অযাচাইকৃত ডকুমেন্ট</span>
            <div className="p-2 bg-teal-50 text-teal-700 rounded-xl group-hover:scale-110 transition-transform shadow-2xs">
              <Award className="w-4 h-4" />
            </div>
          </div>
          {renderMetricValue(metrics?.unverifiedDocs, 'text-slate-900 group-hover:text-teal-900')}
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-teal-700 font-bold">যাচাই কিউতে</span>
            <span className="text-teal-600 font-bold group-hover:underline">ভেরিফাই →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('support-tickets')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-rose-400 hover:bg-rose-50/20 shadow-2xs hover:shadow-md transition-all text-left cursor-pointer group w-full"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 group-hover:text-rose-700 transition-colors">খোলা সাপোর্ট টিকেট</span>
            <div className="p-2 bg-rose-50 text-rose-700 rounded-xl group-hover:scale-110 transition-transform shadow-2xs">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          {renderMetricValue(metrics?.openTickets, 'text-rose-600 group-hover:text-rose-700')}
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-rose-700 font-bold">উত্তরের অপেক্ষায়</span>
            <span className="text-rose-600 font-bold group-hover:underline">হেল্পডেস্ক →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('audit-logs')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-indigo-400 hover:bg-indigo-50/20 shadow-2xs hover:shadow-md transition-all text-left cursor-pointer group w-full md:col-span-2"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 group-hover:text-indigo-700 transition-colors">
              অডিট লগ ({timeframe === 'today' ? 'আজ' : timeframe === '7d' ? 'গত ৭ দিন' : 'গত ৩০ দিন'})
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl group-hover:scale-110 transition-transform shadow-2xs">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          {renderMetricValue(metrics?.auditLogsCount, 'text-indigo-700 group-hover:text-indigo-800')}
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-indigo-700 font-bold">অ্যাডমিন ও সিস্টেম কার্যক্রম রেকর্ড</span>
            <span className="text-indigo-600 font-bold group-hover:underline">লগ দেখুন →</span>
          </div>
        </button>
      </div>

      {/* 3. Centralized Quick Actions Strip */}
      <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4">
        <div className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3 flex items-center justify-between">
          <span>সেন্ট্রালাইজড গভর্নেন্স কুইক অ্যাকশন</span>
          <span className="text-[10px] text-emerald-700 font-bold">নীতিমালা {policyVersion}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('imported-drafts')}
            className="p-3 bg-white hover:bg-amber-50/50 border border-slate-200 rounded-xl text-left transition-all shadow-2xs hover:shadow-sm cursor-pointer group"
          >
            <Sparkles className="w-4 h-4 text-amber-600 mb-1.5 group-hover:scale-110 transition-transform" />
            <div className="text-xs font-bold text-slate-900">খসড়া সার্কুলার</div>
            <div className="text-[10px] text-slate-500">স্পাইডার ড্রাফট রিভিউ</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('job-reports')}
            className="p-3 bg-white hover:bg-purple-50/50 border border-slate-200 rounded-xl text-left transition-all shadow-2xs hover:shadow-sm cursor-pointer group"
          >
            <ShieldCheck className="w-4 h-4 text-purple-600 mb-1.5 group-hover:scale-110 transition-transform" />
            <div className="text-xs font-bold text-slate-900">অভিযোগ ও অডিট</div>
            <div className="text-[10px] text-slate-500">ভুয়া বিজ্ঞপ্তি যাচাই</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('candidate-directory')}
            className="p-3 bg-white hover:bg-teal-50/50 border border-slate-200 rounded-xl text-left transition-all shadow-2xs hover:shadow-sm cursor-pointer group"
          >
            <Award className="w-4 h-4 text-teal-600 mb-1.5 group-hover:scale-110 transition-transform" />
            <div className="text-xs font-bold text-slate-900">সার্টিফিকেট অডিট</div>
            <div className="text-[10px] text-slate-500">প্রার্থীর সনদপত্র যাচাই</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('deadline-alert-manager')}
            className="p-3 bg-white hover:bg-rose-50/50 border border-slate-200 rounded-xl text-left transition-all shadow-2xs hover:shadow-sm cursor-pointer group"
          >
            <Clock className="w-4 h-4 text-rose-600 mb-1.5 group-hover:scale-110 transition-transform" />
            <div className="text-xs font-bold text-slate-900">ডেডলাইন অ্যালার্ট</div>
            <div className="text-[10px] text-slate-500">সময়সীমা ট্র্যাকিং</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('platform-operations')}
            className="p-3 bg-white hover:bg-indigo-50/50 border border-slate-200 rounded-xl text-left transition-all shadow-2xs hover:shadow-sm cursor-pointer group"
          >
            <Activity className="w-4 h-4 text-indigo-600 mb-1.5 group-hover:scale-110 transition-transform" />
            <div className="text-xs font-bold text-slate-900">পরিচালন ব্যয়</div>
            <div className="text-[10px] text-slate-500">বাজেট ও সার্ভার খরচ</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('system-health')}
            className="p-3 bg-white hover:bg-emerald-50/50 border border-slate-200 rounded-xl text-left transition-all shadow-2xs hover:shadow-sm cursor-pointer group"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600 mb-1.5 group-hover:scale-110 transition-transform" />
            <div className="text-xs font-bold text-slate-900">সিস্টেম ডায়াগনস্টিক</div>
            <div className="text-[10px] text-slate-500">হেলথ চেক</div>
          </button>
        </div>
      </div>

      {/* 4. Cross-Platform Live Activity Stream & Governance Health Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Live Activity Stream */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-700" />
              <h2 className="font-black text-sm text-slate-900">প্ল্যাটফর্ম সার্বজনীন লাইভ অ্যাক্টিভিটি স্ট্রিম</h2>
            </div>
            <span className="text-[11px] font-bold text-slate-500">সর্বশেষ {toBnNumber(activityStream.length)} টি ইভেন্ট</span>
          </div>

          {isLoading && activityStream.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400 font-medium flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
              <span>লাইভ অ্যাক্টিভিটি স্ট্রিম সিঙ্ক হচ্ছে...</span>
            </div>
          ) : activityStream.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 font-medium">
              কোনো সাম্প্রতিক অ্যাক্টিভিটি নেই।
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
              {activityStream.map((event) => (
                <div key={event.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-xs">
                        {event.actor || 'সিস্টেম'}
                      </span>
                      {event.role && (
                        <span className="text-[10px] font-semibold text-slate-500">({event.role})</span>
                      )}
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {event.action || 'EVENT'}
                      </span>
                      {event.target && (
                        <span className="text-[10px] font-mono text-slate-500 break-all">[{event.target}]</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {event.timestamp ? formatSafeDateBn(event.timestamp, true, '—') : '—'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Governance Health Summary (aligned with backend report) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <h2 className="font-black text-sm text-slate-900">গভর্নেন্স হেলথ সারাংশ</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('system-health')}
              className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              বিস্তারিত →
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            {healthReport ? (
              <>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                  <span className="font-bold text-slate-700">সামগ্রিক অবস্থা</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isHealthy
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {isHealthy ? 'স্বাভাবিক' : 'সতর্কতা'}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                  <span className="font-bold text-slate-700">আপটাইম</span>
                  <span className="font-black text-slate-900">
                    {toBnNumber(healthReport.uptimePercentage ?? 0)}%
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                  <span className="font-bold text-slate-700">কমপ্লায়েন্স স্কোর</span>
                  <span className="font-black text-purple-700">
                    {toBnNumber(healthReport.complianceScore ?? metrics?.complianceScore ?? 0)}%
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                  <span className="font-bold text-slate-700">পেন্ডিং অডিট</span>
                  <span className="font-black text-amber-700">
                    {toBnNumber(healthReport.pendingAudits ?? metrics?.pendingAudits ?? 0)}টি
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 pt-1">
                  সর্বশেষ যাচাই: {healthReport.checkedAt ? formatSafeDateBn(healthReport.checkedAt, true, '—') : '—'}
                </div>
              </>
            ) : isLoading ? (
              <div className="text-center py-6 text-xs text-slate-400">
                হেলথ স্ট্যাটাস লোড হচ্ছে...
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-slate-500">
                হেলথ রিপোর্ট পাওয়া যায়নি।
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
