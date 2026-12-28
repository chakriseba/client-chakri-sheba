'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Mail,
  Search,
  Save,
  RotateCcw,
  Send,
  Code2,
  Eye,
  Copy,
  Check,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Monitor,
  Smartphone,
  Info,
  X,
} from 'lucide-react';
import { fetchAdmin } from '@/lib/axios';
import { showConfirm } from '@/lib/sweetalert';
import { toBanglaNumber } from '@/lib/utils';

export interface EmailTemplatePlaceholder {
  token: string;
  label: string;
  sample: string;
}

export interface EmailTemplateRecord {
  key: string;
  name: string;
  description: string;
  subject: string;
  html: string;
  enabled: boolean;
  placeholders: EmailTemplatePlaceholder[];
  isCustomized?: boolean;
  defaultSubject?: string;
  defaultHtml?: string;
  updatedAt?: string;
  category?: 'auth' | 'alerts' | 'applications' | 'system' | string;
}

interface DraftState {
  subject: string;
  html: string;
  enabled: boolean;
}

interface FeedbackBanner {
  type: 'success' | 'error' | 'info';
  text: string;
}

const getTokenKey = (raw: string): string =>
  String(raw || '').trim().replace(/^\{\{|\}\}$/g, '').trim();

const formatToken = (raw: string): string => {
  const key = getTokenKey(raw);
  return key ? `{{${key}}}` : '';
};

const escapeHtml = (value: string): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const TRUSTED_RAW_HTML_KEYS = new Set([
  'extraHtml',
  'detailsHtml',
  'actionButtonHtml',
  'positionsHtml',
  'refundHtml',
  'rollHtml',
]);

const CATEGORY_LABELS: Record<string, string> = {
  auth: 'ওটিপি ও নিরাপত্তা',
  alerts: 'জব অ্যালার্ট',
  applications: 'আবেদন ও অ্যাডমিট',
  system: 'সিস্টেম ও ব্রডকাস্ট',
};

const applyPlaceholders = (
  source: string,
  placeholders: EmailTemplatePlaceholder[],
  isHtmlBody: boolean
): string => {
  const sampleMap: Record<string, string> = {};
  for (const ph of placeholders || []) {
    const key = getTokenKey(ph.token);
    if (key) sampleMap[key] = String(ph.sample ?? '');
  }

  return source.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (match, rawKey: string) => {
    if (!(rawKey in sampleMap)) return match;
    const val = sampleMap[rawKey];
    if (!isHtmlBody) return val;
    if (TRUSTED_RAW_HTML_KEYS.has(rawKey)) return val;
    return escapeHtml(val);
  });
};

const getTemplateGroup = (tpl: EmailTemplateRecord): string => {
  if (tpl.category && tpl.category.trim()) {
    const key = tpl.category.trim().toLowerCase();
    return CATEGORY_LABELS[key] || tpl.category.trim();
  }
  const k = tpl.key.toLowerCase();
  if (k.startsWith('otp_')) return 'ওটিপি ও নিরাপত্তা';
  if (k.includes('alert') || k.includes('match')) return 'জব অ্যালার্ট';
  if (k.includes('application') || k.includes('admit')) return 'আবেদন ও অ্যাডমিট';
  return 'সিস্টেম ও ব্রডকাস্ট';
};

