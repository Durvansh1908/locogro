/**
 * Helper utility for dynamic public storefront URLs and QR code destinations.
 * Supports configurable public domain (NEXT_PUBLIC_APP_URL), LAN IP access (e.g. 192.168.x.x),
 * and safe clipboard copying across secure and non-secure (HTTP LAN) contexts.
 */

export const DEFAULT_LAN_BASE_URL = 'http://192.168.0.102:3001';

export function getPublicBaseUrl(): string {
  // 1. User-configured custom network IP stored in browser
  if (typeof window !== 'undefined') {
    try {
      const customLanIp = localStorage.getItem('locogro_custom_lan_ip');
      if (customLanIp && customLanIp.trim()) {
        const cleanIp = customLanIp.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
        const port = cleanIp.includes(':') ? '' : ':3001';
        return `http://${cleanIp}${port}`;
      }
    } catch (e) {}
  }

  // 2. In browser context: if currently accessed via LAN IP or public domain, use current origin
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin.replace(/\/+$/, '');
    if (!origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      return origin;
    }
  }

  // 3. Configured environment variable (e.g., https://locogro.in or http://192.168.x.x:3001)
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl.replace(/\/+$/, '');
  }

  return DEFAULT_LAN_BASE_URL;
}

export function getStorefrontUrl(shopCodeOrId: string): string {
  const base = getPublicBaseUrl();
  const raw = (shopCodeOrId || '').trim();
  if (!raw) return base ? `${base}/store` : '/store';
  const clean = encodeURIComponent(raw);
  return base ? `${base}/store/${clean}` : `/store/${clean}`;
}

export function isLocalhostOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

/**
 * Robust copy-to-clipboard helper that works in both HTTPS contexts
 * and HTTP LAN contexts (e.g., http://192.168.1.5:3000) where
 * navigator.clipboard might be restricted by the browser.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  // 1. Modern Clipboard API
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      // Fall through to fallback
    }
  }

  // 2. Legacy fallback for HTTP / non-secure contexts
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    textArea.setAttribute('readonly', '');
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    console.warn('Clipboard copy failed:', err);
    return false;
  }
}
