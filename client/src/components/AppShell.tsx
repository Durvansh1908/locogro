'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import AppHeaderNav from './AppHeaderNav';
import { TRANSLATIONS, SupportedLanguage, getStoredLanguage } from '../utils/translations';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPosPage = pathname === '/demo';
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>('en');

  useEffect(() => {
    setCurrentLang(getStoredLanguage());
    const handleLangChange = (e: any) => {
      if (e?.detail) setCurrentLang(e.detail);
      else setCurrentLang(getStoredLanguage());
    };
    window.addEventListener('locogro_language_changed', handleLangChange);
    return () => window.removeEventListener('locogro_language_changed', handleLangChange);
  }, []);

  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;

  // The Shopkeeper POS Dashboard (/demo) has its own professional admin dashboard layout
  // with a collapsible left sidebar, compact admin header, and no marketing footer.
  if (isPosPage) {
    return <main className="flex-1 min-h-screen bg-slate-100 flex flex-col">{children}</main>;
  }

  // Standard public layout for Customer Storefront, Landing Page, Login, Register, etc.
  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <img
              src="/locogro-logo.jpg"
              alt="LocoGro Logo"
              className="w-10 h-10 rounded-xl object-cover shadow-md shadow-emerald-600/20 ring-1 ring-emerald-500/30 group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-lg text-slate-900 tracking-tight flex items-center gap-1.5">
                LocoGro <span className="text-xs px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">{t.kiranaOs}</span>
              </span>
              <span className="text-[10px] text-slate-500 font-medium leading-none">{t.tagline}</span>
            </div>
          </Link>

          <AppHeaderNav />
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-slate-900 text-slate-400 py-10 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/locogro-logo.jpg"
              alt="LocoGro Logo"
              className="w-8 h-8 rounded-lg object-cover shadow-sm ring-1 ring-emerald-500/20"
            />
            <p className="text-slate-300 font-semibold">LocoGro Kirana Platform &copy; 2026</p>
            <span className="text-slate-500">|</span>
            <p className="text-slate-400">
              {currentLang === 'mr' ? 'भारतीय किराणा दुकानदार आणि ग्राहकांसाठी खास तयार केले' : currentLang === 'hi' ? 'भारतीय किराना दुकानदारों और ग्राहकों के लिए विशेष रूप से निर्मित' : 'Made for Indian Kirana Shopkeepers & Neighborhoods'}
            </p>
          </div>
          <div className="flex gap-6 text-slate-400">
            <span>NPCI UPI Compliant</span>
            <span>•</span>
            <span>WhatsApp Business Cloud API</span>
            <span>•</span>
            <span>Zero App Install for Customers</span>
          </div>
        </div>
      </footer>
    </>
  );
}
