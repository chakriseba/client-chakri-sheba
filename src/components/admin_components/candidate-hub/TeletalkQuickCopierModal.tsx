'use client';

import React, { useEffect } from 'react';
import { Copy, X, Lightbulb, Check } from 'lucide-react';

export interface TeletalkQuickCopierModalProps {
  candidate: any;
  currentCandidate: any;
  copiedField: string | null;
  onCopy: (val: string, label: string) => void;
  onClose: () => void;
}

/**
 * Teletalk 1-Click Form-Fill Console modal for copying candidate fields to clipboard.
 */
export default function TeletalkQuickCopierModal({
  candidate,
  currentCandidate,
  copiedField,
  onCopy,
  onClose,
}: TeletalkQuickCopierModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const src = currentCandidate || candidate || {};
  const fallback = candidate || {};
  const pick = (...vals: any[]) => {
    for (const v of vals) {
      if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return '';
  };

  const rawEdus =
    (Array.isArray(currentCandidate?.education) && currentCandidate.education.length > 0
      ? currentCandidate.education
      : Array.isArray(currentCandidate?.educations) && currentCandidate.educations.length > 0
      ? currentCandidate.educations
      : Array.isArray(candidate?.education) && candidate.education.length > 0
      ? candidate.education
      : Array.isArray(candidate?.educations)
      ? candidate.educations
      : []) as any[];
  const getEduText = (e: any) =>
    `${e?.level || ''} ${e?.exam || ''} ${e?.examTitle || ''} ${e?.degree || ''}`.toLowerCase();
  const ssc = rawEdus.find((e) => /\bssc\b|মাধ্যমিক|দাখিল|dakhil/.test(getEduText(e)) && !/hsc|উচ্চ/.test(getEduText(e)));
  const hsc = rawEdus.find((e) => /\bhsc\b|উচ্চ মাধ্যমিক|আলিম|alim/.test(getEduText(e)));
  const grad = rawEdus.find((e) =>
    /honour|graduation|graduate|bachelor|degree|bsc|b\.sc|bba|b\.ba|bss|b\.ss|\bbcom\b|b\.com|বি\.কম|b\.ed|\bbed\b|mbbs|llb|ll\.b|\bba\b|b\.a|স্নাতক|অনার্স|ডিগ্রি/.test(
      getEduText(e)
    ),
  );
  const masters = rawEdus.find((e) =>
    /master|msc|m\.sc|mba|m\.ba|\bma\b|m\.a|মাস্টার্স|স্নাতকোত্তর|কামিল/.test(getEduText(e)),
  );
  const highestEdu = masters || grad || hsc || ssc || rawEdus[0];

  const personalFields = [
    { label: 'APPLICANT NAME', val: pick(src.name, fallback.name, src.nameBn, fallback.nameBn).toUpperCase() },
    { label: 'FATHER NAME', val: pick(src.fatherName, src.biodata?.fatherName, fallback.fatherName, fallback.biodata?.fatherName).toUpperCase() },
    { label: 'MOTHER NAME', val: pick(src.motherName, src.biodata?.motherName, fallback.motherName, fallback.biodata?.motherName).toUpperCase() },
    { label: 'DATE OF BIRTH', val: pick(src.dob, src.biodata?.dob, fallback.dob, fallback.biodata?.dob) },
    { label: 'GENDER', val: pick(src.gender, fallback.gender).toUpperCase() },
    { label: 'NATIONALITY', val: pick(src.nationality, fallback.nationality).toUpperCase() },
    { label: 'RELIGION', val: pick(src.religion, fallback.religion).toUpperCase() },
    { label: 'NID NUMBER', val: pick(src.nid, src.biodata?.nid, fallback.nid, fallback.biodata?.nid) },
    { label: 'MOBILE NUMBER', val: pick(src.phone, fallback.phone) },
  ];

  const srcPresent = src.presentAddressDetails || fallback.presentAddressDetails || {};
  const srcPerm = src.permanentAddressDetails || fallback.permanentAddressDetails || {};

  const addressFields = [
    { label: 'CARE OF', val: pick(srcPresent.careOf, src.fatherName, fallback.fatherName, src.name, fallback.name).toUpperCase() },
    { label: 'VILLAGE / ROAD', val: pick(srcPresent.villageRoad, src.address, fallback.address).toUpperCase() },
    { label: 'DISTRICT', val: pick(srcPresent.district, src.district, fallback.district).toUpperCase() },
    {
      label: 'THANA / UPAZILA',
      val: pick(
        srcPresent.upazilaThana,
        srcPresent.upazila,
        srcPresent.thana,
        src.upazila,
        fallback.upazila,
      ).toUpperCase(),
    },
    { label: 'POST CODE', val: pick(srcPresent.postCode, src.postCode, fallback.postCode) },
    { label: 'PERMANENT ADDR', val: pick(src.permanentAddress, srcPerm.villageRoad, fallback.permanentAddress, src.address, fallback.address).toUpperCase() },
  ];

  const eduFields = [
    { label: 'SSC ROLL', val: pick(ssc?.roll, ssc?.rollNumber, src.sscRoll) },
    { label: 'SSC REG', val: pick(ssc?.registration, ssc?.reg, ssc?.regNumber, ssc?.registrationNumber, src.regNo) },
    { label: 'SSC GPA', val: pick(ssc?.result, ssc?.gpa, ssc?.gpaCgpa) },
    { label: 'HSC ROLL', val: pick(hsc?.roll, hsc?.rollNumber, src.hscRoll) },
    { label: 'HSC REG', val: pick(hsc?.registration, hsc?.reg, hsc?.regNumber, hsc?.registrationNumber, src.regNo) },
    { label: 'HSC GPA', val: pick(hsc?.result, hsc?.gpa, hsc?.gpaCgpa) },
    { label: 'HONOURS CGPA', val: pick(grad?.result, grad?.cgpa, grad?.gpaCgpa, masters?.result, masters?.cgpa) },
    { label: 'PASSING YEAR', val: pick(highestEdu?.passingYear, highestEdu?.year) },
  ];

  const renderCopyButton = (f: { label: string; val: string }, key: string) => {
    const hasValue = Boolean(f.val);
    return (
      <button
        key={key}
        type="button"
        disabled={!hasValue}
        onClick={() => hasValue && onCopy(f.val, f.label)}
        className={`p-2 rounded-xl text-left transition-all ${
          hasValue
            ? 'bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 cursor-pointer'
            : 'bg-slate-50/50 border border-dashed border-slate-200 cursor-not-allowed opacity-60'
        }`}
      >
        <span className="text-[10px] text-slate-400 block font-mono">{f.label}</span>
        <span className="font-bold text-slate-900 font-mono text-[11px] truncate block">
          {hasValue ? f.val : 'উপলব্ধ নয়'}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto animate-scaleUp"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
              <Copy className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-black text-sm text-slate-900">টেলিটক ১-ক্লিক ফর্ম-ফিল কনসোল</h3>
              <p className="text-[11px] text-slate-500">
                প্রার্থী: {pick(src.name, fallback.name, '—')} ({pick(src.phone, fallback.phone, '—')})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-600 bg-emerald-50 p-3 rounded-xl border border-emerald-200 flex items-start gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <span><span className="font-bold text-emerald-900">টিপস:</span> টেলিটক সরকারি পোর্টালে ফর্ম পূরণের সময় নিচের যেকোনো বাটনে ক্লিক করলেই সেই মানটি ক্লিপবোর্ডে কপি হয়ে যাবে। ফাঁকা ফিল্ডগুলো কখনো অনুমান করে পূরণ করা হয় না।</span>
        </p>

        <div className="space-y-4 text-xs">
          {/* Personal Fields */}
          <div className="space-y-2">
            <span className="font-bold text-slate-700 block">ব্যক্তিগত তথ্য (English Standard):</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {personalFields.map((f) => renderCopyButton(f, f.label))}
            </div>
          </div>

          {/* Address Fields */}
          <div className="space-y-2">
            <span className="font-bold text-slate-700 block">ঠিকানা সংক্রান্ত (Address Fields):</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {addressFields.map((f) => renderCopyButton(f, f.label))}
            </div>
          </div>

          {/* Education Fields - 100% REAL CANDIDATE DATA */}
          <div className="space-y-2">
            <span className="font-bold text-slate-700 block">শিক্ষাগত রোল ও রেজাল্ট:</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {eduFields.map((f) => renderCopyButton(f, f.label))}
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-between items-center border-t border-slate-100">
          {copiedField && (
            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> {copiedField} ক্লিপবোর্ডে কপি করা হয়েছে!
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold ml-auto cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
