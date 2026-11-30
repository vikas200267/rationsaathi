import { languages } from '../shared/domain.ts';
import type { Language } from '../shared/domain.ts';

export type CaptureIssue = 'unsupported' | 'insecure' | 'denied' | 'noDevice' | 'languageUnavailable'
  | 'network' | 'service' | 'noSpeech' | 'unrecognized' | 'timeout' | 'stopped';
export type SpeechIssue = 'voiceUnavailable' | 'speechFailed';
export type CaptureResult = { transcript: string } | { issue: CaptureIssue };

type Result = ArrayLike<{ transcript: string }> & { isFinal?: boolean };
type RecognitionResult = { results: ArrayLike<Result>; resultIndex: number };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onresult: ((event: RecognitionResult) => void) | null;
  onnomatch: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type Recognizer = {
  new (): Recognition;
  available?(options: { langs: string[]; processLocally: boolean }): Promise<string>;
};
type Browser = Window & { SpeechRecognition?: Recognizer; webkitSpeechRecognition?: Recognizer };

export function recognitionIssue(code: string): CaptureIssue {
  switch (code) {
    case 'not-allowed': return 'denied';
    case 'audio-capture': return 'noDevice';
    case 'language-not-supported': return 'languageUnavailable';
    case 'network': return 'network';
    case 'no-speech': return 'noSpeech';
    case 'aborted': return 'stopped';
    default: return 'service';
  }
}

function normalizedLocale(locale: string) {
  return locale.toLowerCase().replaceAll('_', '-');
}

export function matchingVoice(voices: readonly SpeechSynthesisVoice[], locale: string) {
  const exact = normalizedLocale(locale);
  const primary = exact.split('-')[0];
  const matching = voices.filter(voice => normalizedLocale(voice.lang).split('-')[0] === primary);
  return matching.find(voice => normalizedLocale(voice.lang) === exact && voice.localService)
    ?? matching.find(voice => normalizedLocale(voice.lang) === exact)
    ?? matching.find(voice => voice.localService) ?? matching[0];
}

