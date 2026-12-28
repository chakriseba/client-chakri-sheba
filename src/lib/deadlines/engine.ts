/**
 * CHAKRI SHEBA (চাকরি সেবা) — STEP 08: CENTRAL DEADLINE ENGINE
 * Precise Asia/Dhaka (+6h) Boundary, Precision Detection & Status Evaluator
 */

import { 
  DeadlineData, 
  DeadlinePrecision, 
  DeadlineVerificationStatus, 
  DeadlineStatus, 
  JobLifecycleStatus, 
  DeadlineEvaluationResult 
} from '@/types/deadlines.types';
import { BangladeshDateHelper, BST_OFFSET_MS } from '../feeds/timezone';
import { JobCircular } from '@/types';

const HISTORICAL_REF_RE = /(আগের|পূর্বের|পূর্বেকার|সাবেক|previous)\s*(বিজ্ঞপ্তি|সার্কুলার|নিয়োগ|নিয়োগ|নোটিশ|circular)/i;
const CANCELLED_EXACT_RE = /^(?:নিয়োগ\s*|নিয়োগ\s*|বিজ্ঞপ্তি\s*|আবেদন\s*|সার্কুলার\s*|কার্যক্রম\s*)?(?:বাতিল|বাতিলকৃত|cancelled|canceled)(?:$|[\s।,!:-]|করা|হয়েছে|হয়েছে)/i;
const CANCELLED_PHRASE_RE = /(?:এই\s*)?(?:নিয়োগ|নিয়োগ|বিজ্ঞপ্তি|আবেদন|সার্কুলার|কার্যক্রম)(?:টি|সমূহ)?\s*(?:সম্পূর্ণ(?:ভাবে)?\s*)?(?:বাতিল|বাতিলকৃত)/i;
const SUSPENDED_EXACT_RE = /^(?:নিয়োগ\s*|নিয়োগ\s*|বিজ্ঞপ্তি\s*|আবেদন\s*|সার্কুলার\s*|কার্যক্রম\s*)?(?:স্থগিত|স্থগিতাদেশ|suspended|postponed)(?:$|[\s।,!:-]|করা|হয়েছে|হয়েছে|রাখা)/i;
const SUSPENDED_PHRASE_RE = /(?:এই\s*)?(?:নিয়োগ|নিয়োগ|বিজ্ঞপ্তি|আবেদন|সার্কুলার|কার্যক্রম)(?:টি|সমূহ)?\s*(?:সাময়িক(?:ভাবে)?\s*|সাময়িক(?:ভাবে)?\s*)?(?:স্থগিত|স্থগিতাদেশ)/i;

function isDeadlineTextCancelled(text: string): boolean {
  const t = text.trim();
  if (!t || HISTORICAL_REF_RE.test(t)) return false;
  return CANCELLED_EXACT_RE.test(t) || CANCELLED_PHRASE_RE.test(t);
}

function isDeadlineTextSuspended(text: string): boolean {
  const t = text.trim();
  if (!t || HISTORICAL_REF_RE.test(t)) return false;
  return SUSPENDED_EXACT_RE.test(t) || SUSPENDED_PHRASE_RE.test(t);
}

export class CentralDeadlineEngine {
  /**
   * Converts English digits to Bengali digits
   */
  public static toBn(n: number | string): string {
    const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return String(n).replace(/\d/g, d => bnDigits[Number(d)]);
  }

