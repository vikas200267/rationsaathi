import assert from 'node:assert/strict';
import test from 'node:test';
import { matchingVoice, recognitionIssue } from '../src/voice.ts';

test('chooses an exact voice first and never uses an unrelated language', () => {
  const voice = (lang: string, localService: boolean) => ({ lang, localService }) as SpeechSynthesisVoice;
  const voices = [voice('en-US', true), voice('en-IN', false), voice('hi-IN', true)];
  assert.equal(matchingVoice(voices, 'en-IN'), voices[1]);
  assert.equal(matchingVoice(voices, 'hi-IN'), voices[2]);
  assert.equal(matchingVoice(voices, 'kn-IN'), undefined);
});

test('maps real browser failures to the appropriate recovery path', () => {
  assert.equal(recognitionIssue('not-allowed'), 'denied');
  assert.equal(recognitionIssue('audio-capture'), 'noDevice');
  assert.equal(recognitionIssue('language-not-supported'), 'languageUnavailable');
  assert.equal(recognitionIssue('network'), 'network');
  assert.equal(recognitionIssue('no-speech'), 'noSpeech');
  assert.equal(recognitionIssue('aborted'), 'stopped');
});
