'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  Camera,
  X,
  AlertCircle,
  CheckCircle2,
  MapPin,
  Package,
  ArrowRight,
  Upload,
  RefreshCw,
  QrCode,
  ShieldCheck,
} from 'lucide-react';

interface ShopQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToManual?: () => void;
}

export function ShopQrScannerModal({
  isOpen,
  onClose,
  onSwitchToManual,
}: ShopQrScannerModalProps) {
  const router = useRouter();
  const [scannerStarted, setScannerStarted] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [matchedShop, setMatchedShop] = useState<any>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const scannerRef = useRef<any>(null);
  const containerId = 'locogro-qr-reader-container';

  // Helper to extract Shop Code or Shop ID from raw scanned text
  const extractShopIdentifier = (raw: string): string => {
    const text = String(raw).trim();

    // Check if it's a URL like http://.../store/LG-7F3K9P
    const urlMatch = text.match(/\/store\/([^/?#]+)/i);
    if (urlMatch && urlMatch[1]) {
      return decodeURIComponent(urlMatch[1]).trim();
    }

    // Check if it contains an LG-XXXXXX code anywhere in the text
    const codeMatch = text.match(/\bLG-[2-9A-Z]{6}\b/i);
    if (codeMatch && codeMatch[0]) {
      return codeMatch[0].toUpperCase();
    }

    return text;
  };

  const handleLookupScannedCode = async (identifier: string) => {
    setIsProcessing(true);
    setLookupError(null);
    setMatchedShop(null);

    try {
      const res = await fetch(`/api/v1/shopkeeper/lookup?code=${encodeURIComponent(identifier)}`);
      const data = await res.json();

      if (res.ok && data.success && data.shop) {
        setMatchedShop(data.shop);
      } else {
        if (data.is_inactive) {
          setLookupError(data.error || 'This store is currently inactive.');
        } else {
          setLookupError(data.error || `No registered shop found for code "${identifier}".`);
        }
      }
    } catch (err: any) {
      setLookupError('Could not verify shop details. Please check your internet connection.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Start Html5Qrcode camera
  const startCamera = async () => {
    setCameraError(null);
    setLookupError(null);
    setMatchedShop(null);

    try {
      const { Html5Qrcode } = await import('html5-qrcode');

      if (scannerRef.current) {
        try {
          await scannerRef.current.stop();
        } catch {}
      }

      const html5QrCode = new Html5Qrcode(containerId);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        async (decodedText) => {
          // Success callback
          try {
            await html5QrCode.stop();
          } catch {}
          setScannerStarted(false);

          const token = extractShopIdentifier(decodedText);
          await handleLookupScannedCode(token);
        },
        () => {
          // Frame tick error (normal during scanning)
        }
      );

      setScannerStarted(true);
    } catch (err: any) {
      console.warn('QR Camera initialization error:', err);
      const msg = err?.message || String(err);
      if (msg.includes('NotAllowedError') || msg.includes('Permission denied')) {
        setCameraError('Camera access was denied. Please allow camera access in your browser settings, or enter the Shop Code manually.');
      } else if (msg.includes('NotFoundError') || msg.includes('DevicesNotFoundError')) {
        setCameraError('No camera detected on this device. Please enter the Shop Code manually or upload a QR image.');
      } else {
        setCameraError('Unable to start camera stream. You can upload an image of the QR code or enter the Shop Code manually.');
      }
      setScannerStarted(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch {}
    }
    setScannerStarted(false);
  };

  // Handle file upload of QR image
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setCameraError(null);
    setLookupError(null);

    try {
      if (scannerRef.current && scannerStarted) {
        try {
          await scannerRef.current.stop();
        } catch {}
        setScannerStarted(false);
      }

      let decodedText = '';

      // 1. Try native browser BarcodeDetector first (handles posters, screenshots & high-res QR images reliably)
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
          const bitmap = await createImageBitmap(file);
          const barcodes = await detector.detect(bitmap);
          if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
            decodedText = barcodes[0].rawValue;
          }
        } catch {}
      }

      // 2. Fallback to Html5Qrcode.scanFile(file, false)
      if (!decodedText) {
        const { Html5Qrcode } = await import('html5-qrcode');
        const tempScanner = new Html5Qrcode(containerId);
        decodedText = await tempScanner.scanFile(file, false);
      }

      const token = extractShopIdentifier(decodedText);
      await handleLookupScannedCode(token);
    } catch (err: any) {
      setLookupError('Could not find a valid QR code in the uploaded image. Please try another photo or enter the Shop Code manually.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle modal open/close lifecycle
  useEffect(() => {
    if (isOpen) {
      // Auto-attempt starting camera when opened
      const timer = setTimeout(() => {
        startCamera();
      }, 200);
      return () => clearTimeout(timer);
    } else {
      stopCamera();
      setMatchedShop(null);
      setLookupError(null);
      setCameraError(null);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const handleConfirmShop = () => {
    if (!matchedShop) return;
    if (typeof window !== 'undefined') {
      localStorage.setItem('locogro_active_shop_id', matchedShop.shopkeeper_id);
      localStorage.setItem('locogro_active_shop_code', matchedShop.shop_code);
    }
    stopCamera();
    onClose();
    router.push(`/store/${matchedShop.shop_code || matchedShop.shopkeeper_id}`);
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopCamera();
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden text-slate-900 animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 flex items-center justify-center">
              <Camera className="w-4 h-4 text-emerald-200" />
            </div>
            <div>
              <h3 className="text-base font-black leading-tight">Scan Shop QR Code</h3>
              <p className="text-[11px] text-emerald-200 font-medium">
                Point camera at store standee or poster
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-xl bg-emerald-900/60 hover:bg-emerald-900 text-emerald-200 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Matched Shop Confirmation Screen */}
          {matchedShop ? (
            <div className="p-4 rounded-2xl bg-emerald-50/90 border-2 border-emerald-500/60 space-y-3 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-start justify-between">
                <div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-emerald-800 tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> QR Code Verified
                  </div>
                  <h4 className="text-xl font-black text-slate-950 mt-1">
                    {matchedShop.store_name}
                  </h4>
                  <div className="text-xs text-slate-600 flex items-center gap-1 mt-1 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span>{matchedShop.address || 'Local Market'}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="px-2.5 py-1 rounded-xl bg-white border border-emerald-300 text-xs font-mono font-black text-emerald-900 shadow-sm">
                    {matchedShop.shop_code}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-200 flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-bold text-slate-900">
                  <Package className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{matchedShop.product_count} products live</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  Owner: {matchedShop.owner_name}
                </span>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleConfirmShop}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition"
                >
                  <span>Confirm &amp; Shop at This Store</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMatchedShop(null);
                    startCamera();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs transition"
                >
                  Scan a Different QR Code
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Scanner Video Area */}
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-square flex items-center justify-center border-2 border-slate-200">
                <div id={containerId} className="w-full h-full" />

                {isProcessing && (
                  <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-white z-20 space-y-2">
                    <div className="w-8 h-8 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-xs font-bold">Verifying Shop Code...</span>
                  </div>
                )}

                {/* Reticle Overlay when scanning */}
                {scannerStarted && !isProcessing && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-56 h-56 border-2 border-emerald-400/80 rounded-2xl relative">
                      <div className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                      <div className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                      <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />
                      <div className="absolute inset-x-2 top-1/2 h-0.5 bg-emerald-400/60 shadow-[0_0_8px_#34d399] animate-pulse" />
                    </div>
                  </div>
                )}
              </div>

              {/* Camera Error / Permission Notice */}
              {cameraError && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-1">
                    <div className="font-bold text-slate-900">Camera Unavailable</div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">{cameraError}</p>
                    <div className="pt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={startCamera}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retry Camera</span>
                      </button>
                      {onSwitchToManual && (
                        <button
                          type="button"
                          onClick={() => {
                            stopCamera();
                            onClose();
                            onSwitchToManual();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-xs hover:bg-amber-100 transition"
                        >
                          <QrCode className="w-3 h-3" />
                          <span>Enter Code Manually</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Scanned Lookup Error */}
              {lookupError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-bold text-rose-950">{lookupError}</div>
                    <p className="text-[11px] text-rose-700 mt-0.5">
                      Please check the poster or enter the Shop Code manually.
                    </p>
                  </div>
                </div>
              )}

              {/* Alternatives & Fallbacks */}
              <div className="pt-1 flex flex-col sm:flex-row items-center gap-2">
                <label className="w-full sm:w-1/2 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition text-center">
                  <Upload className="w-3.5 h-3.5 text-slate-600" />
                  <span>Upload QR Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {onSwitchToManual && (
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      onClose();
                      onSwitchToManual();
                    }}
                    className="w-full sm:w-1/2 py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Enter Code Manually</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ShopQrScannerModal;