  /**
   * Parse arbitrary raw deadline text into structured DeadlineData
   */
  public static parseDeadline(
    text: string,
    refDate: Date = new Date()
  ): {
    originalText: string;
    deadlineDate: string;
    deadlineTime?: string;
    precision: DeadlinePrecision;
    verificationStatus: DeadlineVerificationStatus;
    confidence: number;
    lifecycleHint?: JobLifecycleStatus;
  } {
    if (!text || typeof text !== 'string') {
      return {
        originalText: '',
        deadlineDate: '',
        precision: 'NOT_SPECIFIED',
        verificationStatus: 'NOT_SPECIFIED',
        confidence: 0
      };
    }

    const trimmed = text.trim();
    const lower = trimmed.toLowerCase();

    // 1. Check for immediate cancellation or suspension hints (avoid false positives like "আগের বিজ্ঞপ্তি বাতিল...")
    if (isDeadlineTextCancelled(trimmed)) {
      return {
        originalText: trimmed,
        deadlineDate: '',
        precision: 'NOT_SPECIFIED',
        verificationStatus: 'VERIFIED',
        confidence: 0.99,
        lifecycleHint: 'CANCELLED'
      };
    }

    if (isDeadlineTextSuspended(trimmed)) {
      return {
        originalText: trimmed,
        deadlineDate: '',
        precision: 'NOT_SPECIFIED',
        verificationStatus: 'VERIFIED',
        confidence: 0.95,
        lifecycleHint: 'SUSPENDED'
      };
    }

    // 2. Extract explicit time if present
    let deadlineTime: string | undefined = undefined;
    let hasExplicitTime = false;

    // Pattern: বিকাল ৫:০০, দুপুর ১টা/২টা, সন্ধ্যা ৬টা, রাত ১১:৫৯, রাত ১২:০০, সকাল ১০:৩০
    const timeMatch24 = BangladeshDateHelper.toEnDigits(trimmed).match(/(\d{1,2}):(\d{2})/);
    const timeMatchBn = trimmed.match(/(সকাল|দুপুর|বিকাল|সন্ধ্যা|রাত)\s*([০-৯\d]{1,2})(?::([০-৯\d]{2}))?/);

    if (timeMatchBn) {
      const period = timeMatchBn[1];
      let hour = Number(BangladeshDateHelper.toEnDigits(timeMatchBn[2]));
      const minute = timeMatchBn[3] ? Number(BangladeshDateHelper.toEnDigits(timeMatchBn[3])) : 0;

      if (period === 'দুপুর' && hour >= 1 && hour <= 5) {
        hour += 12;
      } else if ((period === 'বিকাল' || period === 'সন্ধ্যা' || period === 'রাত') && hour < 12) {
        hour += 12;
      } else if ((period === 'সকাল' || period === 'রাত') && hour === 12) {
        hour = 0;
      }

      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        deadlineTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        hasExplicitTime = true;
      }
    } else if (timeMatch24) {
      const h = Number(timeMatch24[1]);
      const m = Number(timeMatch24[2]);
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        deadlineTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        hasExplicitTime = true;
      }
    }

    // 3. Extract ISO Date (YYYY-MM-DD)
    let isoDate = BangladeshDateHelper.parseToIsoDate(trimmed);
    if (!isoDate) {
      const embeddedIso = BangladeshDateHelper.toEnDigits(trimmed).match(/\b\d{4}-\d{2}-\d{2}\b/);
      if (embeddedIso) isoDate = BangladeshDateHelper.parseToIsoDate(embeddedIso[0]);
    }
    if (!isoDate) {
      // If direct parse failed, attempt to extract embedded date substring
      const slashSub = trimmed.match(/([০-৯\d]{1,2})[\/\-]([০-৯\d]{1,2})[\/\-]([০-৯\d]{4})/);
      if (slashSub) {
        isoDate = BangladeshDateHelper.parseToIsoDate(slashSub[0]);
      } else {
        const textMonthSub = trimmed.match(/([০-৯\d]{1,2})\s+([^\s\d\:\,\.]+)\s+([০-৯\d]{4})/);
        if (textMonthSub) {
          isoDate = BangladeshDateHelper.parseToIsoDate(textMonthSub[0]);
        }
      }
    }

    if (!isoDate) {
      return {
        originalText: trimmed,
        deadlineDate: '',
        precision: 'NOT_SPECIFIED',
        verificationStatus: 'UNVERIFIED',
        confidence: 0.2
      };
    }

    // 4. Determine precision
    let precision: DeadlinePrecision = hasExplicitTime ? 'EXACT_TIME' : 'DATE_ONLY';
    if (trimmed.includes('বৃদ্ধি') || trimmed.includes('বর্ধিত') || trimmed.includes('extended')) {
      precision = 'EXTENDED';
    }

    return {
      originalText: trimmed,
      deadlineDate: isoDate,
      deadlineTime,
      precision,
      verificationStatus: 'VERIFIED',
      confidence: hasExplicitTime ? 0.98 : 0.92
    };
  }

  /**
   * Authoritative Deadline Evaluation with Asia/Dhaka (+6h) precision
   */
  public static evaluateDeadline(
    job: JobCircular,
    customData?: Partial<DeadlineData>,
    refDate: Date = new Date()
  ): DeadlineEvaluationResult {
    // Current Asia/Dhaka reference
    const nowUtcMs = refDate.getTime();
    const nowBst = new Date(nowUtcMs + BST_OFFSET_MS);
    const todayIso = nowBst.toISOString().split('T')[0];
    const currentBstHours = nowBst.getUTCHours();
    const currentBstMinutes = nowBst.getUTCMinutes();

    // 1. Check Job Lifecycle Overrides (Cancellation & Suspension take 100% precedence)
    const rawLifecycle = (job as any).lifecycleStatus;
    const rawJobStatus = (job as any).status;
    const rawDeadlineText = customData?.deadlineOriginalText || job.deadline || '';

    const isCancelled = rawLifecycle?.toUpperCase() === 'CANCELLED' || 
                        rawJobStatus?.toUpperCase() === 'CANCELLED' || 
                        isDeadlineTextCancelled(rawDeadlineText);

    if (isCancelled) {
      return {
        status: 'CANCELLED',
        lifecycleStatus: 'CANCELLED',
        labelBn: 'নিয়োগ বিজ্ঞপ্তি বাতিল',
        daysRemaining: 0,
        formattedCountdownBn: 'নিয়োগ কার্যক্রম বাতিল করা হয়েছে',
        isClosed: true,
        isClosingSoon: false,
        isClosingToday: false,
        hasExactTime: false,
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
        authoritativeDeadlineDate: customData?.deadlineDate || job.publishedDate
      };
    }

    const isSuspended = rawLifecycle?.toUpperCase() === 'SUSPENDED' || 
                        rawJobStatus?.toUpperCase() === 'SUSPENDED' || 
                        isDeadlineTextSuspended(rawDeadlineText);

    if (isSuspended) {
      return {
        status: 'SUSPENDED',
        lifecycleStatus: 'SUSPENDED',
        labelBn: 'নিয়োগ কার্যক্রম স্থগিত',
        daysRemaining: 0,
        formattedCountdownBn: 'নিয়োগ কার্যক্রম সাময়িক স্থগিত রাখা হয়েছে',
        isClosed: true,
        isClosingSoon: false,
        isClosingToday: false,
        hasExactTime: false,
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        authoritativeDeadlineDate: customData?.deadlineDate || job.publishedDate
      };
    }

    // 2. Resolve Authoritative Deadline Date & Time
    const parsed = customData?.deadlineDate 
      ? { 
          deadlineDate: customData.deadlineDate, 
          deadlineTime: customData.deadlineTime,
          precision: customData.deadlinePrecision || 'DATE_ONLY'
        }
      : this.parseDeadline(job.deadline || '', refDate);

    const deadlineDate = parsed.deadlineDate ? (BangladeshDateHelper.parseToIsoDate(parsed.deadlineDate) || '') : '';
    const deadlineTime = parsed.deadlineTime;
    const hasExactTime = Boolean(deadlineTime);

    const unknownDeadlineResult: DeadlineEvaluationResult = {
      status: 'UNKNOWN',
      lifecycleStatus: 'ACTIVE',
      labelBn: 'শেষ তারিখ যাচাই করা হচ্ছে',
      daysRemaining: 0,
      formattedCountdownBn: 'শেষ তারিখ যাচাইাধীন',
      isClosed: false,
      isClosingSoon: false,
      isClosingToday: false,
      hasExactTime: false,
      badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
      authoritativeDeadlineDate: ''
    };

    if (!deadlineDate) {
      return unknownDeadlineResult;
    }

    // 3. Calendar Days Difference in Asia/Dhaka
    const todayParts = todayIso.split('-').map(Number);
    const deadlineParts = deadlineDate.split('-').map(Number);
    if (
      deadlineParts.length !== 3 ||
      deadlineParts.some((n) => !Number.isFinite(n)) ||
      todayParts.length !== 3 ||
      todayParts.some((n) => !Number.isFinite(n))
    ) {
      return unknownDeadlineResult;
    }

    const todayDateObj = new Date(Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]));
    const deadlineDateObj = new Date(Date.UTC(deadlineParts[0], deadlineParts[1] - 1, deadlineParts[2]));
    const diffMs = deadlineDateObj.getTime() - todayDateObj.getTime();
    const calendarDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
    if (!Number.isFinite(calendarDays)) {
      return unknownDeadlineResult;
    }

    // 4. Exact Time Difference (if specified)
    let hoursRemaining: number | undefined = undefined;
    let minutesRemaining: number | undefined = undefined;

    if (hasExactTime && deadlineTime) {
      const [dH, dM] = deadlineTime.split(':').map(Number);
      const totalDeadlineMinutes = calendarDays * 1440 + (dH * 60 + dM);
      const totalCurrentMinutes = currentBstHours * 60 + currentBstMinutes;
      const netMinutesDiff = totalDeadlineMinutes - totalCurrentMinutes;

      if (netMinutesDiff <= 0) {
        return {
          status: 'CLOSED',
          lifecycleStatus: 'DEADLINE_EXPIRED',
          labelBn: 'আবেদন শেষ হয়েছে',
          daysRemaining: 0,
          hoursRemaining: 0,
          minutesRemaining: 0,
          formattedCountdownBn: 'আবেদনের নির্ধারিত সময় শেষ হয়েছে',
          isClosed: true,
          isClosingSoon: false,
          isClosingToday: false,
          hasExactTime: true,
          badgeColor: 'bg-slate-100 text-slate-600 border-slate-300',
          authoritativeDeadlineDate: deadlineDate,
          authoritativeDeadlineTime: deadlineTime
        };
      }

      hoursRemaining = Math.floor(netMinutesDiff / 60);
      minutesRemaining = netMinutesDiff % 60;
    }

    // 5. Evaluate Past Date-Only Deadline
    if (calendarDays < 0) {
      return {
        status: 'CLOSED',
        lifecycleStatus: 'DEADLINE_EXPIRED',
        labelBn: 'আবেদন শেষ হয়েছে',
        daysRemaining: 0,
        formattedCountdownBn: 'আবেদনের নির্ধারিত সময় শেষ হয়েছে',
        isClosed: true,
        isClosingSoon: false,
        isClosingToday: false,
        hasExactTime: false,
        badgeColor: 'bg-slate-100 text-slate-600 border-slate-300',
        authoritativeDeadlineDate: deadlineDate
      };
    }

    // 6. Evaluate Deadline Today
    if (calendarDays === 0) {
      let formatted = 'আবেদনের শেষ তারিখ আজ';
      if (hasExactTime && hoursRemaining !== undefined && minutesRemaining !== undefined) {
        formatted = `আজ শেষ (বাকি ${this.toBn(hoursRemaining)} ঘণ্টা ${this.toBn(minutesRemaining)} মি.)`;
      }

      return {
        status: 'CLOSING_TODAY',
        lifecycleStatus: 'ACTIVE',
        labelBn: 'আবেদনের শেষ তারিখ আজ',
        daysRemaining: 0,
        hoursRemaining,
        minutesRemaining,
        formattedCountdownBn: formatted,
        isClosed: false,
        isClosingSoon: true,
        isClosingToday: true,
        hasExactTime,
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 font-bold animate-pulse',
        authoritativeDeadlineDate: deadlineDate,
        authoritativeDeadlineTime: deadlineTime
      };
    }

    // 7. Check Extended Status
    const isExtended = parsed.precision === 'EXTENDED' || 
      (job.deadline && (job.deadline.includes('বৃদ্ধি') || job.deadline.includes('বর্ধিত')));

    // 8. Closing Soon (1 to 3 days remaining)
    if (calendarDays <= 3) {
      const daysText = this.toBn(calendarDays);
      const label = isExtended 
        ? `সময় বর্ধিত (বাকি ${daysText} দিন)`
        : `আবেদনের সময় বাকি ${daysText} দিন`;

      return {
        status: isExtended ? 'EXTENDED' : 'CLOSING_SOON',
        lifecycleStatus: 'ACTIVE',
        labelBn: label,
        daysRemaining: calendarDays,
        hoursRemaining,
        minutesRemaining,
        formattedCountdownBn: label,
        isClosed: false,
        isClosingSoon: true,
        isClosingToday: false,
        hasExactTime,
        badgeColor: isExtended 
          ? 'bg-purple-100 text-purple-800 border-purple-300' 
          : 'bg-amber-100 text-amber-800 border-amber-300',
        authoritativeDeadlineDate: deadlineDate,
        authoritativeDeadlineTime: deadlineTime
      };
    }

    // 9. Standard Open Deadline (> 3 days)
    const daysText = this.toBn(calendarDays);
    const label = isExtended 
      ? `সময় বর্ধিত (বাকি ${daysText} দিন)`
      : `আবেদনের সময় বাকি ${daysText} দিন`;

    return {
      status: isExtended ? 'EXTENDED' : 'OPEN',
      lifecycleStatus: 'ACTIVE',
      labelBn: label,
      daysRemaining: calendarDays,
      hoursRemaining,
      minutesRemaining,
      formattedCountdownBn: label,
      isClosed: false,
      isClosingSoon: false,
      isClosingToday: false,
      hasExactTime,
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      authoritativeDeadlineDate: deadlineDate,
      authoritativeDeadlineTime: deadlineTime
    };
  }

  /**
   * Formats compact remaining badge text:
   * shows hours (or minutes) instead of "০ দিন বাকি" when 0 days remain.
   */
  public static getRemainingLabelBn(
    job: Pick<JobCircular, 'deadline'>,
    evalResult: DeadlineEvaluationResult | null | undefined,
    daysLeft: number | null | undefined,
    isExpired: boolean,
  ): string {
    if (isExpired) return 'আবেদনের সময় শেষ';
    if (typeof daysLeft === 'number' && Number.isFinite(daysLeft) && daysLeft > 0) {
      return `${this.toBn(daysLeft)} দিন বাকি`;
    }
    if (daysLeft === 0 || evalResult?.isClosingToday) {
      let hoursLeft: number | null = null;
      let minutesLeft: number | null = null;

      if (typeof evalResult?.hoursRemaining === 'number' && Number.isFinite(evalResult.hoursRemaining)) {
        hoursLeft = Math.max(0, evalResult.hoursRemaining);
        minutesLeft =
          typeof evalResult?.minutesRemaining === 'number' && Number.isFinite(evalResult.minutesRemaining)
            ? Math.max(0, evalResult.minutesRemaining)
            : 0;
      } else if (evalResult?.authoritativeDeadlineDate && /^\d{4}-\d{2}-\d{2}$/.test(evalResult.authoritativeDeadlineDate)) {
        const [y, m, d] = evalResult.authoritativeDeadlineDate.split('-').map(Number);
        const endOfDayUtcMs = Date.UTC(y, m - 1, d, 23, 59, 59) - BST_OFFSET_MS;
        const diffMs = Math.max(0, endOfDayUtcMs - Date.now());
        hoursLeft = Math.floor(diffMs / 3600000);
        minutesLeft = Math.floor((diffMs % 3600000) / 60000);
      } else if (job.deadline) {
        const parsedMs = new Date(job.deadline).getTime();
        if (Number.isFinite(parsedMs)) {
          const diffMs = Math.max(0, parsedMs - Date.now());
          hoursLeft = Math.floor(diffMs / 3600000);
          minutesLeft = Math.floor((diffMs % 3600000) / 60000);
        }
      }

      if (hoursLeft !== null && hoursLeft > 0) {
        return `${this.toBn(hoursLeft)} ঘণ্টা বাকি`;
      }
      if (minutesLeft !== null && minutesLeft > 0) {
        return `${this.toBn(minutesLeft)} মিনিট বাকি`;
      }
      return 'আজ শেষ';
    }
    return 'চলমান';
  }
}
