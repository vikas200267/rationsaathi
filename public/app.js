import { identifyTopic, monthlyGrain, quickTopics, sources, topics } from './guide.js';
import { readAnswer, startListening, stopListening, stopReading } from './speech.js';

const strings = {
  en: {
    skip: 'Skip to main content', brandLine: 'YOUR RATION GUIDE', navigation: 'Main navigation',
    assistantNav: 'Assistant', calculatorNav: 'Entitlement calculator', savedNav: 'Saved answers',
    language: 'Language', workspace: 'Ration guide', sourceButton: 'Official sources',
    sourceLead: 'For the latest rules, personal allotments or government services, use these official resources.',
    close: 'Close', heroFirst: 'Know your ration.', heroSecond: 'Plan your visit.',
    heroText: 'Find out how much grain you can get, what to bring to the shop and where to get help.',
    assistantTitle: 'Ask RationSaathi', assistantLead: 'Speak or type in English or Hindi.',
    welcome: 'Hi! Ask me about your monthly ration, using your card in another state or getting help when a shop gives you less.',
    listen: 'Read aloud', ask: 'Ask', questionLabel: 'Your ration question', placeholder: 'Ask a ration question…',
    privacy: 'Keep card numbers and OTPs private. Your browser may process voice online.',
    calculatorLead: 'Estimate your monthly foodgrain.', cardType: 'Card category',
    phh: 'Priority Household (PHH)', aay: 'Antyodaya Anna Yojana (AAY)',
    members: 'Members listed on the card', decrease: 'Remove a member', increase: 'Add a member',
    estimateNote: 'NFSA estimate. Check your state portal for actual allotment and grain mix.',
    quickTitle: 'Common questions', savedLead: 'Answers you save stay in this browser.',
    savedEmpty: 'Save an answer to find it here next time.', save: 'Save answer', saved: 'Saved',
    remove: 'Remove', removed: 'Saved answer removed.', storage: 'This browser blocked saving.',
    footer: 'Independent guide for India’s public distribution system',
    fallbackTitle: 'What do you want to check?', fallbackAnswer: 'Try asking about your monthly ration, documents for a shop visit, ration portability or complaints.',
    fallbackNext: 'Choose a common question below or check your state’s food portal.',
    startMic: 'Start microphone', stopMic: 'Stop microphone', listening: 'Listening…',
    transcribed: 'Question ready. Review it, then select Ask.',
    noSpeech: 'No speech detected. Try again or type your question.',
    unavailable: 'Voice input is unavailable here. Type your question or choose a common question.',
    permission: 'Microphone access is blocked. You can still type your question.',
    speechFailed: 'Voice input could not connect. Type your question or try again.',
    reading: 'Reading the answer aloud…', readerUnavailable: 'A suitable read-aloud voice is unavailable on this device.',
    privateQuestion: 'Remove card numbers or codes before sending your question.',
    aayFormula: 'Per household each month', invalidMembers: 'Enter between 1 and 99 members.',
    kg: 'kg', phhFormula: count => count + ' × 5 kg each month',
  },
  hi: {
    skip: 'मुख्य जानकारी पर जाएँ', brandLine: 'आपका राशन गाइड', navigation: 'मुख्य मेनू',
    assistantNav: 'सहायक', calculatorNav: 'राशन का हिसाब', savedNav: 'सहेजे गए जवाब',
    language: 'भाषा', workspace: 'राशन गाइड', sourceButton: 'आधिकारिक स्रोत',
    sourceLead: 'नए नियम, अपने राशन का आवंटन और सरकारी सेवाएँ इन आधिकारिक स्रोतों पर देखें।',
    close: 'बंद करें', heroFirst: 'अपना राशन जानें।', heroSecond: 'दुकान जाने से पहले।',
    heroText: 'जानें कितना अनाज मिलेगा, दुकान पर क्या ले जाना है और मदद कहाँ मिलेगी।',
    assistantTitle: 'राशनसाथी से पूछें', assistantLead: 'हिन्दी या अंग्रेज़ी में बोलें या लिखें।',
    welcome: 'नमस्ते! महीने का राशन, दूसरे राज्य में कार्ड का इस्तेमाल या कम राशन मिलने पर मदद के बारे में पूछें।',
    listen: 'सुनें', ask: 'पूछें', questionLabel: 'राशन के बारे में आपका सवाल', placeholder: 'राशन के बारे में पूछें…',
    privacy: 'कार्ड नंबर और ओटीपी साझा न करें। आपका ब्राउज़र आवाज़ को ऑनलाइन प्रोसेस कर सकता है।',
    calculatorLead: 'हर महीने मिलने वाले अनाज का अनुमान लगाएँ।', cardType: 'कार्ड की श्रेणी',
    phh: 'प्राथमिकता परिवार (PHH)', aay: 'अंत्योदय अन्न योजना (AAY)',
    members: 'कार्ड में दर्ज सदस्य', decrease: 'एक सदस्य घटाएँ', increase: 'एक सदस्य जोड़ें',
    estimateNote: 'यह NFSA का अनुमान है। वास्तविक आवंटन और अनाज का बँटवारा राज्य पोर्टल पर देखें।',
    quickTitle: 'आम सवाल', savedLead: 'सहेजे गए जवाब इसी ब्राउज़र में रहते हैं।',
    savedEmpty: 'जवाब यहाँ दोबारा देखने के लिए सहेजें।', save: 'जवाब सहेजें', saved: 'सहेजा गया',
    remove: 'हटाएँ', removed: 'सहेजा गया जवाब हटा दिया गया।', storage: 'इस ब्राउज़र में जवाब सहेजा नहीं जा सका।',
    footer: 'भारत की सार्वजनिक वितरण प्रणाली के लिए स्वतंत्र गाइड',
    fallbackTitle: 'आप क्या जानना चाहते हैं?', fallbackAnswer: 'महीने के राशन, दुकान के लिए दस्तावेज़, दूसरे राज्य में राशन या शिकायत के बारे में पूछें।',
    fallbackNext: 'नीचे से आम सवाल चुनें या अपने राज्य के खाद्य पोर्टल पर जाएँ।',
    startMic: 'माइक चालू करें', stopMic: 'माइक बंद करें', listening: 'सुन रहे हैं…',
    transcribed: 'अपना सवाल जाँचें, फिर पूछें बटन दबाएँ।',
    noSpeech: 'आवाज़ सुनाई नहीं दी। फिर से कोशिश करें या सवाल लिखें।',
    unavailable: 'यहाँ बोलकर पूछने की सुविधा नहीं है। सवाल लिखें या आम सवाल चुनें।',
    permission: 'माइक की अनुमति नहीं है। आप सवाल लिख सकते हैं।',
    speechFailed: 'आवाज़ की सेवा से जुड़ नहीं पाए। सवाल लिखें या फिर कोशिश करें।',
    reading: 'जवाब पढ़ रहे हैं…', readerUnavailable: 'इस डिवाइस पर इस भाषा में जवाब सुनने की सुविधा नहीं है।',
    privateQuestion: 'सवाल भेजने से पहले कार्ड नंबर या कोड हटा दें।',
    aayFormula: 'हर महीने पूरे परिवार को', invalidMembers: 'सदस्यों की संख्या 1 से 99 के बीच लिखें।',
    kg: 'किलो', phhFormula: count => count + ' × 5 किलो हर महीने',
  },
};

