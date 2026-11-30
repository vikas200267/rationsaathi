import { useCallback, useEffect, useRef, useState } from 'react';
import { isRecord, parseComplaint, parseDemoRecord } from '../../shared/domain.ts';
import type { Language } from '../../shared/domain.ts';
import { begin, chooseLanguage, end, failed, hear, initialCall, lookupComplete, promptText, repeat,
  resume, saveComplete, speechFailure } from '../conversation/machine.ts';
import type { Call, InputSource } from '../conversation/machine.ts';
import { command } from '../conversation/intents.ts';
import { speechCopy } from '../conversation/speech-copy.ts';
import { Voice } from '../voice.ts';
import type { CaptureIssue, SpeechIssue } from '../voice.ts';

export type AudioStatus = 'idle' | 'opening' | 'speaking' | 'listening';
type Notice = Exclude<CaptureIssue, 'noSpeech' | 'unrecognized' | 'timeout' | 'stopped'> | SpeechIssue | '';

function freshId() {
  return [...window.crypto.getRandomValues(new Uint8Array(16))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function execute(effect: NonNullable<Call['effect']>) {
  const signal = AbortSignal.timeout(8000);
  if (effect.kind === 'lookup') {
    const query = new URLSearchParams(effect.selection);
    const response = await fetch('/api/entitlements?' + query, { signal });
    const payload: unknown = await response.json();
    if (response.status === 404 && isRecord(payload) && payload.error === 'NO_DEMO_RECORD') {
      return { kind: 'lookup' as const, record: null };
    }
    const record = response.ok ? parseDemoRecord(payload) : null;
    if (!record || Object.entries(effect.selection).some(([key, value]) => record[key as keyof typeof effect.selection] !== value)) {
      throw new Error('Entitlement lookup failed');
    }
    return { kind: 'lookup' as const, record };
  }
  const response = await fetch('/api/complaints', {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(effect.request),
  });
  const complaint = response.ok ? parseComplaint(await response.json()) : null;
  if (!complaint || Object.entries(effect.request.draft).some(([key, value]) => complaint[key as keyof typeof effect.request.draft] !== value)) {
    throw new Error('Complaint save failed');
  }
  return { kind: 'save' as const, complaint };
}

export function useCall() {
  const [call, setCall] = useState(initialCall);
  const [audio, setAudio] = useState<AudioStatus>('idle');
  const [notice, setNotice] = useState<Notice>('');
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const state = useRef(call);
  const device = useRef(new Voice());
  const microphoneMuted = useRef(false);
  const voiceMode = useRef(false);
  const fallbackReadback = useRef(false);
  const autoCapture = useRef(false);
  const captureTimer = useRef<number | undefined>(undefined);
  const requestedReadback = useRef(false);

  useEffect(() => {
    window.speechSynthesis?.getVoices();
  }, []);

  const commit = useCallback((next: Call) => {
    if (next === state.current) return;
    state.current = next;
    setCall(next);
  }, []);

  const respond = useCallback((current: Call, text: string, source: InputSource) => {
    const active = current.paused ? resume(current) : current;
    if (command(text) === 'restart' && !active.effect && active.phase !== 'idle') {
      microphoneMuted.current = false;
      autoCapture.current = voiceMode.current;
      setMuted(false);
      return begin(active, freshId());
    }
    return hear(active, text, source);
  }, []);

  const capture = useCallback((current: Call) => {
    window.clearTimeout(captureTimer.current);
    if (current.effect || current.paused || microphoneMuted.current || ['idle', 'ended'].includes(current.phase)) return;
    const voice = device.current;
    setAudio('opening');
    void voice.capture(current.language, () => {
      if (state.current === current) setAudio('listening');
    }, result => {
      if (state.current !== current) return;
      setAudio('idle');
      if ('transcript' in result) {
        commit(respond(current, result.transcript, 'voice'));
        return;
      }
      const { issue } = result;
      if (issue === 'noSpeech' || issue === 'unrecognized' || issue === 'timeout') {
        commit(speechFailure(current, issue));
        return;
      }
      if (issue === 'stopped') return;
      autoCapture.current = false;
      setNotice(issue);
      setCaptions(true);
      void voice.play(speechCopy[current.language][issue], current.language, false,
        () => { if (state.current === current) setAudio('speaking'); },
        () => { if (state.current === current) setAudio('idle'); });
    });
  }, [commit, respond]);

  useEffect(() => {
    let current = true;
    const voice = device.current;
    setAudio('idle');
    setNotice('');
    if (call.phase === 'idle') return;

    const run = async () => {
      if (call.effect) {
        try {
          const result = await execute(call.effect);
          if (!current || state.current !== call) return;
          commit(result.kind === 'lookup' ? lookupComplete(call, result.record) : saveComplete(call, result.complaint));
        } catch {
          if (current && state.current === call) commit(failed(call));
        }
        return;
      }

      const unavailable = autoCapture.current ? voice.microphoneIssue() : undefined;
      if (unavailable) {
        autoCapture.current = false;
        setCaptions(true);
        setNotice(unavailable);
      }
      const afterPrompt = (issue?: SpeechIssue) => {
        if (!current || state.current !== call) return;
        setAudio('idle');
        if (issue && !unavailable) {
          setCaptions(true);
          setNotice(issue);
        }
        if (autoCapture.current && !call.paused && call.failures < 3) {
          captureTimer.current = window.setTimeout(() => {
            if (current && autoCapture.current && state.current === call) capture(call);
          }, 250);
        }
      };

      const shouldSpeak = voiceMode.current || fallbackReadback.current || requestedReadback.current;
      requestedReadback.current = false;
      if (!shouldSpeak) return;
      const prompt = unavailable ? speechCopy[call.language][unavailable] : promptText(call, true);
      void voice.play(prompt, call.language, call.failures >= 2, () => {
        if (current && state.current === call) setAudio('speaking');
      }, afterPrompt);
    };
    void run();

    return () => {
      current = false;
      window.clearTimeout(captureTimer.current);
      voice.stop();
    };
  }, [call, capture, commit]);

  const start = (voice: boolean) => {
    if (!['idle', 'ended'].includes(state.current.phase)) return;
    if (voice) device.current.unlock();
    voiceMode.current = voice;
    fallbackReadback.current = false;
    autoCapture.current = voice;
    microphoneMuted.current = false;
    setMuted(false);
    setCaptions(true);
    commit(begin(state.current, freshId()));
  };

  const restart = () => {
    if (state.current.phase === 'saving') return;
    device.current.stop();
    autoCapture.current = voiceMode.current;
    microphoneMuted.current = false;
    setMuted(false);
    setCaptions(true);
    commit(begin(state.current, freshId()));
  };

  function submit(text: string, source: InputSource = 'typed') {
    const next = respond(state.current, text, source);
    if (next !== state.current) device.current.stop();
    commit(next);
  }

  function mic() {
    if (['idle', 'ended'].includes(state.current.phase)) {
      start(true);
      return;
    }
    if (audio === 'listening') {
      if (!device.current.finishCapture()) setAudio('idle');
      return;
    }
    if (audio === 'opening') {
      device.current.stopMicrophone();
      commit({ ...resume(state.current), paused: true });
      return;
    }
    if (microphoneMuted.current) {
      microphoneMuted.current = false;
      setMuted(false);
    }
    voiceMode.current = true;
    fallbackReadback.current = false;
    autoCapture.current = true;
    device.current.unlock();
    setNotice('');
    if (state.current.paused || state.current.failures >= 3) {
      commit(resume(state.current));
      return;
    }
    capture(state.current);
  }

  function toggleMute() {
    microphoneMuted.current = !microphoneMuted.current;
    setMuted(microphoneMuted.current);
    if (microphoneMuted.current) {
      device.current.stopMicrophone();
      setAudio(previous => previous === 'listening' || previous === 'opening' ? 'idle' : previous);
    }
  }

  function repeatLast() {
    if (state.current.effect || state.current.phase === 'idle') return;
    device.current.unlock();
    requestedReadback.current = true;
    commit(repeat(state.current));
  }

  function useFallback(keepReadback = false) {
    fallbackReadback.current = keepReadback && (voiceMode.current || fallbackReadback.current);
    voiceMode.current = false;
    autoCapture.current = false;
    window.clearTimeout(captureTimer.current);
    device.current.stop();
    setAudio('idle');
    setCaptions(true);
    if (state.current.paused || state.current.failures >= 3) commit(resume(state.current));
  }

  function selectLanguage(language: Language) {
    const current = state.current;
    if (language !== current.language && voiceMode.current && !current.paused) {
      autoCapture.current = true;
    }
    commit(chooseLanguage(current, language));
  }

  return {
    call, audio, notice, muted, captions, setCaptions, start, restart, submit, mic, toggleMute,
    repeatLast, useFallback, hangUp: () => commit(end(state.current)),
    selectLanguage,
  };
}
