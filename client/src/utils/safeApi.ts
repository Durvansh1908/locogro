/**
 * Safe API client utility for LocoGro / LocoGro
 * Handles valid JSON, HTML error pages, non-JSON 500 errors, network failures,
 * and extracts meaningful error messages without crashing the frontend.
 */

export interface SafeApiResponse<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
  message?: string;
}

export async function safeFetchJson<T = any>(
  url: string,
  options?: RequestInit
): Promise<SafeApiResponse<T>> {
  try {
    const response = await fetch(url, options);
    const responseText = await response.text();

    let result: any = null;
    try {
      result = responseText && responseText.trim() ? JSON.parse(responseText) : {};
    } catch {
      // Non-JSON response (e.g. HTML 500 Internal Server Error or plain text)
      const cleanSnippet = responseText
        ? responseText.replace(/<[^>]*>?/gm, '').trim().slice(0, 120)
        : '';
      const fallbackMsg = cleanSnippet || `HTTP ${response.status} error`;
      return {
        ok: false,
        status: response.status,
        data: null,
        error: `Server error (HTTP ${response.status}): ${fallbackMsg}`,
        message: `Server returned an invalid response (HTTP ${response.status}).`,
      };
    }

    if (!response.ok) {
      const errMsg =
        result?.message ||
        result?.error ||
        result?.details ||
        `Request failed with status code ${response.status}`;
      return {
        ok: false,
        status: response.status,
        data: result,
        error: errMsg,
        message: errMsg,
      };
    }

    return {
      ok: true,
      status: response.status,
      data: result as T,
      message: result?.message,
    };
  } catch (networkError: any) {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const msg = isOffline
      ? 'You appear to be offline. Please check your internet connection.'
      : networkError?.message || 'Network connection failed. Backend service is currently unavailable.';
    return {
      ok: false,
      status: 0,
      data: null,
      error: msg,
      message: msg,
    };
  }
}