const get = id => document.getElementById(id);
const questionInput = get('question');
const micButton = get('mic');
const cardType = get('card-type');
const membersInput = get('members');
const guideView = get('guide-view');
const savedView = get('saved');

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const storageKeys = { language: 'rationsaathi:language', saved: 'rationsaathi:saved' };
const savedData = readStorage(storageKeys.saved, []);
let language = readStorage(storageKeys.language, 'en') === 'hi' ? 'hi' : 'en';
let saved = new Set(Array.isArray(savedData) ? savedData.filter(key => Object.hasOwn(topics, key)) : []);
let activeAnswer;
let listening = false;
let statusKey = '';

function t(key) {
  return strings[language][key];
}

function makeIcon(name, className = '') {
  const element = document.createElement('span');
  element.className = ('icon ' + className).trim();
  element.setAttribute('aria-hidden', 'true');
  element.textContent = name;
  return element;
}

function createSourceLink(key) {
  const link = document.createElement('a');
  link.href = sources[key].url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = sources[key][language] + ' ↗';
  return link;
}

function renderSources() {
  const items = Object.keys(sources).map(key => {
    const item = document.createElement('li');
    item.append(createSourceLink(key));
    return item;
  });
  get('source-list').replaceChildren(...items);
}

function setStatus(key) {
  statusKey = key;
  get('voice-status').textContent = key ? t(key) : '';
}

