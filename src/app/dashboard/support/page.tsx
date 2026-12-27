'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Headphones,
  Plus,
  Search,
  Copy,
  Check,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Send,
  X,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Inbox,
  ShieldCheck,
  Phone,
  Mail,
  ExternalLink,
  Calendar,
  Tag,
} from 'lucide-react';
import { CustomSelect } from '@/components/ui/Select';
import { storage } from '@/lib/store';
import { fetchWithAuth } from '@/lib/axios';
import {
  formatSafeDateBn,
  isValidBdPhone,
  normalizeBdPhone,
  toBanglaNumber,
} from '@/lib/utils';

type TicketCategory =
  | 'general'
  | 'application_help'
  | 'payment_issue'
  | 'technical_bug'
  | 'feedback';

interface SupportTicket {
  id: string;
  ticketId?: string;
  name?: string;
  phone?: string;
  email?: string;
  subject: string;
  category?: string;
  message?: string;
  status: string;
  replyNotes?: string | null;
  createdAt: string;
  updatedAt?: string;
}

type StatusFilter = 'all' | 'pending' | 'replied' | 'resolved';

const CATEGORY_OPTIONS: Array<{ value: TicketCategory; label: string }> = [
  { value: 'general', label: 'সাধারণ অনুসন্ধান ও তথ্য' },
  { value: 'application_help', label: 'টেলিটক ও সরাসরি আবেদন সমস্যা' },
  { value: 'payment_issue', label: 'বিকাশ/নগদ পেমেন্ট ও ওয়ালেট রিচার্জ' },
  { value: 'technical_bug', label: 'ছবি রিসাইজার বা ওয়েবসাইট কারিগরি ত্রুটি' },
  { value: 'feedback', label: 'পরামর্শ ও ফিডব্যাক' },
];

const getCategoryMeta = (cat?: string): { label: string; className: string } => {
  switch (cat) {
    case 'application_help':
      return {
        label: 'আবেদন সহায়তা',
        className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      };
    case 'payment_issue':
      return {
        label: 'পেমেন্ট ও ওয়ালেট',
        className: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    case 'technical_bug':
      return {
        label: 'কারিগরি ত্রুটি',
        className: 'bg-orange-50 text-orange-700 border-orange-200',
      };
    case 'feedback':
      return {
        label: 'পরামর্শ ও মতামত',
        className: 'bg-teal-50 text-teal-700 border-teal-200',
      };
    default:
      return {
        label: 'সাধারণ অনুসন্ধান',
        className: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
};

const normalizeStatusGroup = (raw?: string): 'pending' | 'replied' | 'resolved' => {
  const s = String(raw || '').toLowerCase();
  if (s === 'closed' || s === 'resolved') return 'resolved';
  if (s === 'replied') return 'replied';
  return 'pending';
};

const getStatusBadge = (raw?: string) => {
  const s = String(raw || 'unread').toLowerCase();
  switch (s) {
    case 'new':
    case 'unread':
    case 'read':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>অপেক্ষমাণ</span>
        </span>
      );
    case 'in_progress':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200 whitespace-nowrap">
          <RefreshCw className="w-3 h-3 text-sky-600" />
          <span>সমাধান চলমান</span>
        </span>
      );
    case 'replied':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>উত্তর পাওয়া গেছে</span>
        </span>
      );
    case 'closed':
    case 'resolved':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300 whitespace-nowrap">
          <ShieldCheck className="w-3 h-3 text-slate-600" />
          <span>সমাধানকৃত</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>পেন্ডিং</span>
        </span>
      );
  }
};

const getTicketCode = (t: SupportTicket): string => t.ticketId || t.id;

const normalizeTicket = (raw: any): SupportTicket => ({
  id: String(raw?.id || raw?.ticketId || ''),
  ticketId: raw?.ticketId || raw?.id || '',
  name: raw?.name,
  phone: raw?.phone,
  email: raw?.email,
  subject: String(raw?.subject || 'সাধারণ অনুসন্ধান'),
  category: raw?.category || 'general',
  message: raw?.message,
  status: String(raw?.status || 'unread'),
  replyNotes: raw?.replyNotes ?? null,
  createdAt: raw?.createdAt || new Date().toISOString(),
  updatedAt: raw?.updatedAt,
});