async function deniedMicrophone() {
  try {
    // This query never prompts. The browser requests permission when recognition really starts.
    return (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state === 'denied';
  } catch {
    return false;
  }
}

async function preferOnDevice(constructor: Recognizer, recognition: Recognition) {
  if (!constructor.available || !('processLocally' in recognition)) return;
  try {
    // An installed language pack is useful. Don't wait on the capability check or require downloads.
    const ready = await Promise.race([
      constructor.available({ langs: [recognition.lang], processLocally: true }),
      new Promise<string>(resolve => window.setTimeout(() => resolve('unknown'), 400)),
    ]);
    if (ready === 'available') recognition.processLocally = true;
  } catch {
    // Some browsers expose the method but block the check. Their normal recognition path still works.
  }
}

function availableVoice(synthesis: SpeechSynthesis, locale: string): Promise<SpeechSynthesisVoice | undefined> {
  const voice = matchingVoice(synthesis.getVoices(), locale);
  if (voice) return Promise.resolve(voice);
  return new Promise(resolve => {
    const finish = (match?: SpeechSynthesisVoice) => {
      synthesis.removeEventListener('voiceschanged', onVoices);
      window.clearTimeout(timer);
      resolve(match);
    };
    const onVoices = () => {
      const match = matchingVoice(synthesis.getVoices(), locale);
      if (match) finish(match);
    };
    const timer = window.setTimeout(() => finish(matchingVoice(synthesis.getVoices(), locale)), 1000);
    synthesis.addEventListener('voiceschanged', onVoices);
  });
}

export class Voice {
  private microphone?: Recognition;
  private utterance?: SpeechSynthesisUtterance;
  private microphoneGuard?: number;
  private speechGuard?: number;
  private captureId = 0;
  private speechId = 0;
  private manualStop = false;

  unlock() {
    window.speechSynthesis?.resume();
  }

  microphoneIssue() {
    const browser = window as Browser;
    if (!browser.SpeechRecognition && !browser.webkitSpeechRecognition) return 'unsupported';
    if (!browser.isSecureContext) return 'insecure';
    return undefined;
  }

  async capture(language: Language, onListening: () => void, onFinish: (result: CaptureResult) => void) {
    const interruptedSpeech = this.utterance !== undefined;
    this.stop();
    const id = this.captureId;
    const browser = window as Browser;
    const Constructor = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    const issue = this.microphoneIssue();
    if (issue || !Constructor) { onFinish({ issue: issue ?? 'unsupported' }); return; }
    const denied = await deniedMicrophone();
    if (interruptedSpeech) await new Promise(resolve => window.setTimeout(resolve, 250));
    if (id !== this.captureId) return;
    if (denied) { onFinish({ issue: 'denied' }); return; }

    let heard = '';
    try {
      const recognition = new Constructor();
      recognition.lang = languages[language].locale;
      recognition.interimResults = false;
      recognition.continuous = false;
      await preferOnDevice(Constructor, recognition);
      if (id !== this.captureId) return;

      const finish = (issue?: CaptureIssue, abort = true) => {
        if (this.microphone !== recognition) return;
        const transcript = heard.trim();
        this.clearMicrophone(abort);
        this.captureId++;
        onFinish(transcript && !issue ? { transcript } : { issue: issue ?? (this.manualStop ? 'stopped' : 'noSpeech') });
      };
      recognition.onstart = onListening;
      recognition.onaudiostart = onListening;
      recognition.onresult = event => {
        const result = event.results[event.resultIndex];
        if (result?.isFinal !== false) heard = result?.[0]?.transcript ?? '';
      };
      recognition.onnomatch = () => finish('unrecognized');
      recognition.onerror = event => finish(recognitionIssue(event.error));
      recognition.onend = () => finish(undefined, false);
      this.manualStop = false;
      this.microphone = recognition;
      this.microphoneGuard = window.setTimeout(() => finish(heard.trim() ? undefined : 'timeout'), 18000);
      recognition.start();
    } catch (error) {
      if (id !== this.captureId) return;
      this.stopMicrophone();
      const issue = error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'service';
      onFinish({ issue });
    }
  }

  async play(text: string, language: Language, slower: boolean, onSpeaking: () => void, onFinish: (issue?: SpeechIssue) => void) {
    this.stop();
    const id = this.speechId;
    const synthesis = window.speechSynthesis;
    if (!synthesis || !window.SpeechSynthesisUtterance) { onFinish('voiceUnavailable'); return; }
    try {
      const locale = languages[language].locale;
      const voice = await availableVoice(synthesis, locale);
      if (id !== this.speechId) return;
      if (!voice) { onFinish('voiceUnavailable'); return; }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale;
      utterance.voice = voice;
      utterance.rate = slower ? 0.73 : 0.9;
      const finish = (issue?: SpeechIssue) => {
        if (this.utterance !== utterance) return;
        this.clearSpeech(false);
        onFinish(issue);
      };
      utterance.onstart = onSpeaking;
      utterance.onend = () => finish();
      utterance.onerror = event => finish(event.error === 'voice-unavailable' || event.error === 'language-unavailable'
        ? 'voiceUnavailable' : 'speechFailed');
      this.utterance = utterance;
      this.speechGuard = window.setTimeout(() => {
        if (this.utterance !== utterance) return;
        this.clearSpeech(true);
        onFinish('speechFailed');
      }, slower ? 70000 : 52000);
      synthesis.speak(utterance);
    } catch {
      if (id !== this.speechId) return;
      this.stopSpeech();
      onFinish('speechFailed');
    }
  }

  finishCapture() {
    if (!this.microphone) return false;
    this.manualStop = true;
    try {
      this.microphone.stop();
      return true;
    } catch {
      this.stopMicrophone();
      return false;
    }
  }

  private clearMicrophone(abort: boolean) {
    window.clearTimeout(this.microphoneGuard);
    const recognition = this.microphone;
    this.microphone = undefined;
    if (!recognition) return;
    recognition.onstart = null;
    recognition.onaudiostart = null;
    recognition.onend = null;
    recognition.onresult = null;
    recognition.onnomatch = null;
    recognition.onerror = null;
    if (abort) {
      try { recognition.abort(); } catch { /* the browser has already stopped */ }
    }
  }

  stopMicrophone() {
    this.captureId++;
    this.clearMicrophone(true);
  }

  private clearSpeech(cancel: boolean) {
    window.clearTimeout(this.speechGuard);
    const utterance = this.utterance;
    this.utterance = undefined;
    if (!utterance) return;
    utterance.onstart = null;
    utterance.onend = null;
    utterance.onerror = null;
    if (cancel) window.speechSynthesis.cancel();
  }

  stopSpeech() {
    this.speechId++;
    this.clearSpeech(true);
  }

  stop() {
    this.stopMicrophone();
    this.stopSpeech();
  }
}