function renderMic() {
  const label = t(listening ? 'stopMic' : 'startMic');
  micButton.setAttribute('aria-pressed', String(listening));
  micButton.setAttribute('aria-label', label);
  micButton.title = label;
  micButton.firstElementChild.textContent = listening ? 'stop' : 'mic';
}

function cancelListening() {
  if (!listening) return;
  stopListening();
  listening = false;
  renderMic();
}

function renderCalculator() {
  const category = cardType.value;
  const members = membersInput.valueAsNumber;
  const isHouseholdRate = category === 'aay';
  const result = monthlyGrain(category, members);
  get('members-field').hidden = isHouseholdRate;
  membersInput.disabled = isHouseholdRate;
  get('decrease').disabled = members <= 1;
  get('increase').disabled = members >= 99;
  get('estimate-value').textContent = result === null ? '—' : result + ' ' + t('kg');
  const formula = result === null ? t('invalidMembers')
    : isHouseholdRate ? t('aayFormula') : t('phhFormula')(members);
  get('estimate-formula').textContent = formula;
}

function renderSaveButton() {
  const isSaved = saved.has(activeAnswer?.topic);
  get('save-label').textContent = t(isSaved ? 'saved' : 'save');
  get('save-answer').setAttribute('aria-pressed', String(isSaved));
  get('save-answer').firstElementChild.textContent = isSaved ? 'check' : 'bookmark';
}

function renderAnswer(announce = false) {
  get('welcome').hidden = Boolean(activeAnswer);
  get('answer').hidden = !activeAnswer;
  if (!activeAnswer) return;

  const { topic, question } = activeAnswer;
  const details = topic ? topics[topic][language] : {
    label: t('fallbackTitle'), answer: t('fallbackAnswer'), next: t('fallbackNext'),
  };
  get('asked-question').textContent = question ?? topics[topic][language].title;
  get('answer-title').textContent = details.label;
  get('answer-body').textContent = details.answer;
  get('answer-next').textContent = details.next;
  get('answer-links').replaceChildren(...(topic ? topics[topic].links : ['cards']).map(createSourceLink));
  get('save-answer').hidden = !topic;
  renderSaveButton();

  if (announce) get('answer-announcement').textContent = details.label + '. ' + details.answer + ' ' + details.next;
}

function renderQuickQuestions() {
  const buttons = quickTopics.map(topic => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quick-button';
    button.dataset.topic = topic;
    button.append(makeIcon(topics[topic].icon), topics[topic][language].title, makeIcon('arrow_outward', 'arrow'));
    button.addEventListener('click', () => showAnswer(topic, null, true));
    return button;
  });
  get('quick-list').replaceChildren(...buttons);
}

function renderSaved() {
  get('saved-empty').hidden = saved.size > 0;
  const rows = [...saved].map(topic => {
    const item = document.createElement('li');
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'text-button';
    open.textContent = topics[topic][language].title;
    open.addEventListener('click', () => showAnswer(topic, null, true));

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'text-button';
    remove.textContent = t('remove');
    remove.setAttribute('aria-label', t('remove') + ' · ' + topics[topic][language].title);
    remove.addEventListener('click', () => {
      if (!toggleSaved(topic)) return;
      renderSaved();
      savedView.focus({ preventScroll: true });
      get('saved-status').textContent = t('removed');
    });

    item.append(open, remove);
    return item;
  });
  get('saved-list').replaceChildren(...rows);
}

