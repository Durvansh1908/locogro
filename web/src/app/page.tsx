'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Receipt,
  ScanLine,
  CalendarClock,
  Sparkles,
  Mic,
  ArrowRight,
  CheckCircle2,
  PhoneCall,
  ShieldCheck,
  TrendingUp,
  Clock,
  Zap,
  ShoppingBag,
  Smartphone
} from 'lucide-react';

export default function LandingPage() {
  const [storeName, setStoreName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName || !phone) return;
    setSubmitted(true);
  };

  const features = [
    {
      icon: MessageSquare,
      color: 'bg-emerald-500 text-white',
      badge: 'P0 Core',
      title: 'WhatsApp 3-Step Storefront',
      desc: 'Customers tap your single catalog link, browse items in <2s, and send structured orders straight to your WhatsApp. Zero app install needed.',
      highlight: 'Order round-trip in <30 seconds with 0 customer typing'
    },
    {
      icon: ScanLine,
      color: 'bg-blue-600 text-white',
      badge: 'P0 Core',
      title: 'Rapid OCR Invoice Scanner',
      desc: 'Snap a photo of your wholesale or distributor bill (Metro, Udaan, local mandi). AI extracts line items, quantities, costs, and batch codes in <10 seconds.',
      highlight: 'One-tap "Approve" increments POS & live WhatsApp catalog simultaneously'
    },
    {
      icon: Receipt,
      color: 'bg-amber-600 text-white',
      badge: 'P0 Core',
      title: 'Digital Udhaar Khata + 1-Tap UPI',
      desc: 'Per-customer running balance with immutable entries. Send WhatsApp payment reminders pre-filled with zero-fee NPCI UPI deep links (GPay/PhonePe).',
      highlight: 'Zero per-message cost & linked adjustment entries (no disputes)'
    },
    {
      icon: CalendarClock,
      color: 'bg-purple-600 text-white',
      badge: 'P0 Core',
      title: 'Smart Expiry & FIFO Tracker',
      desc: 'Undated bulk sacks (atta, wheat, sugar, dal) auto-calculate expiry dates from purchase dates using our Kirana shelf-life table. FIFO nudges avoid spoilage.',
      highlight: 'Cut unsold expired stock losses by ≥15%'
    },
    {
      icon: Sparkles,
      color: 'bg-pink-600 text-white',
      badge: 'P1 AI Engine',
      title: 'Instant AI Substitutions ("Option B")',
      desc: 'When an ordered item is at 0 stock, the AI proposes an instant substitute under 4 strict rules: same category, live stock > 0, price ±15%, and matching pack size.',
      highlight: 'Interactive WhatsApp card prevents lost grocery sales'
    },
    {
      icon: Mic,
      color: 'bg-indigo-600 text-white',
      badge: 'P1 Voice POS',
      title: 'Speech-to-Billing Voice POS',
      desc: 'Wear a Bluetooth earpiece and speak items naturally in Hinglish ("add 2 packet tata salt aur 1kg chini"). Rapid fuzzy matching creates bills hands-free.',
      highlight: 'Over 85% match rate on Kirana slang & vernacular terms'
    }
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-slate-50 pt-12 pb-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-300 text-emerald-800 text-xs font-semibold">
              <Zap className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
              Built for Indian Kirana Stores &amp; Neighborhood Customers
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-950 tracking-tight leading-[1.15]">
              Turn WhatsApp into your Kirana’s <span className="text-emerald-600">fastest checkout counter.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed">
              Customers won’t install another grocery app, but they live on WhatsApp. 
              LocoGro digitizes your bills, wholesale stock inward, undated bulk expiry, and customer Udhaar with zero customer login.
            </p>

            {/* Quick Action CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/store/shop_12345"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3.5 rounded-2xl shadow-lg shadow-emerald-600/25 transition active:scale-[0.98]"
              >
                <ShoppingBag className="w-4 h-4" />
                Try Customer WhatsApp Storefront
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/demo"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm px-6 py-3.5 rounded-2xl shadow-md transition active:scale-[0.98]"
              >
                <Smartphone className="w-4 h-4 text-emerald-400" />
                Launch Shopkeeper POS Demo
              </Link>
            </div>

            {/* Micro proof badges */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-medium">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Zero app install for customers
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Zero per-message SMS costs (UPI deep links)
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Offline-first Android sync
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Bar */}
      <section className="bg-slate-900 text-white py-10 border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="p-4">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400">&lt; 30s</div>
              <div className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">Average checkout time via WhatsApp</div>
            </div>
            <div className="p-4">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400">70%</div>
              <div className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">Paper khata replaced in 30 days</div>
            </div>
            <div className="p-4">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400">20%</div>
              <div className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">Fewer stockout cancellations via AI</div>
            </div>
            <div className="p-4">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400">&lt; ₹30/mo</div>
              <div className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">API cost per shopkeeper at 10 scans/day</div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Core Features Showcase */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold tracking-widest uppercase text-emerald-600">The LocoGro Advantage</h2>
            <p className="text-3xl sm:text-4xl font-black text-slate-900 mt-2">
              Engineered for the realities of Indian neighborhood retail
            </p>
            <p className="text-sm text-slate-600 mt-3">
              Unlike desktop-heavy software (Vyapar, Marg), LocoGro puts WhatsApp and high-speed Android tools in the palm of your hand.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((f, idx) => (
              <div
                key={idx}
                className="group relative bg-slate-50/80 rounded-3xl p-7 border border-slate-200/80 hover:border-emerald-500/50 hover:bg-white hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-2xl ${f.color} flex items-center justify-center shadow-sm`}>
                      <f.icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold tracking-wide uppercase px-2.5 py-1 rounded-full bg-slate-200/70 text-slate-700">
                      {f.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {f.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                    {f.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{f.highlight}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step Visual Workflow */}
      <section className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-14">
            <h2 className="text-xs font-bold tracking-widest uppercase text-emerald-600">Simple 3-Step Flow</h2>
            <p className="text-3xl font-black text-slate-900 mt-2">Zero Customer Onboarding Friction</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-sm flex items-center justify-center mb-4">
                1
              </div>
              <h4 className="font-bold text-base text-slate-900">Share Catalog Link Once</h4>
              <p className="text-sm text-slate-600 mt-2">
                Pin your unique store link (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded text-emerald-700 font-mono">locogro.in/store/your-shop</code>) in your WhatsApp Business profile or broadcast list.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-sm flex items-center justify-center mb-4">
                2
              </div>
              <h4 className="font-bold text-base text-slate-900">Customer Sends WhatsApp Cart</h4>
              <p className="text-sm text-slate-600 mt-2">
                Customer taps items, reviews in cart, and clicks &quot;Send via WhatsApp&quot;. Order arrives formatted with names, pack sizes, and total.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-sm flex items-center justify-center mb-4">
                3
              </div>
              <h4 className="font-bold text-base text-slate-900">1-Tap Bill &amp; UPI Collect</h4>
              <p className="text-sm text-slate-600 mt-2">
                Shopkeeper packs in Android app, clicks &quot;Generate Bill&quot;. A digital bill and zero-fee UPI deep link are sent right back to customer&apos;s chat.
              </p>
            </div>
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 text-emerald-700 hover:text-emerald-800 font-bold text-sm underline underline-offset-4"
            >
              See this entire sequence in the interactive Shopkeeper POS Demo &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Shopkeeper Partner Signup Form */}
      <section id="waitlist" className="py-20 bg-white border-t border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-3xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative z-10">
              <span className="text-xs font-bold tracking-wider uppercase text-emerald-400">Join Pilot Program</span>
              <h3 className="text-2xl sm:text-3xl font-black mt-2">
                Upgrade Your Kirana Store With LocoGro
              </h3>
              <p className="text-sm text-slate-300 mt-2 max-w-lg">
                Get early access to the Android App, your free WhatsApp storefront link, and wholesale bill OCR scanner.
              </p>

              {submitted ? (
                <div className="mt-8 bg-emerald-950/80 border border-emerald-500/40 rounded-2xl p-6 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                  <h4 className="font-bold text-lg text-emerald-200">Dhanyavaad! We received your request.</h4>
                  <p className="text-xs text-slate-300">
                    Our local onboarding specialist will contact you on WhatsApp at <span className="text-emerald-400 font-mono">{phone}</span> within 24 hours.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Kirana / Store Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Radhey Shyam Kirana Store"
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500 placeholder:text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">WhatsApp Mobile Number</label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500 placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">City / Market Area</label>
                    <input
                      type="text"
                      placeholder="e.g. Gurugram, Sector 14"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500 placeholder:text-slate-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-sm py-3.5 px-6 rounded-xl transition active:scale-[0.99] shadow-lg shadow-emerald-500/20"
                  >
                    Request Free WhatsApp Kirana Setup
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