export default function EmailTemplatesManager() {
  const [templates, setTemplates] = useState<EmailTemplateRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selectedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    selectedKeyRef.current = selectedKey;
  }, [selectedKey]);
  const [draft, setDraft] = useState<DraftState>({ subject: '', html: '', enabled: true });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all');

  const [editorMode, setEditorMode] = useState<'code' | 'preview'>('code');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [isSendingTest, setIsSendingTest] = useState<boolean>(false);
  const [testEmail, setTestEmail] = useState<string>('');

  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeFieldRef = useRef<'subject' | 'html'>('html');
  const subjectInputRef = useRef<HTMLInputElement>(null);
  const htmlTextareaRef = useRef<HTMLTextAreaElement>(null);

  const showFeedback = useCallback((type: FeedbackBanner['type'], text: string) => {
    setFeedback({ type, text });
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const syncDraftFromTemplate = useCallback((tpl: EmailTemplateRecord) => {
    setDraft({
      subject: tpl.subject || '',
      html: tpl.html || '',
      enabled: tpl.enabled !== false,
    });
  }, []);

  const fetchTemplates = useCallback(
    async (keepSelection = true) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetchAdmin('/api/admin/email-templates', {
          method: 'GET',
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false) {
          throw new Error(data.error || data.message || 'ইমেইল টেমপ্লেট তালিকা লোড করা যায়নি।');
        }
        const list: EmailTemplateRecord[] = Array.isArray(data.templates)
          ? data.templates
          : Array.isArray(data.data)
            ? data.data
            : [];
        setTemplates(list);

        if (list.length > 0) {
          const prev = selectedKeyRef.current;
          const target =
            keepSelection && prev ? list.find((t) => t.key === prev) || list[0] : list[0];
          selectedKeyRef.current = target.key;
          setSelectedKey(target.key);
          syncDraftFromTemplate(target);
        } else {
          selectedKeyRef.current = null;
          setSelectedKey(null);
        }
      } catch (err: any) {
        setLoadError(err?.message || 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
      } finally {
        setLoading(false);
      }
    },
    [syncDraftFromTemplate]
  );

  useEffect(() => {
    fetchTemplates(false);
  }, [fetchTemplates]);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.key === selectedKey) || null,
    [templates, selectedKey]
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!selectedTemplate) return false;
    return (
      draft.subject !== (selectedTemplate.subject || '') ||
      draft.html !== (selectedTemplate.html || '') ||
      draft.enabled !== (selectedTemplate.enabled !== false)
    );
  }, [draft, selectedTemplate]);

  const counts = useMemo(() => {
    const enabled = templates.filter((t) => t.enabled !== false).length;
    return {
      total: templates.length,
      enabled,
      disabled: templates.length - enabled,
    };
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((t) => {
      if (statusFilter === 'enabled' && t.enabled === false) return false;
      if (statusFilter === 'disabled' && t.enabled !== false) return false;
      if (!q) return true;
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.key || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q)
      );
    });
  }, [templates, searchQuery, statusFilter]);

  const groupedTemplates = useMemo(() => {
    const map = new Map<string, EmailTemplateRecord[]>();
    for (const tpl of filteredTemplates) {
      const grp = getTemplateGroup(tpl);
      if (!map.has(grp)) map.set(grp, []);
      map.get(grp)!.push(tpl);
    }
    return Array.from(map.entries());
  }, [filteredTemplates]);

  const handleSelectTemplate = async (tpl: EmailTemplateRecord) => {
    if (tpl.key === selectedKey) return;
    if (hasUnsavedChanges) {
      const proceed = await showConfirm(
        'আপনার অসংরক্ষিত পরিবর্তন রয়েছে। সংরক্ষণ না করে অন্য টেমপ্লেটে যেতে চান?'
      );
      if (!proceed) return;
    }
    setSelectedKey(tpl.key);
    syncDraftFromTemplate(tpl);
    setFeedback(null);
  };

  const handleInsertPlaceholder = async (rawToken: string) => {
    const token = formatToken(rawToken);
    if (!token) return;

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(token);
      }
      setCopiedToken(token);
      setTimeout(() => setCopiedToken((prev) => (prev === token ? null : prev)), 1500);
    } catch {
      // Clipboard API may be unavailable; insertion still works
    }

    const field = activeFieldRef.current;
    if (field === 'subject' && subjectInputRef.current) {
      const el = subjectInputRef.current;
      const start = el.selectionStart ?? draft.subject.length;
      const end = el.selectionEnd ?? draft.subject.length;
      const next = draft.subject.slice(0, start) + token + draft.subject.slice(end);
      setDraft((prev) => ({ ...prev, subject: next }));
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + token.length;
        el.setSelectionRange(pos, pos);
      });
      showFeedback('info', `${token} সাবজেক্টে যুক্ত ও কপি হয়েছে।`);
      return;
    }

    if (editorMode === 'preview') {
      setEditorMode('code');
      setDraft((prev) => ({ ...prev, html: prev.html + token }));
      showFeedback('info', `${token} HTML এডিটরে যুক্ত ও কপি হয়েছে।`);
      return;
    }

    const el = htmlTextareaRef.current;
    if (el) {
      const start = el.selectionStart ?? draft.html.length;
      const end = el.selectionEnd ?? draft.html.length;
      const next = draft.html.slice(0, start) + token + draft.html.slice(end);
      setDraft((prev) => ({ ...prev, html: next }));
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + token.length;
        el.setSelectionRange(pos, pos);
      });
      showFeedback('info', `${token} HTML এডিটরে যুক্ত ও কপি হয়েছে।`);
    } else {
      setDraft((prev) => ({ ...prev, html: prev.html + token }));
      showFeedback('info', `${token} কপি ও যুক্ত হয়েছে।`);
    }
  };

  const handleSave = async () => {
    if (!selectedTemplate) return;
    if (!draft.subject.trim()) {
      showFeedback('error', 'ইমেইলের বিষয় / সাবজেক্ট খালি রাখা যাবে না।');
      return;
    }
    if (!draft.html.trim()) {
      showFeedback('error', 'ইমেইলের HTML বডি খালি রাখা যাবে না।');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetchAdmin(
        `/api/admin/email-templates/${encodeURIComponent(selectedTemplate.key)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            subject: draft.subject,
            html: draft.html,
            enabled: draft.enabled,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.message || 'টেমপ্লেট সংরক্ষণ ব্যর্থ হয়েছে।');
      }

      if (Array.isArray(data.templates)) {
        setTemplates(data.templates);
        const updated = data.templates.find(
          (t: EmailTemplateRecord) => t.key === selectedTemplate.key
        );
        if (updated) syncDraftFromTemplate(updated);
      } else if (data.template) {
        setTemplates((prev) =>
          prev.map((t) => (t.key === selectedTemplate.key ? data.template : t))
        );
        syncDraftFromTemplate(data.template);
      } else {
        const patched: EmailTemplateRecord = {
          ...selectedTemplate,
          subject: draft.subject,
          html: draft.html,
          enabled: draft.enabled,
          isCustomized: true,
        };
        setTemplates((prev) =>
          prev.map((t) => (t.key === selectedTemplate.key ? patched : t))
        );
        syncDraftFromTemplate(patched);
      }

      showFeedback('success', 'ইমেইল টেমপ্লেট সফলভাবে সংরক্ষণ করা হয়েছে!');
    } catch (err: any) {
      showFeedback('error', err?.message || 'টেমপ্লেট সংরক্ষণ করতে সমস্যা হয়েছে।');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!selectedTemplate) return;
    const confirmed = await showConfirm(
      `"${selectedTemplate.name}" টেমপ্লেটটি ডিফল্ট অবস্থায় ফিরিয়ে আনতে চান? বর্তমান কাস্টম ডিজাইন মুছে যাবে।`
    );
    if (!confirmed) return;

    setIsResetting(true);
    try {
      const res = await fetchAdmin(
        `/api/admin/email-templates/${encodeURIComponent(selectedTemplate.key)}/reset`,
        {
          method: 'POST',
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.message || 'ডিফল্টে রিসেট করা যায়নি।');
      }

      if (Array.isArray(data.templates)) {
        setTemplates(data.templates);
        const resetTpl = data.templates.find(
          (t: EmailTemplateRecord) => t.key === selectedTemplate.key
        );
        if (resetTpl) syncDraftFromTemplate(resetTpl);
      } else if (data.template) {
        setTemplates((prev) =>
          prev.map((t) => (t.key === selectedTemplate.key ? data.template : t))
        );
        syncDraftFromTemplate(data.template);
      } else {
        await fetchTemplates(true);
      }

      showFeedback('success', 'টেমপ্লেটটি সফলভাবে ডিফল্ট অবস্থায় রিসেট করা হয়েছে।');
    } catch (err: any) {
      showFeedback('error', err?.message || 'ডিফল্টে রিসেট করতে সমস্যা হয়েছে।');
    } finally {
      setIsResetting(false);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;

    const to = testEmail.trim();
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      showFeedback('error', 'অনুগ্রহ করে একটি সঠিক টেস্ট ইমেইল ঠিকানা লিখুন।');
      return;
    }

    setIsSendingTest(true);
    try {
      const res = await fetchAdmin(
        `/api/admin/email-templates/${encodeURIComponent(selectedTemplate.key)}/test`,
        {
          method: 'POST',
          body: JSON.stringify({
            to,
            subject: draft.subject,
            html: draft.html,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.message || 'টেস্ট ইমেইল পাঠানো যায়নি।');
      }
      showFeedback('success', data.message || `${to} ঠিকানায় টেস্ট ইমেইল পাঠানো হয়েছে!`);
    } catch (err: any) {
      showFeedback('error', err?.message || 'টেস্ট ইমেইল পাঠাতে ত্রুটি হয়েছে।');
    } finally {
      setIsSendingTest(false);
    }
  };

  const previewSubject = useMemo(() => {
    if (!selectedTemplate) return '';
    return applyPlaceholders(draft.subject, selectedTemplate.placeholders || [], false);
  }, [draft.subject, selectedTemplate]);

  const previewSrcDoc = useMemo(() => {
    if (!selectedTemplate) return '';
    const rendered = applyPlaceholders(draft.html, selectedTemplate.placeholders || [], true);
    if (/<html[\s>]/i.test(rendered)) {
      return rendered;
    }
    return `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  body { margin: 0; padding: 16px; background: #f8fafc; font-family: 'Hind Siliguri', 'Noto Sans Bengali', Arial, sans-serif; color: #0f172a; }
</style>
</head>
<body>${rendered}</body>
</html>`;
  }, [draft.html, selectedTemplate]);

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">ইমেইল টেমপ্লেট ম্যানেজার</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              সকল সিস্টেম, ওটিপি, জব অ্যালার্ট ও আবেদনের ইমেইলের বিষয়, ডিজাইন ও অবস্থা এখান থেকে সম্পাদনা করুন।
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
            মোট: {toBanglaNumber(counts.total)}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
            সক্রিয়: {toBanglaNumber(counts.enabled)}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
            বন্ধ: {toBanglaNumber(counts.disabled)}
          </span>
          <button
            type="button"
            onClick={() => fetchTemplates(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs font-bold shadow-2xs transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-sky-50 border-sky-200 text-sky-800'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            ) : (
              <Info className="w-4 h-4 shrink-0 text-sky-600" />
            )}
            <span className="truncate sm:whitespace-normal">{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-md hover:bg-black/5 cursor-pointer shrink-0"
            aria-label="বার্তা বন্ধ করুন"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center space-y-3">
          <RefreshCw className="w-6 h-6 text-emerald-600 animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500">ইমেইল টেমপ্লেটসমূহ লোড হচ্ছে...</p>
        </div>
      ) : loadError ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm font-bold text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={() => fetchTemplates(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT PANEL: Searchable Template List */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col lg:sticky lg:top-4">
            <div className="p-3.5 border-b border-slate-100 space-y-2.5 bg-slate-50/70">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="টেমপ্লেট খুঁজুন (নাম, key, বিষয়)..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 text-slate-800 placeholder:text-slate-400"
                />
              </div>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `সব (${toBanglaNumber(counts.total)})` },
                    { id: 'enabled', label: `সক্রিয় (${toBanglaNumber(counts.enabled)})` },
                    { id: 'disabled', label: `বন্ধ (${toBanglaNumber(counts.disabled)})` },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
                    className={`flex-1 px-2 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      statusFilter === opt.id
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[420px] lg:max-h-[calc(100vh-260px)] overflow-y-auto divide-y divide-slate-100">
              {groupedTemplates.length === 0 ? (
                <div className="p-8 text-center text-xs font-semibold text-slate-400">
                  কোনো টেমপ্লেট পাওয়া যায়নি।
                </div>
              ) : (
                groupedTemplates.map(([groupName, items]) => (
                  <div key={groupName}>
                    <div className="px-3.5 py-2 bg-slate-50/90 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-500">
                      {groupName} ({toBanglaNumber(items.length)})
                    </div>
                    <div className="divide-y divide-slate-100">
                      {items.map((tpl) => {
                        const isSelected = tpl.key === selectedKey;
                        const isEnabled = tpl.enabled !== false;
                        return (
                          <button
                            key={tpl.key}
                            type="button"
                            onClick={() => handleSelectTemplate(tpl)}
                            className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer border-l-4 ${
                              isSelected
                                ? 'bg-emerald-50/80 border-l-emerald-600'
                                : 'bg-white hover:bg-slate-50 border-l-transparent'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-xs font-black truncate ${
                                      isSelected ? 'text-emerald-900' : 'text-slate-800'
                                    }`}
                                  >
                                    {tpl.name}
                                  </span>
                                  {isSelected && hasUnsavedChanges && (
                                    <span
                                      className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                                      title="অসংরক্ষিত পরিবর্তন"
                                    />
                                  )}
                                </div>
                                <p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                                  {tpl.key}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  isEnabled
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {isEnabled ? 'সক্রিয়' : 'বন্ধ'}
                              </span>
                            </div>
                            {tpl.description && (
                              <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                                {tpl.description}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* RIGHT PANEL: Editor & Live Preview */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            {!selectedTemplate ? (
              <div className="p-12 text-center space-y-2">
                <Mail className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-500">
                  বাম পাশের তালিকা থেকে একটি ইমেইল টেমপ্লেট নির্বাচন করুন।
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {/* Editor Top Header */}
                <div className="p-4 sm:p-5 bg-slate-50/60 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-black text-slate-900">
                        {selectedTemplate.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 font-mono text-[10px] font-bold">
                        {selectedTemplate.key}
                      </span>
                      {selectedTemplate.isCustomized && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                          কাস্টমাইজড
                        </span>
                      )}
                      {hasUnsavedChanges && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                          অসংরক্ষিত পরিবর্তন
                        </span>
                      )}
                    </div>
                    {selectedTemplate.description && (
                      <p className="text-xs text-slate-500">{selectedTemplate.description}</p>
                    )}
                  </div>

                  {/* Enable / Disable Toggle */}
                  <div className="flex items-center gap-2.5 shrink-0 bg-white px-3 py-2 rounded-xl border border-slate-200">
                    <span
                      className={`text-xs font-bold ${
                        draft.enabled ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {draft.enabled ? 'সক্রিয়' : 'বন্ধ'}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draft.enabled}
                      aria-label="ইমেইল টেমপ্লেট সক্রিয় বা বন্ধ করুন"
                      onClick={() => setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                        draft.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          draft.enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {!draft.enabled && (
                  <div className="px-4 sm:px-5 py-2.5 bg-amber-50 border-b border-amber-100 flex items-center gap-2 text-xs font-semibold text-amber-800">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                    এই টেমপ্লেটটি বর্তমানে বন্ধ রয়েছে। সেভ করলে সিস্টেম এই ইমেইলটি পাঠানো স্থগিত রাখবে।
                  </div>
                )}

                {/* Subject Input + Placeholders */}
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="email-tpl-subject"
                      className="block text-xs font-black text-slate-700"
                    >
                      ইমেইলের বিষয় / সাবজেক্ট (Subject)
                    </label>
                    <input
                      id="email-tpl-subject"
                      ref={subjectInputRef}
                      type="text"
                      value={draft.subject}
                      onFocus={() => {
                        activeFieldRef.current = 'subject';
                      }}
                      onChange={(e) => setDraft((prev) => ({ ...prev, subject: e.target.value }))}
                      placeholder="ইমেইলের শিরোনাম লিখুন..."
                      className="w-full px-3.5 py-2.5 text-sm font-medium rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 text-slate-900"
                    />
                  </div>

                  {/* Clickable Placeholder Chips */}
                  {selectedTemplate.placeholders && selectedTemplate.placeholders.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        <span>ডাইনামিক প্লেসহোল্ডার (ক্লিক করলে সক্রিয় ঘরে যুক্ত ও কপি হবে)</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedTemplate.placeholders.map((ph) => {
                          const token = formatToken(ph.token);
                          const isCopied = copiedToken === token;
                          return (
                            <button
                              key={token}
                              type="button"
                              onClick={() => handleInsertPlaceholder(ph.token)}
                              title={`${ph.label} — নমুনা: ${ph.sample}`}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                                isCopied
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-emerald-50/70 border-emerald-200/80 text-emerald-800 hover:bg-emerald-100'
                              }`}
                            >
                              <code className="font-mono text-[11px]">{token}</code>
                              <span
                                className={`text-[10px] font-medium ${
                                  isCopied ? 'text-emerald-100' : 'text-emerald-700/80'
                                }`}
                              >
                                {ph.label}
                              </span>
                              {isCopied ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <Copy className="w-3 h-3 opacity-70" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Code Editor / Live Preview Toggle */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                        <button
                          type="button"
                          onClick={() => setEditorMode('code')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            editorMode === 'code'
                              ? 'bg-white text-emerald-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          HTML কোড এডিটর
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditorMode('preview')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            editorMode === 'preview'
                              ? 'bg-white text-emerald-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          লাইভ প্রিভিউ
                        </button>
                      </div>

                      {editorMode === 'preview' ? (
                        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200/80">
                          <button
                            type="button"
                            onClick={() => setPreviewDevice('desktop')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                              previewDevice === 'desktop'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <Monitor className="w-3.5 h-3.5" />
                            ডেস্কটপ
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewDevice('mobile')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                              previewDevice === 'mobile'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                            মোবাইল
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-400">
                          {toBanglaNumber(draft.html.length)} অক্ষর
                        </span>
                      )}
                    </div>

                    {editorMode === 'code' ? (
                      <textarea
                        ref={htmlTextareaRef}
                        value={draft.html}
                        onFocus={() => {
                          activeFieldRef.current = 'html';
                        }}
                        onChange={(e) => setDraft((prev) => ({ ...prev, html: e.target.value }))}
                        spellCheck={false}
                        rows={16}
                        placeholder="এখানে ইমেইলের HTML কোড লিখুন..."
                        className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-950 text-emerald-100 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 resize-y min-h-[320px]"
                      />
                    ) : (
                      <div className="rounded-xl border border-slate-200 bg-slate-100/80 overflow-hidden">
                        <div className="px-4 py-2.5 bg-white border-b border-slate-200 text-xs flex items-center gap-2">
                          <span className="font-bold text-slate-500 shrink-0">বিষয়:</span>
                          <span className="font-bold text-slate-900 truncate">
                            {previewSubject || '(বিষয় নির্ধারণ করা হয়নি)'}
                          </span>
                        </div>
                        <div className="p-3 sm:p-4 flex justify-center overflow-x-auto">
                          <iframe
                            title={`ইমেইল প্রিভিউ - ${selectedTemplate.name}`}
                            sandbox=""
                            srcDoc={previewSrcDoc}
                            className={`bg-white rounded-lg border border-slate-200 shadow-xs transition-all duration-200 ${
                              previewDevice === 'mobile' ? 'w-[375px]' : 'w-full'
                            } h-[460px]`}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Footer: Save / Reset */}
                <div className="px-4 sm:px-5 py-3.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isResetting || isSaving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                    {isResetting ? 'রিসেট হচ্ছে...' : 'ডিফল্টে রিসেট'}
                  </button>

                  <div className="flex items-center gap-2">
                    {hasUnsavedChanges && (
                      <button
                        type="button"
                        onClick={() => syncDraftFromTemplate(selectedTemplate)}
                        disabled={isSaving}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
                      >
                        বাতিল
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving || isResetting}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সেভ করুন'}
                    </button>
                  </div>
                </div>

                {/* Test Email Sender */}
                <form
                  onSubmit={handleSendTest}
                  className="p-4 sm:p-5 bg-white flex flex-col sm:flex-row sm:items-end gap-3"
                >
                  <div className="flex-1 space-y-1.5">
                    <label
                      htmlFor="email-tpl-test-input"
                      className="block text-xs font-black text-slate-700"
                    >
                      টেস্ট ইমেইল পাঠান (নমুনা ডেটাসহ বর্তমান ড্রাফট পাঠানো হবে)
                    </label>
                    <input
                      id="email-tpl-test-input"
                      type="email"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      placeholder="example@domain.com"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 text-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSendingTest}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className={`w-3.5 h-3.5 ${isSendingTest ? 'animate-pulse' : ''}`} />
                    {isSendingTest ? 'পাঠানো হচ্ছে...' : 'টেস্ট ইমেইল পাঠান'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