export default function DashboardSupportPage() {
  // User profile info for auto-load & form prefill
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Ticket list & UI state
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedMobileId, setExpandedMobileId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Preserve full details (like `message`) of tickets submitted in this session
  const createdDetailsRef = useRef<Record<string, Partial<SupportTicket>>>({});

  // Manual search bar state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchModeLabel, setSearchModeLabel] = useState<string | null>(null);

  // New ticket modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCategory, setFormCategory] = useState<TicketCategory>('general');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<{
    ticketId: string;
    msg: string;
  } | null>(null);
  const submitLockRef = useRef(false);

  const mergeWithLocalDetails = useCallback((list: SupportTicket[]): SupportTicket[] => {
    const map = createdDetailsRef.current;
    return list.map((t) => {
      const code = getTicketCode(t);
      const cached = map[code] || map[t.id];
      if (!cached) return t;
      return {
        ...t,
        message: t.message || cached.message,
        name: t.name || cached.name,
        phone: t.phone || cached.phone,
        email: t.email || cached.email,
      };
    });
  }, []);

  const fetchTicketsByPhone = useCallback(
    async (phoneValue: string, showSpinner = false) => {
      const normalized = normalizeBdPhone(phoneValue);
      if (!isValidBdPhone(normalized)) {
        setTickets([]);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (showSpinner) setIsRefreshing(true);
      else setIsLoading(true);
      setLoadError(null);

      try {
        const res = await fetchWithAuth(
          `/api/contact?phone=${encodeURIComponent(normalized)}`,
          { cache: 'no-store' }
        );
        const data = await res.json().catch(() => null);

        if (res.ok && data?.success) {
          const rawList = Array.isArray(data.messages)
            ? data.messages
            : Array.isArray(data.data)
              ? data.data
              : [];
          const normalizedList = mergeWithLocalDetails(rawList.map(normalizeTicket)).sort(
            (a, b) => (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0)
          );
          setTickets(normalizedList);
          setSearchModeLabel(null);
          setSearchError(null);
          setSelectedId((prev) => {
            if (prev && normalizedList.some((t) => getTicketCode(t) === prev)) return prev;
            return normalizedList[0] ? getTicketCode(normalizedList[0]) : null;
          });
        } else {
          setLoadError(data?.error || 'টিকেট তালিকা লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।');
        }
      } catch {
        setLoadError('নেটওয়ার্ক সমস্যার কারণে টিকেট তালিকা লোড করা যায়নি।');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [mergeWithLocalDetails]
  );

  // Load user profile from storage and /api/profile, then auto-fetch tickets
  useEffect(() => {
    let active = true;

    const applyUser = (u: any) => {
      if (!u || !active) return '';
      const nameVal = u.nameBn || u.name || '';
      const phoneVal = u.phone || '';
      const emailVal = u.email || '';
      if (nameVal) setUserName((prev) => prev || nameVal);
      if (phoneVal) setUserPhone((prev) => prev || phoneVal);
      if (emailVal) setUserEmail((prev) => prev || emailVal);
      return phoneVal;
    };

    const cachedPhone = applyUser(storage.getUser());
    if (cachedPhone && isValidBdPhone(cachedPhone)) {
      fetchTicketsByPhone(cachedPhone);
    }

    fetchWithAuth('/api/profile', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const p = data?.profile || data?.user;
        const profilePhone = p?.phone || '';
        if (p) {
          if (p.nameBn || p.name) setUserName(p.nameBn || p.name);
          if (p.phone) setUserPhone(p.phone);
          if (p.email) setUserEmail(p.email);
        }
        const phoneToUse = profilePhone || cachedPhone;
        if (phoneToUse && isValidBdPhone(phoneToUse)) {
          if (!cachedPhone || normalizeBdPhone(phoneToUse) !== normalizeBdPhone(cachedPhone)) {
            fetchTicketsByPhone(phoneToUse);
          }
        } else {
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cachedPhone || !isValidBdPhone(cachedPhone)) {
          setIsLoading(false);
        }
      })
      .finally(() => {
        if (active) setProfileLoaded(true);
      });

    const onUserChanged = () => {
      const updated = storage.getUser();
      applyUser(updated);
    };
    window.addEventListener('cs_user_changed', onUserChanged);

    return () => {
      active = false;
      window.removeEventListener('cs_user_changed', onUserChanged);
    };
  }, [fetchTicketsByPhone]);

  // Close modal with Escape key
  useEffect(() => {
    if (!isCreateOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        setIsCreateOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCreateOpen, isSubmitting]);

  const openCreateModal = () => {
    setFormName((prev) => prev || userName);
    setFormPhone((prev) => prev || userPhone);
    setFormEmail((prev) => prev || userEmail);
    setFormError(null);
    setSubmitSuccess(null);
    setIsCreateOpen(true);
  };

  const closeCreateModal = () => {
    if (isSubmitting) return;
    setIsCreateOpen(false);
    setFormError(null);
  };

  const handleCopy = async (code: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(code);
      setTimeout(() => {
        setCopiedId((prev) => (prev === code ? null : prev));
      }, 2000);
    } catch {
      // Fallback ignored safely
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = searchQuery.trim();
    setSearchError(null);

    if (!raw) {
      if (userPhone && isValidBdPhone(userPhone)) {
        await fetchTicketsByPhone(userPhone, true);
      } else {
        setSearchError('খুঁজতে টিকেট আইডি (যেমন: TCK-2026-1234) অথবা ১১ সংখ্যার মোবাইল নম্বর লিখুন।');
      }
      return;
    }

    const isTicketCode = /^TCK-/i.test(raw);
    const normalizedPhone = normalizeBdPhone(raw);
    const isPhone = !isTicketCode && isValidBdPhone(normalizedPhone);

    if (!isTicketCode && !isPhone) {
      setSearchError(
        'সঠিক টিকেট আইডি (যেমন: TCK-2026-1234) অথবা ১১ সংখ্যার বাংলাদেশী মোবাইল নম্বর (01XXXXXXXXX) দিন।'
      );
      return;
    }

    setIsSearching(true);
    try {
      const queryParam = isTicketCode
        ? `ticketId=${encodeURIComponent(raw.toUpperCase())}`
        : `phone=${encodeURIComponent(normalizedPhone)}`;
      const res = await fetchWithAuth(`/api/contact?${queryParam}`, { cache: 'no-store' });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        let found: SupportTicket[] = [];
        if (data.ticket) {
          found = [normalizeTicket(data.ticket)];
        } else if (Array.isArray(data.messages)) {
          found = data.messages.map(normalizeTicket);
        } else if (Array.isArray(data.data)) {
          found = data.data.map(normalizeTicket);
        }
        const merged = mergeWithLocalDetails(found).sort(
          (a, b) => (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0)
        );
        setTickets(merged);
        setStatusFilter('all');
        setSearchModeLabel(isTicketCode ? raw.toUpperCase() : normalizedPhone);

        if (merged.length > 0) {
          const firstCode = getTicketCode(merged[0]);
          setSelectedId(firstCode);
          setExpandedMobileId(firstCode);
        } else {
          setSelectedId(null);
          setExpandedMobileId(null);
          setSearchError('এই তথ্য দিয়ে কোনো টিকেট পাওয়া যায়নি।');
        }
      } else {
        setSearchError(data?.error || 'কোনো টিকেট খুঁজে পাওয়া যায়নি।');
      }
    } catch {
      setSearchError('নেটওয়ার্ক ত্রুটির কারণে অনুসন্ধান করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setIsSearching(false);
    }
  };

  const handleResetToMyTickets = () => {
    setSearchQuery('');
    setSearchError(null);
    setSearchModeLabel(null);
    setStatusFilter('all');
    if (userPhone && isValidBdPhone(userPhone)) {
      fetchTicketsByPhone(userPhone, true);
    } else {
      setTickets([]);
      setSelectedId(null);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || isSubmitting) return;
    setFormError(null);

    const cleanName = formName.trim();
    const cleanPhone = normalizeBdPhone(formPhone);
    const cleanEmail = formEmail.trim();
    const cleanSubject = formSubject.trim();
    const cleanMessage = formMessage.trim();

    if (!cleanName) {
      setFormError('আপনার নাম লিখুন।');
      return;
    }
    if (!isValidBdPhone(cleanPhone)) {
      setFormError('সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
      return;
    }
    if (!cleanMessage) {
      setFormError('আপনার সমস্যা বা প্রশ্নটি বিস্তারিত লিখুন।');
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      const res = await fetchWithAuth('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail || undefined,
          category: formCategory,
          subject: cleanSubject || undefined,
          message: cleanMessage,
        }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        const newCode = String(data.ticketId || data.data?.ticketId || data.data?.id || '');
        const createdTicket: SupportTicket = normalizeTicket({
          ...(data.data || {}),
          id: newCode,
          ticketId: newCode,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail || undefined,
          category: formCategory,
          subject:
            data.data?.subject ||
            cleanSubject ||
            CATEGORY_OPTIONS.find((c) => c.value === formCategory)?.label ||
            'সাধারণ অনুসন্ধান',
          message: cleanMessage,
          status: data.data?.status || 'unread',
          createdAt: data.data?.createdAt || new Date().toISOString(),
        });

        // Cache message details locally so it stays visible immediately
        if (newCode) {
          createdDetailsRef.current[newCode] = {
            message: cleanMessage,
            name: cleanName,
            phone: cleanPhone,
            email: cleanEmail || undefined,
          };
        }

        setSubmitSuccess({
          ticketId: newCode,
          msg:
            data.message ||
            'আপনার সাপোর্ট টিকেট সফলভাবে খোলা হয়েছে! আমাদের টিম দ্রুত উত্তর দেবে।',
        });

        // Update userPhone if profile didn't have one so the hub stays synced
        if (!userPhone && cleanPhone) {
          setUserPhone(cleanPhone);
        }

        // Optimistically prepend, then sync with server list
        setTickets((prev) => {
          const filtered = prev.filter((t) => getTicketCode(t) !== newCode);
          return [createdTicket, ...filtered];
        });
        setSelectedId(newCode);
        setExpandedMobileId(newCode);
        setStatusFilter('all');
        setSearchModeLabel(null);
        setFormSubject('');
        setFormMessage('');

        // Refresh list from backend for consistency
        const phoneToRefresh = cleanPhone || userPhone;
        if (phoneToRefresh && isValidBdPhone(phoneToRefresh)) {
          await fetchTicketsByPhone(phoneToRefresh, true);
          if (newCode) {
            setSelectedId(newCode);
            setExpandedMobileId(newCode);
          }
        }
      } else {
        setFormError(
          data?.error ||
            data?.message ||
            'টিকেট পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।'
        );
      }
    } catch {
      setFormError('নেটওয়ার্ক ত্রুটি হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  // Summary counts across all loaded tickets
  const summary = useMemo(() => {
    let pending = 0;
    let replied = 0;
    let resolved = 0;
    for (const t of tickets) {
      const grp = normalizeStatusGroup(t.status);
      if (grp === 'pending') pending += 1;
      else if (grp === 'replied') replied += 1;
      else resolved += 1;
    }
    return { total: tickets.length, pending, replied, resolved };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    if (statusFilter === 'all') return tickets;
    return tickets.filter((t) => normalizeStatusGroup(t.status) === statusFilter);
  }, [tickets, statusFilter]);

  const selectedTicket = useMemo(() => {
    if (!filteredTickets.length) return null;
    if (selectedId) {
      const found = filteredTickets.find((t) => getTicketCode(t) === selectedId);
      if (found) return found;
    }
    return filteredTickets[0];
  }, [filteredTickets, selectedId]);

  const renderTicketDetailContent = (ticket: SupportTicket) => {
    const code = getTicketCode(ticket);
    const catMeta = getCategoryMeta(ticket.category);
    const hasReply = Boolean(ticket.replyNotes && ticket.replyNotes.trim());

    return (
      <div className="space-y-5">
        {/* Ticket top bar */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold bg-slate-100 text-slate-900 px-2.5 py-1 rounded-lg border border-slate-200">
                {code}
              </span>
              <button
                type="button"
                onClick={(e) => handleCopy(code, e)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                aria-label="টিকেট আইডি কপি করুন"
              >
                {copiedId === code ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">কপি হয়েছে</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>কপি করুন</span>
                  </>
                )}
              </button>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${catMeta.className}`}
              >
                <Tag className="w-3 h-3" />
                {catMeta.label}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              {ticket.subject}
            </h3>
          </div>

          <div className="flex-shrink-0">{getStatusBadge(ticket.status)}</div>
        </div>

        {/* Timestamps */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>খোলা হয়েছে: {formatSafeDateBn(ticket.createdAt, true)}</span>
          </span>
          {ticket.updatedAt && ticket.updatedAt !== ticket.createdAt && (
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
              <span>সর্বশেষ আপডেট: {formatSafeDateBn(ticket.updatedAt, true)}</span>
            </span>
          )}
        </div>

        {/* User Message (when available) */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-1.5">
          <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
            <span>আপনার বার্তা</span>
          </div>
          {ticket.message ? (
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {ticket.message}
            </p>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed">
              নিরাপত্তার কারণে এই টিকেটের মূল বার্তাটি এখানে লুকানো আছে। তবে টিকেটের স্ট্যাটাস ও
              সাপোর্ট টিমের উত্তর নিচে দেখতে পাবেন।
            </p>
          )}
        </div>

        {/* Admin Reply Highlight Box */}
        {hasReply ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 sm:p-5 space-y-2 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
              <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <span>অ্যাডমিন রিপ্লাই ও সমাধান</span>
            </div>
            <p className="text-sm text-emerald-950 leading-relaxed whitespace-pre-wrap pl-8">
              {ticket.replyNotes}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Clock className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-amber-900">
                আমাদের সাপোর্ট টিম টিকেটটি দেখছে
              </p>
              <p className="text-xs text-amber-800/90 leading-relaxed">
                আপনার টিকেটটি আমাদের কাছে পৌঁছেছে। একটু অপেক্ষা করুন—সমাধান বা উত্তর দেওয়া হলে
                সাথে সাথে এই জায়গায় দেখতে পাবেন।
              </p>
            </div>
          </div>
        )}

        {/* Helpful footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>জরুরি প্রয়োজনে হেল্পলাইন ও FAQ দেখুন</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>নতুন টিকেট খুলুন</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link href="/dashboard" className="hover:text-emerald-700 transition-colors">
          ড্যাশবোর্ড
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-900 font-semibold">সাপোর্ট ও টিকেট হাব</span>
      </div>

      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center flex-shrink-0">
            <Headphones className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              সাপোর্ট ও টিকেট হাব
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              আবেদন, পেমেন্ট বা প্রোফাইল নিয়ে কোনো সমস্যা হলে টিকেট খুলুন এবং এখানে থেকেই অ্যাডমিনের উত্তর দেখুন।
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-shrink-0">
          {userPhone && isValidBdPhone(userPhone) && (
            <button
              type="button"
              onClick={() => fetchTicketsByPhone(userPhone, true)}
              disabled={isRefreshing || isLoading}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              aria-label="টিকেট তালিকা রিফ্রেশ করুন"
            >
              <RefreshCw
                className={`w-4 h-4 text-slate-500 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">রিফ্রেশ</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন টিকেট খুলুন</span>
          </button>
        </div>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
          }`}
        >
          <div
            className={`text-xs font-semibold ${
              statusFilter === 'all' ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            মোট টিকেট
          </div>
          <div className="text-2xl font-black mt-1">
            {toBanglaNumber(summary.total)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('pending')}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            statusFilter === 'pending'
              ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-300 shadow-xs'
              : 'bg-white border-slate-200 hover:border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
            <span>অপেক্ষমাণ</span>
            <Clock className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-900 mt-1">
            {toBanglaNumber(summary.pending)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('replied')}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            statusFilter === 'replied'
              ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-300 shadow-xs'
              : 'bg-white border-slate-200 hover:border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>উত্তর দেওয়া হয়েছে</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-900 mt-1">
            {toBanglaNumber(summary.replied)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('resolved')}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            statusFilter === 'resolved'
              ? 'bg-sky-50 border-sky-400 ring-1 ring-sky-300 shadow-xs'
              : 'bg-white border-slate-200 hover:border-sky-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>সমাধানকৃত</span>
            <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {toBanglaNumber(summary.resolved)}
          </div>
        </button>
      </div>

      {/* Search Bar & Filter Pills */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (searchError) setSearchError(null);
              }}
              placeholder="টিকেট আইডি (যেমন: TCK-2026-1234) অথবা ১১ সংখ্যার মোবাইল নম্বর লিখুন..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isSearching}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSearching ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>খুঁজুন</span>
            </button>
            {searchModeLabel && (
              <button
                type="button"
                onClick={handleResetToMyTickets}
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>রিসেট</span>
              </button>
            )}
          </div>
        </form>

        {searchError && (
          <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{searchError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', label: 'সব টিকেট', count: summary.total },
                { key: 'pending', label: 'অপেক্ষমাণ', count: summary.pending },
                { key: 'replied', label: 'উত্তর দেওয়া হয়েছে', count: summary.replied },
                { key: 'resolved', label: 'সমাধানকৃত', count: summary.resolved },
              ] as Array<{ key: StatusFilter; label: string; count: number }>
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  statusFilter === pill.key
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    statusFilter === pill.key
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {toBanglaNumber(pill.count)}
                </span>
              </button>
            ))}
          </div>

          <div className="text-[11px] text-slate-500 font-medium">
            {searchModeLabel ? (
              <span>
                অনুসন্ধানের ফলাফল: <span className="font-mono font-bold text-slate-700">{searchModeLabel}</span>
              </span>
            ) : userPhone && isValidBdPhone(userPhone) ? (
              <span>
                নম্বর অনুযায়ী দেখানো হচ্ছে: <span className="font-mono font-semibold text-slate-700">{userPhone}</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {loadError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center justify-between gap-3 text-xs sm:text-sm text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{loadError}</span>
          </div>
          {userPhone && isValidBdPhone(userPhone) && (
            <button
              type="button"
              onClick={() => fetchTicketsByPhone(userPhone, true)}
              className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer flex-shrink-0"
            >
              আবার চেষ্টা করুন
            </button>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 animate-pulse"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-28 bg-slate-200 rounded" />
                  <div className="h-5 w-20 bg-slate-100 rounded-full" />
                </div>
                <div className="h-4 w-3/4 bg-slate-200 rounded" />
                <div className="h-3 w-1/2 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
          <div className="hidden lg:block lg:col-span-7">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 animate-pulse">
              <div className="h-6 w-48 bg-slate-200 rounded" />
              <div className="h-4 w-2/3 bg-slate-100 rounded" />
              <div className="h-24 w-full bg-slate-100 rounded-xl" />
              <div className="h-24 w-full bg-emerald-50 rounded-xl" />
            </div>
          </div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 sm:p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Inbox className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {statusFilter !== 'all'
                ? 'এই ফিল্টারে কোনো টিকেট পাওয়া যায়নি'
                : profileLoaded && (!userPhone || !isValidBdPhone(userPhone))
                  ? 'আপনার প্রোফাইলে মোবাইল নম্বর যুক্ত নেই'
                  : 'এখনো কোনো সাপোর্ট টিকেট খোলা হয়নি'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              {statusFilter !== 'all'
                ? 'অন্য স্ট্যাটাস ফিল্টার সিলেক্ট করে দেখুন অথবা "সব টিকেট" বাটনে ক্লিক করুন।'
                : profileLoaded && (!userPhone || !isValidBdPhone(userPhone))
                  ? 'প্রোফাইলে ফোন নম্বর যোগ করলে আগের টিকেটগুলো নিজে থেকেই এখানে দেখাবে। এখন চাইলে টিকেট আইডি দিয়ে খুঁজতে পারেন বা নতুন টিকেট খুলতে পারেন।'
                  : 'আবেদন, পেমেন্ট বা ওয়েবসাইট ব্যবহার নিয়ে কোনো সমস্যা হলে নিচের বাটন থেকে সহজেই একটি টিকেট খুলুন।'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {statusFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                সব টিকেট দেখুন
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন টিকেট খুলুন</span>
                </button>
                {profileLoaded && (!userPhone || !isValidBdPhone(userPhone)) && (
                  <Link
                    href="/dashboard/profile"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-colors"
                  >
                    <span>প্রোফাইলে নম্বর যোগ করুন</span>
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Ticket List Cards */}
          <div className="lg:col-span-5 space-y-3">
            {filteredTickets.map((ticket) => {
              const code = getTicketCode(ticket);
              const isSelected = selectedTicket ? getTicketCode(selectedTicket) === code : false;
              const isMobileExpanded = expandedMobileId === code;
              const catMeta = getCategoryMeta(ticket.category);
              const hasReply = Boolean(ticket.replyNotes && ticket.replyNotes.trim());

              return (
                <div
                  key={code}
                  className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                    isSelected
                      ? 'lg:border-emerald-500 lg:ring-2 lg:ring-emerald-500/15 border-slate-200 shadow-sm'
                      : 'border-slate-200/90 hover:border-slate-300 shadow-xs'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(code);
                      setExpandedMobileId((prev) => (prev === code ? null : code));
                    }}
                    className="w-full text-left p-4 space-y-2.5 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md border border-slate-200">
                          {code}
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => handleCopy(code, e)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleCopy(code);
                            }
                          }}
                          className="p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
                          title="টিকেট আইডি কপি করুন"
                          aria-label="টিকেট আইডি কপি করুন"
                        >
                          {copiedId === code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </div>
                      {getStatusBadge(ticket.status)}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                        {ticket.subject}
                      </h3>
                      {ticket.message && (
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {ticket.message}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${catMeta.className}`}
                        >
                          {catMeta.label}
                        </span>
                        {hasReply && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            <span>রিপ্লাই আছে</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span>{formatSafeDateBn(ticket.createdAt, false)}</span>
                        <span className="lg:hidden text-slate-500">
                          {isMobileExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Mobile inline expandable detail & reply panel */}
                  {isMobileExpanded && (
                    <div className="lg:hidden border-t border-slate-100 p-4 bg-slate-50/40">
                      {renderTicketDetailContent(ticket)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop sticky detail & admin reply panel */}
          <div className="hidden lg:block lg:col-span-7 lg:sticky lg:top-4">
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                <span>বিস্তারিত ও অ্যাডমিন রিপ্লাই</span>
              </div>
              {selectedTicket ? (
                renderTicketDetailContent(selectedTicket)
              ) : (
                <div className="text-center py-12 text-xs text-slate-500">
                  বিস্তারিত দেখতে বাম পাশ থেকে যেকোনো একটি টিকেট সিলেক্ট করুন।
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Helpful contact strip */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0">
            <Mail className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xs text-slate-600 leading-relaxed">
            <span className="font-bold text-slate-900">দ্রুত সহায়তা দরকার?</span>{' '}
            হটলাইন, WhatsApp অথবা সচরাচর জিজ্ঞাসিত প্রশ্ন (FAQ) দেখতে যোগাযোগ পেজে যেতে পারেন।
          </div>
        </div>
        <Link
          href="/contact"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors flex-shrink-0"
        >
          <span>হেল্পডেস্ক ও FAQ</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Create New Ticket Modal */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
          onClick={closeCreateModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-ticket-title"
        >
          <div
            className="bg-white w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-7 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2
                  id="create-ticket-title"
                  className="text-lg sm:text-xl font-black text-slate-900"
                >
                  নতুন সাপোর্ট টিকেট
                </h2>
                <p className="text-xs text-slate-500">
                  আপনার সমস্যাটি ছোট করে লিখুন—আমাদের টিম দ্রুত সমাধান জানিয়ে দেবে।
                </p>
              </div>
              <button
                type="button"
                onClick={closeCreateModal}
                disabled={isSubmitting}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-black text-emerald-950">
                    টিকেট সফলভাবে খোলা হয়েছে!
                  </h3>
                  <p className="text-xs sm:text-sm text-emerald-800 leading-relaxed">
                    {submitSuccess.msg}
                  </p>
                </div>

                {submitSuccess.ticketId && (
                  <div className="bg-white border border-emerald-200 rounded-xl p-4 inline-flex flex-col items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      আপনার টিকেট আইডি:
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-black text-slate-900 bg-slate-100 px-3 py-1 rounded-lg">
                        {submitSuccess.ticketId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(submitSuccess.ticketId)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        {copiedId === submitSuccess.ticketId ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>কপি হয়েছে</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>কপি করুন</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreateOpen(false);
                      setSubmitSuccess(null);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    টিকেটের বিস্তারিত দেখুন
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-4">
                {formError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      আপনার নাম <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="যেমন: তানভীর আহমেদ"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      মোবাইল নম্বর <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      ইমেইল (ঐচ্ছিক)
                    </label>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="example@mail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      সমস্যার ধরন <span className="text-rose-500">*</span>
                    </label>
                    <CustomSelect
                      value={formCategory}
                      onChange={(val) => setFormCategory(val as TicketCategory)}
                      options={CATEGORY_OPTIONS}
                      buttonClassName="h-10 rounded-xl border-slate-200 bg-white text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    বিষয় / শিরোনাম
                  </label>
                  <input
                    type="text"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    placeholder="যেমন: পেমেন্ট করেছি কিন্তু ওয়ালেটে ব্যালেন্স যুক্ত হয়নি"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    সমস্যার বিস্তারিত <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="আপনার সমস্যাটি পরিষ্কারভাবে লিখুন—প্রয়োজনে ট্রানজ্যাকশন আইডি বা আবেদনের নাম উল্লেখ করুন..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={closeCreateModal}
                    disabled={isSubmitting}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>পাঠানো হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>টিকেট জমা দিন</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
