import './globals.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Store, ShoppingBag, Smartphone, Sparkles } from 'lucide-react';
import AppShell from '../components/AppShell';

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
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
