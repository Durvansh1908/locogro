'use client';

import React, { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';
import { SupportedLanguage, getStoredLanguage, setStoredLanguage } from '../utils/translations';

export default function LanguageSelector() {
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>('en');

  useEffect(() => {
    setCurrentLang(getStoredLanguage());

    const handleLangChange = (e: any) => {
      if (e.detail) {
        setCurrentLang(e.detail);
      }
    };

    window.addEventListener('locogro_language_changed', handleLangChange);
    return () => window.removeEventListener('locogro_language_changed', handleLangChange);
  }, []);

  const handleSelect = (lang: SupportedLanguage) => {
    setCurrentLang(lang);
    setStoredLanguage(lang);
  };

  return (
    <div className="inline-flex items-center bg-slate-100 hover:bg-slate-200/80 p-0.5 rounded-full border border-slate-300 shadow-sm transition text-[11px] font-bold">
      <div className="px-1.5 py-0.5 text-slate-500 flex items-center gap-1">
        <Globe className="w-3.5 h-3.5 text-emerald-600" />
      </div>

      <button
        type="button"
        onClick={() => handleSelect('en')}
        className={`px-2 py-0.5 rounded-full transition ${
          currentLang === 'en'
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'text-slate-700 hover:text-slate-900'
        }`}
      >
        EN
      </button>

      <button
        type="button"
        onClick={() => handleSelect('hi')}
        className={`px-2 py-0.5 rounded-full transition ${
          currentLang === 'hi'
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'text-slate-700 hover:text-slate-900'
        }`}
      >
        हिंदी
      </button>

      <button
        type="button"
        onClick={() => handleSelect('mr')}
        className={`px-2 py-0.5 rounded-full transition ${
          currentLang === 'mr'
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'text-slate-700 hover:text-slate-900'
        }`}
      >
        मराठी
      </button>
    </div>
  );
}
