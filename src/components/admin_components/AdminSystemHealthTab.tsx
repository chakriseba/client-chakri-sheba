'use client';

import React from 'react';
import { Activity, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { toBanglaNumber } from '@/lib/utils';

export interface DiagnosticResult {
  timestamp: string;
  avgLatency: number;
  passed: number;
  total: number;
  dbCounts: { candidates: number; applications: number; jobs: number; sources: number };
  checks: { name: string; url: string; latency: number; status: 'ok' | 'error'; note: string }[];
}

export interface AdminSystemHealthTabProps {
  isRunningDiagnostics: boolean;
  diagnosticResult: DiagnosticResult | null;
  onRunLiveDiagnostics: () => void;
}

/**
 * System health & live API diagnostic report tab for the admin console.
 */
export default function AdminSystemHealthTab({
  isRunningDiagnostics,
  diagnosticResult,
  onRunLiveDiagnostics,
}: AdminSystemHealthTabProps) {
  const failedChecks = diagnosticResult?.checks.filter((c) => c.status === 'error') ?? [];
  const hasErrors = failedChecks.length > 0;
  const allPassed = Boolean(diagnosticResult && diagnosticResult.total > 0 && diagnosticResult.passed === diagnosticResult.total && !hasErrors);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-6">
      {/* Header with Live Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="font-black text-base sm:text-lg text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-700" />
            <span>সিস্টেম হেলথ ও ডায়াগনস্টিক রিপোর্ট</span>
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            সার্ভার লেটেন্সি, ডাটাবেজ ফাইল অখণ্ডতা ও লাইভ এপিআই নেটওয়ার্ক ডায়াগনস্টিক
          </p>
        </div>

        <button
          type="button"
          onClick={onRunLiveDiagnostics}
          disabled={isRunningDiagnostics}
          className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${isRunningDiagnostics ? 'animate-spin' : ''}`} />
          <span>{isRunningDiagnostics ? 'ডায়াগনস্টিক চলছে...' : 'লাইভ ডায়াগনস্টিক টেস্ট চালান'}</span>
        </button>
      </div>

      {/* 3 Core Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">প্রাইমারি ডাটাবেস</span>
            <span className={`w-2 h-2 rounded-full ${hasErrors ? 'bg-amber-500' : diagnosticResult ? 'bg-emerald-500' : 'bg-slate-400'}`} />
          </div>
          <div className="text-lg font-black text-emerald-700">PostgreSQL (Prisma)</div>
          <p className="text-[11px] text-slate-600">
            {diagnosticResult
              ? `সর্বশেষ পরীক্ষায় ${toBanglaNumber(diagnosticResult.dbCounts.candidates)} প্রার্থী ও ${toBanglaNumber(diagnosticResult.dbCounts.jobs)} সার্কুলার পাওয়া গেছে।`
              : 'লাইভ ডায়াগনস্টিক চালিয়ে সংযোগ যাচাই করুন।'}
          </p>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">রানটাইম আর্কিটেকচার</span>
            <span className="w-2 h-2 rounded-full bg-blue-500" />
          </div>
          <div className="text-lg font-black text-slate-900">Next.js App Router</div>
          <p className="text-[11px] text-slate-600">ক্লায়েন্ট ও প্রক্সিড API রাউট কনফিগারেশন।</p>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">নিরাপত্তা ও অথেন্টিকেশন</span>
            <span className="w-2 h-2 rounded-full bg-blue-500" />
          </div>
          <div className="text-lg font-black text-emerald-700">HttpOnly Cookie JWT</div>
          <p className="text-[11px] text-slate-600">অ্যাডমিন ও প্রার্থী সেশন কুকি আইসোলেশন ও অটো-রিফ্রেশ।</p>
        </div>
      </div>

      {/* Live Test Results Card (Displayed immediately after running test) */}
      {diagnosticResult && (
        <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-black text-slate-900">
                লাইভ টেস্ট ফলাফল (পরীক্ষা সময়: {diagnosticResult.timestamp})
              </span>
            </div>
            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-full">
              {toBanglaNumber(diagnosticResult.passed)}/{toBanglaNumber(diagnosticResult.total)} সফল
            </span>
          </div>

          {/* 4 Summary Metric Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-xs text-slate-500 font-bold">গড় রেসপন্স টাইম</div>
              <div className="text-lg font-black text-emerald-700 mt-0.5">{toBanglaNumber(diagnosticResult.avgLatency)} ms</div>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-xs text-slate-500 font-bold">সক্রিয় প্রার্থী রেকর্ড</div>
              <div className="text-lg font-black text-blue-700 mt-0.5">{toBanglaNumber(diagnosticResult.dbCounts.candidates)} জন</div>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-xs text-slate-500 font-bold">সক্রিয় চাকরির আবেদন</div>
              <div className="text-lg font-black text-purple-700 mt-0.5">{toBanglaNumber(diagnosticResult.dbCounts.applications)} টি</div>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="text-xs text-slate-500 font-bold">লাইভ সার্কুলার ও সোর্স</div>
              <div className="text-lg font-black text-amber-700 mt-0.5">{toBanglaNumber(diagnosticResult.dbCounts.jobs + diagnosticResult.dbCounts.sources)} টি</div>
            </div>
          </div>

          {/* Endpoint-by-endpoint Checklist */}
          <div className="space-y-2 pt-1">
            <div className="text-xs font-bold text-slate-700 mb-1">পরীক্ষিত এপিআই এন্ডপয়েন্ট ও লেটেন্সি বিবরণী:</div>
            <div className="divide-y divide-slate-200/70 bg-white rounded-xl border border-slate-200/80 overflow-hidden text-xs">
              {diagnosticResult.checks.map((chk, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50/50">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {chk.status === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <div className="truncate">
                      <span className="font-bold text-slate-800">{chk.name}</span>
                      <span className="text-[11px] font-mono text-slate-400 ml-2 hidden sm:inline">({chk.url})</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono text-[11px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                      {chk.latency} ms
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      chk.status === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                    }`}>
                      {chk.status === 'ok' ? 'সফল' : 'ব্যর্থ'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Status Banner */}
      {hasErrors ? (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">ডায়াগনস্টিক ত্রুটি পাওয়া গেছে:</span>{' '}
            {toBanglaNumber(failedChecks.length)}টি এন্ডপয়েন্ট পরীক্ষায় ব্যর্থ হয়েছে ({failedChecks.map((c) => c.name).join(', ')})। অনুগ্রহ করে উপরের তালিকা ও সার্ভার লগ পরীক্ষা করুন।
          </div>
        </div>
      ) : allPassed ? (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">সকল পরীক্ষিত এন্ডপয়েন্ট সফল:</span> সর্বশেষ লাইভ ডায়াগনস্টিকে {toBanglaNumber(diagnosticResult!.passed)}/{toBanglaNumber(diagnosticResult!.total)}টি এপিআই চেক সফল হয়েছে।
          </div>
        </div>
      ) : (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">লাইভ পরীক্ষা এখনো চালানো হয়নি:</span> বর্তমান এপিআই ও ডাটাবেস অবস্থা যাচাই করতে উপরের &ldquo;লাইভ ডায়াগনস্টিক টেস্ট চালান&rdquo; বাটনে ক্লিক করুন।
          </div>
        </div>
      )}
    </div>
  );
}
