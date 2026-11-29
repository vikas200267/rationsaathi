const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
let activeRecognition;

export function speechAvailable() {
  return Boolean(Recognition && window.isSecureContext);
}

export function stopListening() {
  if (!activeRecognition) return;
  const recognition = activeRecognition;
  activeRecognition = undefined;
  recognition.abort();
}

export function startListening(language, handlers) {
  if (!speechAvailable()) {
    handlers.status('unavailable');
    return false;
  }
  stopListening();

  const recognition = new Recognition();
  let finalStatus = 'noSpeech';
  recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.onresult = event => {
    if (activeRecognition !== recognition) return;
    const transcript = event.results[event.resultIndex][0].transcript.trim();
    if (transcript) {
      handlers.transcript(transcript);
      finalStatus = 'transcribed';
    }
  };
  recognition.onerror = event => {
    if (activeRecognition !== recognition) return;
    const problem = {
      'not-allowed': 'permission',
      'service-not-allowed': 'permission',
      'no-speech': 'noSpeech',
    };
    finalStatus = problem[event.error] ?? 'speechFailed';
    handlers.status(finalStatus);
  };
  recognition.onend = () => {
    if (activeRecognition !== recognition) return;
    activeRecognition = undefined;
    handlers.end(finalStatus);
  };

  try {
    activeRecognition = recognition;
    recognition.start();
    handlers.status('listening');
    return true;
  } catch {
    activeRecognition = undefined;
    handlers.status('speechFailed');
    return false;
  }
}

export function stopReading() {
  window.speechSynthesis?.cancel();
}

export function readAnswer(text, language, status) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    status('readerUnavailable');
    return;
  }

  stopReading();
  const voices = window.speechSynthesis.getVoices();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const voice = voices.find(candidate => candidate.lang.toLowerCase() === locale.toLowerCase())
    ?? voices.find(candidate => candidate.lang.toLowerCase().startsWith(language));

  if (!voice && language === 'hi') {
    status('readerUnavailable');
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice?.lang ?? locale;
  if (voice) utterance.voice = voice;
  utterance.rate = 0.9;
  utterance.onstart = () => status('reading');
  utterance.onend = () => status('');
  utterance.onerror = event => {
    if (!['canceled', 'interrupted'].includes(event.error)) status('readerUnavailable');
  };
  window.speechSynthesis.speak(utterance);
}
