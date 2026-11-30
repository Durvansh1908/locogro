/**
 * LocoGro Real-Time Speech Recognition Engine
 * 
 * Uses browser Web Speech API (SpeechRecognition / webkitSpeechRecognition)
 * with robust microphone permission handling (navigator.mediaDevices.getUserMedia)
 * and detailed error state reporting.
 */

// Extend window interface for vendor prefixes
declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

export type SpeechLanguage = 'en-IN' | 'hi-IN';

export interface SpeechRecognitionOptions {
  lang?: SpeechLanguage;
  continuous?: boolean;
  interimResults?: boolean;
  onInterimTranscript?: (transcript: string) => void;
  onFinalTranscript?: (transcript: string) => void;
  onError?: (errorMessage: string, rawError?: any) => void;
  onStateChange?: (state: 'idle' | 'listening' | 'processing' | 'error') => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export async function requestMicrophonePermission(): Promise<{ granted: boolean; error?: string }> {
  if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      granted: false,
      error: 'Microphone access is not supported by your browser or environment.'
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    // Immediately stop tracks to avoid keeping mic hardware active until recognition starts
    stream.getTracks().forEach(track => track.stop());
    return { granted: true };
  } catch (err: any) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return {
        granted: false,
        error: 'Microphone access was denied. Please allow microphone permissions in your browser URL bar or settings.'
      };
    } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      return {
        granted: false,
        error: 'No microphone was found on this device. Please connect a microphone or headset.'
      };
    } else {
      return {
        granted: false,
        error: `Could not access microphone: ${err.message || err.name || 'Unknown error'}`
      };
    }
  }
}

export class SpeechRecognitionSession {
  private recognition: any = null;
  private isRunning: boolean = false;
  private options: SpeechRecognitionOptions;
  private hasReceivedFinal: boolean = false;

  constructor(options: SpeechRecognitionOptions) {
    this.options = options;
  }

  public async start(): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    if (!isSpeechRecognitionSupported()) {
      const msg = 'Web Speech API is not supported in this browser. Please use Google Chrome, Edge, or Safari.';
      this.options.onError?.(msg);
      this.options.onStateChange?.('error');
      return false;
    }

    // First ensure mic permission is granted
    const perm = await requestMicrophonePermission();
    if (!perm.granted) {
      this.options.onError?.(perm.error || 'Microphone access denied.');
      this.options.onStateChange?.('error');
      return false;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRec();

    this.recognition.lang = this.options.lang || 'en-IN';
    this.recognition.continuous = this.options.continuous ?? false;
    this.recognition.interimResults = this.options.interimResults ?? true;
    this.recognition.maxAlternatives = 1;
    this.hasReceivedFinal = false;

    this.recognition.onstart = () => {
      this.isRunning = true;
      this.options.onStateChange?.('listening');
    };

    this.recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        const transcriptPart = item[0]?.transcript || '';
        if (item.isFinal) {
          final += transcriptPart;
        } else {
          interim += transcriptPart;
        }
      }

      if (interim && this.options.onInterimTranscript) {
        this.options.onInterimTranscript(interim);
      }

      if (final) {
        this.hasReceivedFinal = true;
        this.options.onStateChange?.('processing');
        this.options.onFinalTranscript?.(final.trim());
      }
    };

    this.recognition.onerror = (event: any) => {
      let message = 'Speech recognition notice. Please try speaking again or select a sample item.';
      if (event.error === 'not-allowed') {
        message = 'Microphone permission was denied. Please allow microphone access in your browser.';
      } else if (event.error === 'no-speech') {
        message = 'No voice detected yet. Tap the microphone to speak or click any quick item below.';
      } else if (event.error === 'network') {
        message = 'Voice recognition network is busy. You can tap any sample item below or speak again.';
      } else if (event.error === 'audio-capture') {
        message = 'No microphone device was detected or audio capture is unavailable.';
      }

      this.isRunning = false;
      this.options.onError?.(message, event);
      this.options.onStateChange?.('error');
    };

    this.recognition.onend = () => {
      this.isRunning = false;
      this.options.onStateChange?.('idle');
    };

    try {
      this.recognition.start();
      return true;
    } catch (err: any) {
      this.isRunning = false;
      this.options.onError?.(`Failed to start speech recognition: ${err.message || err}`);
      this.options.onStateChange?.('error');
      return false;
    }
  }

  public stop(): void {
    if (this.recognition && this.isRunning) {
      try {
        this.recognition.stop();
      } catch (e) {
        // ignore if already stopping
      }
    }
    this.isRunning = false;
    this.options.onStateChange?.('idle');
  }

  public abort(): void {
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch (e) {
        // ignore
      }
    }
    this.isRunning = false;
    this.options.onStateChange?.('idle');
  }

  public isActive(): boolean {
    return this.isRunning;
  }
}