function toggleSaved(topic) {
  const next = new Set(saved);
  if (next.has(topic)) next.delete(topic);
  else next.add(topic);
  if (!writeStorage(storageKeys.saved, [...next])) {
    if (savedView.hidden) setStatus('storage');
    else get('saved-status').textContent = t('storage');
    return false;
  }
  saved = next;
  return true;
}

function renderLanguage() {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll('[data-text]')) element.textContent = t(element.dataset.text);
  for (const element of document.querySelectorAll('[data-label]')) element.setAttribute('aria-label', t(element.dataset.label));
  for (const element of document.querySelectorAll('[data-title]')) element.title = t(element.dataset.title);
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  }
  questionInput.placeholder = t('placeholder');
  renderMic();
  renderCalculator();
  renderAnswer();
  renderQuickQuestions();
  renderSaved();
  renderSources();
  setStatus(statusKey);
}

function navigate(moveFocus = false) {
  const fragment = location.hash.slice(1);
  const section = ['assistant', 'calculator', 'saved'].includes(fragment) ? fragment : 'assistant';
  const showingSaved = section === 'saved';
  guideView.hidden = showingSaved;
  savedView.hidden = !showingSaved;
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === section) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (showingSaved) {
    cancelListening();
    stopReading();
    setStatus('');
    renderSaved();
  }
  if (moveFocus && fragment === section) {
    const target = get(section);
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }
}

function showAnswer(topic, question, focusAssistant = false) {
  cancelListening();
  stopReading();
  setStatus('');
  activeAnswer = { topic, question };
  questionInput.value = '';
  renderAnswer(true);
  if (focusAssistant) {
    if (location.hash !== '#assistant') location.hash = 'assistant';
    else navigate(true);
  }
}

get('question-form').addEventListener('submit', event => {
  event.preventDefault();
  const question = questionInput.value.trim();
  if (!question) {
    questionInput.focus();
    return;
  }
  if (/(?:\p{Decimal_Number}[ -]*){6,}/u.test(question)) {
    setStatus('privateQuestion');
    questionInput.focus();
    return;
  }
  showAnswer(identifyTopic(question), question);
});

micButton.addEventListener('click', () => {
  if (listening) {
    cancelListening();
    setStatus('');
    return;
  }
  stopReading();
  listening = startListening(language, {
    status: setStatus,
    transcript(value) {
      questionInput.value = value.slice(0, questionInput.maxLength);
      questionInput.focus();
    },
    end(key) {
      listening = false;
      renderMic();
      setStatus(key);
    },
  });
  renderMic();
});

get('read-answer').addEventListener('click', () => {
  cancelListening();
  setStatus('');
  readAnswer(get('answer-body').textContent + ' ' + get('answer-next').textContent, language, setStatus);
});

get('save-answer').addEventListener('click', () => {
  if (activeAnswer?.topic && toggleSaved(activeAnswer.topic)) {
    setStatus('');
    renderSaveButton();
  }
});

cardType.addEventListener('change', renderCalculator);
membersInput.addEventListener('input', renderCalculator);
get('calculator-form').addEventListener('submit', event => event.preventDefault());
for (const [id, delta] of [['increase', 1], ['decrease', -1]]) {
  get(id).addEventListener('click', () => {
    const current = membersInput.valueAsNumber;
    const next = Number.isFinite(current) ? Math.floor(current) + delta : 1;
    membersInput.value = String(Math.min(99, Math.max(1, next)));
    renderCalculator();
  });
}

for (const button of document.querySelectorAll('[data-lang]')) {
  button.addEventListener('click', () => {
    if (language === button.dataset.lang) return;
    cancelListening();
    stopReading();
    language = button.dataset.lang;
    statusKey = '';
    writeStorage(storageKeys.language, language);
    renderLanguage();
  });
}

get('sources-button').addEventListener('click', () => get('sources-dialog').showModal());
window.addEventListener('hashchange', () => navigate(true));
renderLanguage();
navigate(Boolean(location.hash));
