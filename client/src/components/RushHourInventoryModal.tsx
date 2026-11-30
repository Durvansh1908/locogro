'use client';

import React from 'react';
import { Mic, Smartphone, ScanLine, CalendarClock, AlertTriangle } from 'lucide-react';

interface RushHourInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RushHourInventoryModal({ isOpen, onClose }: RushHourInventoryModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-100 relative my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-[10px] font-black uppercase tracking-wider">
                Kirana Workflow Architecture
              </span>
              <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg text-[10px] font-black uppercase tracking-wider">
                Peak Rush Hours
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-2">
              भीड़ के समय Inventory कैसे Manage होती है?
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              How LocoGro eliminates manual typing and keeps inventory 100% synchronized during 8-10 AM &amp; 7-9 PM peak counter rush.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold shrink-0 transition"
          >
            ✕
          </button>
        </div>

        {/* 5 Core Pillars */}
        <div className="mt-5 space-y-3.5">
          {/* Pillar 1: Hands-Free Voice POS */}
          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Mic className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-slate-900">
                  1. Voice-Activated POS Billing (Tab 5)
                </h4>
                <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-2 py-0.5 rounded-full">
                  Zero Keyboard Typing
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                दुकानदार सामान थैली में डालते-डालते सिर्फ माइक बटन दबाकर बोलता है: <span className="font-bold text-slate-800">&quot;2 packet Amul Taaza, 1kg Chini&quot;</span>. आइटम तुरंत बिल में जुड़ जाता है और स्टॉक अपने आप कम हो जाता है। बारकोड स्कैन या टाइप करने की कोई ज़रूरत नहीं।
              </p>
            </div>
          </div>

          {/* Pillar 2: WhatsApp Pre-Orders & Click-and-Collect */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-slate-900">
                  2. WhatsApp Click-and-Collect &bull; AI Substitution (Tab 1)
                </h4>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                  Queue Elimination
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                ग्राहक लाइन में खड़े होने के बजाय WhatsApp पर ऑर्डर भेजते हैं। दुकानदार सुबह या शाम की भीड़ से पहले बैग पैक करके रख देता है। यदि कोई स्टॉक समाप्त हो, तो <strong>Option B 4-Rule AI Substitution</strong> तुरंत WhatsApp पर सब्स्टीट्यूट अप्रूव करवा लेती है।
              </p>
            </div>
          </div>

          {/* Pillar 3: Post-Rush Wholesale OCR Sync */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/80 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <ScanLine className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-slate-900">
                  3. Post-Rush Wholesale Bill OCR (Tab 3)
                </h4>
                <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded-full">
                  No Data Entry During Rush
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                भीड़ के समय कभी नया स्टॉक एंट्री नहीं करना पड़ता। जब रश खत्म होता है, Metro / Udaan / Mandi के होलसेल पर्ची की <strong>एक फोटो</strong> खींचते ही 30+ प्रोडक्ट्स का स्टॉक और MRP 8 सेकंड में डेटाबेस में अपडेट हो जाता है।
              </p>
            </div>
          </div>

          {/* Pillar 4: 1-Tap Loose Staples & Smart FIFO */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-slate-900">
                  4. 1-Tap Staples &amp; FIFO Expiry Queue (Tab 4)
                </h4>
                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                  Loose Items
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                खुले सामान (आटा, चावल, दाल, चीनी) के लिए 1-टैप क्विक बटन्स हैं। स्मार्ट एक्सपायरी ट्रैकर में सारी आइटम्स <strong>Soonest Expiry First</strong> सॉर्ट होती हैं, जिससे पहले पुराना बैच बिकता है और नुकसान नहीं होता।
              </p>
            </div>
          </div>

          {/* Pillar 5: Low-Stock & Out-of-Stock Guardrails */}
          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-slate-900">
                  5. Low-Stock &amp; Out-of-Stock Guardrails
                </h4>
                <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full">
                  Overselling Prevention
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                जैसे ही स्टॉक 10 या 5 यूनिट से कम होता है, स्क्रीन पर हाई-कंट्रास्ट अलर्ट्स आते हैं और वॉयस POS पर चेतावनी दिखती है ताकि दुकानदार को पता चल सके कि शेल्फ खाली हो रही है।
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-xl shadow-md transition active:scale-95"
          >
            समझ गया &bull; Back to Digital Udhaar
          </button>
        </div>
      </div>
    </div>
  );
}
