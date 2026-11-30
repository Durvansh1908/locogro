import './globals.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Store, ShoppingBag, Smartphone, Sparkles } from 'lucide-react';

export const viewport: Viewport = {
  themeColor: '#16A34A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: 'LocoGro — WhatsApp-First Kirana Commerce & Operations Platform',
  description: 'Billing, OCR Invoices, Digital Udhaar Khata, and WhatsApp Catalog for Indian Kirana Stores.',
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xl shadow-sm">
                LG
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-lg text-slate-900 tracking-tight flex items-center gap-1.5">
                  LocoGro <span className="text-xs px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">Kirana OS</span>
                </span>
                <span className="text-[10px] text-slate-500 font-medium leading-none">WhatsApp-First Kirana Tech</span>
              </div>
            </Link>

            <nav className="flex items-center gap-3 sm:gap-6 text-sm font-medium">
              <Link 
                href="/store/shop_12345" 
                className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-100"
              >
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline">Customer</span> Storefront
              </Link>

              <Link 
                href="/demo" 
                className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-100"
              >
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span>Shopkeeper POS Demo</span>
              </Link>

              <Link 
                href="/#waitlist" 
                className="hidden md:inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-xl text-xs transition shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Partner With Us
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-slate-900 text-slate-400 py-10 border-t border-slate-800 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
                LG
              </div>
              <p className="text-slate-300 font-semibold">LocoGro Kirana Platform &copy; 2026</p>
              <span className="text-slate-500">|</span>
              <p className="text-slate-400">Made for Indian Kirana Shopkeepers &amp; Neighborhoods</p>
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
      </body>
    </html>
  );
}
