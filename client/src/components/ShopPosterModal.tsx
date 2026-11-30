'use client';

import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Printer,
  Download,
  Copy,
  Check,
  Share2,
  Store,
  MapPin,
  Sparkles,
  Smartphone,
  ShieldCheck,
  FileDown,
  Layout,
  CreditCard,
} from 'lucide-react';
import { Shopkeeper } from '../../../shared/types';
import { getStorefrontUrl, copyToClipboard } from '../utils/storeUrl';

interface ShopPosterModalProps {
  shop: Shopkeeper;
  isOpen: boolean;
  onClose: () => void;
}

export function ShopPosterModal({ shop, isOpen, onClose }: ShopPosterModalProps) {
  const [posterFormat, setPosterFormat] = useState<'a4' | 'card'>('a4');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrSvg, setQrSvg] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isGenerating, setIsGenerating] = useState(true);
  const posterRef = useRef<HTMLDivElement>(null);

  const shopCode = shop?.shop_code || 'LG-7F3K9P';
  const shopName = shop?.store_name || 'Local Grocery Store';
  const shopAddress = shop?.address ? `${shop.address}${shop.city ? ', ' + shop.city : ''}` : 'Local Area Market';

  // Construct permanent storefront URL dynamically using configured public base URL
  const [publicStoreUrl, setPublicStoreUrl] = useState('');

  useEffect(() => {
    setPublicStoreUrl(getStorefrontUrl(shopCode));
  }, [shopCode]);

  // Generate real, high-resolution QR code
  useEffect(() => {
    if (!isOpen || !publicStoreUrl) return;

    setIsGenerating(true);
    const generateCodes = async () => {
      try {
        const dataUrl = await QRCode.toDataURL(publicStoreUrl, {
          width: 600,
          margin: 3,
          errorCorrectionLevel: 'H',
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        });
        const svg = await QRCode.toString(publicStoreUrl, {
          type: 'svg',
          margin: 3,
          errorCorrectionLevel: 'H',
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        });
        setQrDataUrl(dataUrl);
        setQrSvg(svg);
      } catch (err) {
        console.error('QR Generation failed:', err);
      } finally {
        setIsGenerating(false);
      }
    };

    generateCodes();
  }, [isOpen, publicStoreUrl]);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    const success = await copyToClipboard(shopCode);
    if (success) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyLink = async () => {
    const success = await copyToClipboard(publicStoreUrl);
    if (success) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleChangeIp = () => {
    if (typeof window === 'undefined') return;
    const current = localStorage.getItem('locogro_custom_lan_ip') || '192.168.0.102';
    const newIp = window.prompt('Enter your Laptop Wi-Fi or Hotspot IPv4 address (run "ipconfig" in cmd, e.g. 192.168.43.15):', current);
    if (newIp !== null) {
      if (newIp.trim()) {
        localStorage.setItem('locogro_custom_lan_ip', newIp.trim());
      } else {
        localStorage.removeItem('locogro_custom_lan_ip');
      }
      setPublicStoreUrl(getStorefrontUrl(shopCode));
    }
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${shopName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${shopCode}_qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${shopName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${shopCode}_qr.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Shop Online at ${shopName}`,
          text: `Order fresh groceries and daily essentials directly from ${shopName} on LocoGro using Shop Code ${shopCode}!`,
          url: publicStoreUrl,
        });
        return;
      } catch (e) {}
    }
    handleCopyLink();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      {/* Print Stylesheet applied specifically for window.print() */}
      <style jsx global>{`
        @media print {
          @page {
            size: auto;
            margin: 10mm;
          }
          body * {
            visibility: hidden !important;
          }
          #locogro-printable-poster,
          #locogro-printable-poster * {
            visibility: visible !important;
          }
          #locogro-printable-poster {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border: 2px solid #0f172a !important;
            margin: 0 auto !important;
            padding: 24px !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
        }
      `}</style>

      {/* Main Modal Card */}
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <span>Printable Shop Standee &amp; Poster</span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Ready to Stick
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                Hang outside your counter or shopfront so customers can scan and order instantly
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-2xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
            title="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar Controls */}
        <div className="px-6 py-3 bg-slate-800/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Format Toggle: A4 Standee vs Counter Card */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-700">
            <button
              onClick={() => setPosterFormat('a4')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                posterFormat === 'a4'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layout className="w-3.5 h-3.5" />
              <span>A4 Retail Poster</span>
            </button>
            <button
              onClick={() => setPosterFormat('card')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                posterFormat === 'card'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Counter Sticker / Card</span>
            </button>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
              title="Copy public Shop Code"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copied Code!' : `Code: ${shopCode}`}</span>
            </button>

            <button
              onClick={handleChangeIp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 text-amber-300 font-bold border border-slate-700 transition"
              title="Set or change Laptop Wi-Fi / Hotspot IP for mobile scanning"
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
              <span>Network IP</span>
            </button>

            <button
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
              title="Download high-resolution PNG QR"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>PNG QR</span>
            </button>

            <button
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
              title="Download Vector SVG QR"
            >
              <FileDown className="w-3.5 h-3.5 text-sky-400" />
              <span>SVG QR</span>
            </button>

            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
              title="Share store link"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Share</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black shadow-md transition active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Print Poster Now</span>
            </button>
          </div>
        </div>

        {/* Poster Preview Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-950 flex justify-center items-center">
          {/* THE PRINTABLE POSTER CONTAINER */}
          <div
            id="locogro-printable-poster"
            ref={posterRef}
            className={`w-full bg-white text-slate-950 rounded-3xl shadow-2xl transition-all duration-200 relative flex flex-col items-center justify-between text-center border-4 border-slate-900 ${
              posterFormat === 'a4'
                ? 'max-w-[480px] min-h-[640px] p-6 sm:p-8'
                : 'max-w-[380px] min-h-[460px] p-5 sm:p-6'
            }`}
          >
            {/* Top Brand Banner */}
            <div className="w-full pb-4 border-b-2 border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-left">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
                  LG
                </div>
                <div>
                  <div className="text-[11px] font-black tracking-tight text-slate-900 uppercase">
                    LocoGro • Kirana OS
                  </div>
                  <div className="text-[9px] font-bold text-emerald-700 flex items-center gap-1">
                    <ShieldCheck className="w-2.5 h-2.5" /> Verified Local Kirana
                  </div>
                </div>
              </div>

              <div className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-black text-slate-800 uppercase tracking-wider">
                Store ID: {shopCode}
              </div>
            </div>

            {/* Prominent Shop Name Header */}
            <div className="my-4 w-full">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight uppercase leading-tight line-clamp-2">
                {shopName}
              </h1>
              <div className="text-xs text-slate-600 font-semibold mt-1 flex items-center justify-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span className="line-clamp-1">{shopAddress}</span>
              </div>
            </div>

            {/* Instruction Call to Action */}
            <div className="mb-2">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-700 text-white text-xs font-black tracking-wide uppercase shadow-sm">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>SCAN TO SHOP ONLINE</span>
              </div>
              <p className="text-[11px] text-slate-600 font-bold mt-1.5">
                Browse Products • Check Availability • Order from Our Store
              </p>
            </div>

            {/* QR Code Container with guaranteed Quiet Zone */}
            <div className="my-2 p-3 bg-white rounded-2xl border-2 border-slate-900 shadow-md inline-block">
              {isGenerating || !qrDataUrl ? (
                <div className="w-48 h-48 flex items-center justify-center text-slate-400 font-bold text-xs animate-pulse">
                  Generating High-Res QR...
                </div>
              ) : (
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${shopName} storefront`}
                  className="w-44 h-44 sm:w-52 sm:h-52 object-contain select-none"
                />
              )}
            </div>

            {/* Prominent Public Shop Code Display */}
            <div className="my-3 w-full bg-slate-50 border-2 border-slate-900 rounded-2xl p-3">
              <div className="text-[10px] uppercase font-black text-slate-500 tracking-wider">
                Unique Shop Code for Manual Entry
              </div>
              <div className="text-2xl sm:text-3xl font-mono font-black text-slate-950 tracking-wider my-0.5">
                {shopCode}
              </div>
              <div className="text-[10px] text-slate-600 font-semibold">
                Can&apos;t scan? Visit <span className="font-bold text-slate-900">locogro.in</span> &amp; enter this code
              </div>
            </div>

            {/* Bottom Retail Standee Badges */}
            <div className="w-full pt-3 border-t-2 border-slate-100 flex items-center justify-around text-[9px] font-extrabold text-slate-700">
              <span className="flex items-center gap-1">⚡ Instant WhatsApp Order</span>
              <span>•</span>
              <span className="flex items-center gap-1">🛵 Fast Local Delivery</span>
              <span>•</span>
              <span className="flex items-center gap-1">💵 UPI &amp; Cash Accepted</span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Store Link: <code className="text-emerald-400 font-mono">{publicStoreUrl}</code></span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition flex items-center gap-1"
            >
              {copiedLink ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedLink ? 'Copied Link' : 'Copy Link'}</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ShopPosterModal;
