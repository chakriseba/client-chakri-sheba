'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react';
import { getAllDistrictsList } from '@/constants';

export interface DistrictMultiSelectProps {
  value: string;
  onChange: (nextValue: string) => void;
  allValue: string;
  allLabel: string;
  placeholder?: string;
  compact?: boolean;
}

const DEFAULT_ALL_TOKENS = [
  'সকল জেলার যোগ্য প্রার্থীগণ আবেদন করতে পারবেন',
  'সকল জেলা',
  'সব জেলা',
  'all districts',
  'all',
];

function isAllDistrictsText(raw: string, allValue: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed === allValue.trim()) return true;
  const low = trimmed.toLowerCase();
  return DEFAULT_ALL_TOKENS.some((t) => low === t.toLowerCase());
}

/**
 * Searchable multi-select picker for Bangladesh's 64 districts.
 * Persists comma-separated Bengali district names so backend eligibility matching stays unchanged.
 */
export default function DistrictMultiSelect({
  value,
  onChange,
  allValue,
  allLabel,
  placeholder,
  compact = false,
}: DistrictMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [customMode, setCustomMode] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const allDistricts = useMemo(() => getAllDistrictsList(), []);
  const districtByAny = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of allDistricts) {
      map.set(d.bn.toLowerCase(), d.bn);
      map.set(d.en.toLowerCase(), d.bn);
    }
    return map;
  }, [allDistricts]);

  const rawValue = String(value || '').trim();
  const isAllSelected = isAllDistrictsText(rawValue, allValue);

  const parsedSelection = useMemo(() => {
    if (isAllSelected) return { selected: [] as string[], isCustomText: false };
    const tokens = rawValue
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return { selected: [] as string[], isCustomText: false };
    const matched: string[] = [];
    let hasUnknown = false;
    for (const token of tokens) {
      const canonical = districtByAny.get(token.toLowerCase());
      if (canonical) {
        if (!matched.includes(canonical)) matched.push(canonical);
      } else {
        hasUnknown = true;
      }
    }
    return { selected: matched, isCustomText: hasUnknown };
  }, [rawValue, isAllSelected, districtByAny]);

  const selectedDistricts = parsedSelection.selected;

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const filteredDistricts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allDistricts;
    return allDistricts.filter(
      (d) =>
        d.bn.toLowerCase().includes(q) ||
        d.en.toLowerCase().includes(q) ||
        d.division.toLowerCase().includes(q),
    );
  }, [allDistricts, query]);

  const toggleDistrict = (bnName: string) => {
    const exists = selectedDistricts.includes(bnName);
    const next = exists
      ? selectedDistricts.filter((d) => d !== bnName)
      : [...selectedDistricts, bnName];
    if (next.length === 0) {
      onChange(allValue);
    } else {
      onChange(next.join(', '));
    }
  };

  const removeDistrict = (bnName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = selectedDistricts.filter((d) => d !== bnName);
    onChange(next.length === 0 ? allValue : next.join(', '));
  };

  if (customMode) {
    return (
      <div className="space-y-1.5">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="যেমন: ঢাকা, গাজীপুর, নারায়ণগঞ্জ (অথবা বিশেষ শর্ত লিখুন)"
          className={`w-full px-3 ${compact ? 'py-1.5 text-xs rounded-lg' : 'py-2 text-xs rounded-xl'} border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500`}
        />
        <button
          type="button"
          onClick={() => setCustomMode(false)}
          className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
        >
          তালিকা থেকে একাধিক জেলা বাছাই করুন
        </button>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 text-left bg-white border ${
          isOpen ? 'border-emerald-500 ring-2 ring-emerald-500/15' : 'border-slate-300 hover:border-slate-400'
        } ${compact ? 'px-2.5 py-1.5 rounded-lg min-h-[34px]' : 'px-3 py-2 rounded-xl min-h-[40px]'} transition-all cursor-pointer`}
      >
        <div className="flex flex-wrap items-center gap-1 min-w-0 flex-1">
          {isAllSelected ? (
            <span className="text-xs font-medium text-slate-700 truncate inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{placeholder || allLabel}</span>
            </span>
          ) : parsedSelection.isCustomText && selectedDistricts.length === 0 ? (
            <span className="text-xs font-medium text-slate-800 truncate">{rawValue}</span>
          ) : (
            <>
              {selectedDistricts.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold"
                >
                  <span>{d}</span>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => removeDistrict(d, e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        removeDistrict(d, e as any);
                      }
                    }}
                    className="hover:text-rose-600 cursor-pointer"
                    aria-label={`${d} বাদ দিন`}
                  >
                    <X className="w-3 h-3" />
                  </span>
                </span>
              ))}
              {parsedSelection.isCustomText && (
                <span className="text-[11px] text-amber-700 font-semibold truncate">
                  (+ কাস্টম শর্ত)
                </span>
              )}
            </>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="জেলা খুঁজুন (বাংলা বা English)..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  onChange(allValue);
                  setIsOpen(false);
                }}
                className={`px-2 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                  isAllSelected
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800'
                }`}
              >
                {allLabel}
              </button>
              <div className="flex items-center gap-2">
                {selectedDistricts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange(allValue)}
                    className="text-rose-600 hover:underline font-semibold cursor-pointer"
                  >
                    ক্লিয়ার ({selectedDistricts.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setCustomMode(true);
                  }}
                  className="text-slate-600 hover:text-emerald-700 hover:underline font-semibold cursor-pointer"
                >
                  কাস্টম লিখুন
                </button>
              </div>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1">
            {filteredDistricts.length === 0 ? (
              <div className="col-span-full py-4 text-center text-xs text-slate-400">
                কোনো জেলা পাওয়া যায়নি
              </div>
            ) : (
              filteredDistricts.map((d) => {
                const checked = selectedDistricts.includes(d.bn);
                return (
                  <button
                    key={d.en}
                    type="button"
                    onClick={() => toggleDistrict(d.bn)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                      checked
                        ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200'
                        : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                    }`}
                  >
                    <span className="truncate">
                      {d.bn} <span className="text-[10px] text-slate-400 font-normal">({d.en})</span>
                    </span>
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        checked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
