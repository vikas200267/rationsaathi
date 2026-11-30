import { districts, isQuantity } from '../../shared/domain.ts';
import type { Card, Commodity, Incident, Language, StateName } from '../../shared/domain.ts';

const stateAliases: Record<StateName, string[]> = {
  Karnataka: ['karnataka', 'ಕರ್ನಾಟಕ', 'कर्नाटक', 'கர்நாடகா', 'கர்நாடகம்', 'కర్ణాటక'],
  'Tamil Nadu': ['tamil nadu', 'tamilnadu', 'ತಮಿಳುನಾಡು', 'तमिलनाडु', 'तमिल नाडु', 'தமிழ்நாடு', 'తమిళనాడు'],
  Telangana: ['telangana', 'ತೆಲಂಗಾಣ', 'तेलंगाना', 'தெலங்கானா', 'తెలంగాణ'],
  'Uttar Pradesh': ['uttar pradesh', 'uttarpradesh', 'ಉತ್ತರ ಪ್ರದೇಶ', 'उत्तर प्रदेश', 'உத்தரப் பிரதேசம்', 'ఉత్తర ప్రదేశ్', 'ఉత్తరప్రదేశ్'],
};

type District = (typeof districts)[StateName][number];
const districtAliases: Record<District, string[]> = {
  'Bengaluru Urban': ['bengaluru urban', 'bangalore urban', 'bengaluru', 'bangalore', 'bangaluru', 'ಬೆಂಗಳೂರು ನಗರ', 'ಬೆಂಗಳೂರು', 'बेंगलुरु शहरी', 'बेंगलुरु', 'बैंगलोर', 'பெங்களூரு', 'బెంగళూరు'],
  Mysuru: ['mysuru', 'mysore', 'ಮೈಸೂರು', 'मैसूर', 'மைசூரு', 'మైసూరు'],
  Chennai: ['chennai', 'madras', 'चेन्नई', 'ಚೆನ್ನೈ', 'சென்னை', 'చెన్నై'],
  Hyderabad: ['hyderabad', 'हैदराबाद', 'ಹೈದರಾಬಾದ್', 'ஹைதராபாத்', 'హైదరాబాద్'],
  Lucknow: ['lucknow', 'लखनऊ', 'ಲಖನೌ', 'லக்னோ', 'లక్నో'],
};

const languageAliases: Record<Language, string[]> = {
  en: ['english', 'en', 'अंग्रेज़ी', 'अंग्रेजी', 'ಇಂಗ್ಲಿಷ್', 'ஆங்கிலம்', 'ఇంగ్లీష్'],
  kn: ['kannada', 'kanada', 'kn', 'ಕನ್ನಡ', 'कन्नड़', 'कन्नड', 'கன்னடம்', 'కన్నడ'],
  hi: ['hindi', 'hi', 'हिन्दी', 'हिंदी', 'ಹಿಂದಿ', 'இந்தி', 'హిందీ'],
  ta: ['tamil', 'ta', 'தமிழ்', 'तमिल', 'ತಮಿಳು', 'తమిళం'],
  te: ['telugu', 'te', 'తెలుగు', 'तेलुगु', 'ತೆಲುಗು', 'தெலுங்கு'],
};

const commodityAliases: Record<Commodity, string[]> = {
  rice: ['rice', 'chawal', 'chaawal', 'chaval', 'akki', 'arisi', 'biyyam', 'ಅಕ್ಕಿ', 'चावल', 'அரிசி', 'బియ్యం'],
  wheat: ['wheat', 'gehun', 'gehu', 'godhi', 'gothumai', 'godhumalu', 'ಗೋಧಿ', 'गेहूँ', 'गेहूं', 'गेहू', 'கோதுமை', 'గోధుమలు', 'గోధుమ'],
};

const cardAliases: Record<Card, string[]> = {
  PHH: ['phh', 'p h h', 'priority household', 'priority households', 'ಪಿ ಎಚ್ ಎಚ್', 'ಪಿಎಚ್‌ಎಚ್', 'पी एच एच', 'पीएचएच', 'பி எச் எச்', 'பிஎச்எச்', 'పి హెచ్ హెచ్', 'పీహెచ్హెచ్'],
  AAY: ['aay', 'a a y', 'antyodaya', 'antyodaya anna yojana', 'ಅಂತ್ಯೋದಯ', 'ಎ ಎ ವೈ', 'अंत्योदय', 'ए ए वाई', 'அந்த்யோதயா', 'ஏ ஏ ஒய்', 'అంత్యోదయ', 'ఏ ఏ వై'],
};

const groups = {
  yes: ['yes', 'yeah', 'yes please', 'i confirm', 'हाँ', 'हां', 'जी हाँ', 'जी हां', 'ಹೌದು', 'ஆம்', 'ஆமாம்', 'అవును'],
  correct: ['correct', 'that is right', "that's right", 'सही है', 'ಸರಿ', 'சரி', 'సరే'],
  prepare: ['prepare complaint', 'prepare a complaint', 'yes prepare a complaint'],
  save: ['save complaint', 'save the complaint', 'yes save the complaint', 'शिकायत सहेजें', 'ದೂರನ್ನು ಉಳಿಸಿ', 'புகாரைச் சேமி', 'ఫిర్యాదును సేవ్ చేయండి'],
  no: ['no', 'no thanks', 'do not save', 'don’t save', 'not correct', 'incorrect', 'नहीं', 'नही', 'ಇಲ್ಲ', 'இல்லை', 'కాదు', 'వద్దు'],
  repeat: ['repeat', 'repeat please', 'say it again', 'repeat the reference', 'repeat my reference', 'दोहराएँ', 'दोहराएं', 'फिर से बताएं', 'ಮತ್ತೆ ಹೇಳಿ', 'திரும்பச் சொல்', 'மீண்டும் சொல்', 'మళ్లీ చెప్పు', 'మళ్ళీ చెప్పు'],
  end: ['end call', 'end the call', 'hang up', 'cancel', 'cancel complaint', 'कॉल ख़त्म करें', 'कॉल खत्म करें', 'बंद करें', 'ಕರೆ ಮುಗಿಸಿ', 'அழைப்பை முடிக்கவும்', 'கால் முடி', 'కాల్ ముగించండి'],
  retry: ['retry', 'try again', 'फिर कोशिश करें', 'फिर से कोशिश करें', 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', 'மீண்டும் முயற்சி', 'మళ్లీ ప్రయత్నించు'],
  back: ['go back', 'back', 'previous question', 'पीछे जाएँ', 'वापस जाएँ', 'ಹಿಂದೆ ಹೋಗಿ', 'பின்னால் போ', 'వెనక్కి వెళ్లు'],
  stop: ['stop', 'pause', 'pause the call', 'रुको', 'रुकिए', 'ನಿಲ್ಲಿಸಿ', 'நிறுத்து', 'ఆపు'],
  restart: ['restart', 'start over', 'restart the call', 'फिर से शुरू करें', 'ಮತ್ತೆ ಆರಂಭಿಸಿ', 'மீண்டும் தொடங்கு', 'మళ్లీ మొదలు పెట్టు'],
  change: ['change', 'correct', 'actually', 'set', 'edit', 'update', 'make it', 'बदल', 'बदलें', 'बदलना', 'कर दें', 'ಬದಲಾಯಿಸಿ', 'ಬದಲಿಸಿ', 'ಮಾಡಿ', 'மாற்று', 'மாற்றுங்கள்', 'மாற்ற', 'మార్చు', 'మార్చండి'],
  received: ['got', 'receive', 'received', 'only', 'mila', 'sirf', 'sikkitu', 'kidaithathu', 'vachindi', 'मिला', 'मिली', 'मिले', 'प्राप्त', 'ಸಿಕ್ಕಿತು', 'ಸಿಕ್ಕ', 'ಕೇವಲ', 'கிடைத்தது', 'கிடைத்த', 'வந்தது', 'వచ్చింది', 'వచ్చిన', 'మాత్రమే'],
  expected: ['expect', 'expected', 'expecting', 'instead of', 'should get', 'should have', 'was due', 'was supposed to get', 'milna chahiye tha', 'chahiye tha', 'ummeed', 'मिलना चाहिए था', 'मिलना था', 'उम्मीद', 'अपेक्षित', 'ನಿರೀಕ್ಷಿಸಿದ್ದೆ', 'ನಿರೀಕ್ಷಿಸಿದ್ದಿರಿ', 'ನಿರೀಕ್ಷೆ', 'ನಿರೀಕ್ಷಿತ', 'எதிர்பார்த்தேன்', 'எதிர்பார்த்த', 'எதிர்பார்த்தீர்கள்', 'వస్తుందని అనుకున్నాను', 'వస్తుందని', 'ఆశించిన', 'అనుకున్నాను'],
};

const contrastWords = ['but', 'however', 'lekin', 'magar', 'लेकिन', 'मगर', 'परंतु', 'ಆದರೆ', 'ஆனால்', 'కానీ'];
const nonKilogramUnits = ['gram', 'grams', 'ग्राम', 'ಗ್ರಾಂ', 'கிராம்', 'గ్రాములు'];
const negatedReceipt = ['did not receive', "didn't receive", 'did not get', "didn't get", 'never received'];

const numeralGroups = [
  ['zero', 'none', 'शून्य', 'जीरो', 'ಸೊನ್ನೆ', 'ಶೂನ್ಯ', 'பூஜ்ஜியம்', 'సున్నా'],
  ['one', 'एक', 'ಒಂದು', 'ஒன்று', 'ஒரு', 'ఒకటి', 'ఒక'],
  ['two', 'eradu', 'irandu', 'rendu', 'दो', 'ಎರಡು', 'இரண்டு', 'రెండు'],
  ['three', 'teen', 'mooru', 'moondru', 'moodu', 'तीन', 'ಮೂರು', 'மூன்று', 'మూడు'],
  ['four', 'chaar', 'naalku', 'naangu', 'nalugu', 'चार', 'ನಾಲ್ಕು', 'நான்கு', 'నాలుగు'],
  ['five', 'paanch', 'panch', 'aidu', 'aindhu', 'पाँच', 'पांच', 'ಐದು', 'ஐந்து', 'ఐదు'],
  ['six', 'छह', 'छः', 'ಆರು', 'ஆறு', 'ఆరు'],
  ['seven', 'सात', 'ಏಳು', 'ஏழு', 'ఏడు'],
  ['eight', 'आठ', 'ಎಂಟು', 'எட்டு', 'ఎనిమిది'],
  ['nine', 'नौ', 'ಒಂಬತ್ತು', 'ஒன்பது', 'తొమ్మిది'],
  ['ten', 'दस', 'ಹತ್ತು', 'பத்து', 'పది'],
];

export function normalize(speech: string) {
  return speech.normalize('NFKC').toLowerCase()
    .replace(/[\u0966-\u096F\u0CE6-\u0CEF\u0BE6-\u0BEF\u0C66-\u0C6F]/g,
      digit => String((digit.charCodeAt(0) & 15) - 6))
    .replace(/[’‘]/g, "'")
    .replace(/[\u200c\u200d]/g, '')
    .replace(/[?!,;:।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const escape = (text: string) => text.replace(/[.*+?^{}$()|[\]\\]/g, '\\$&');
const pattern = (phrases: string[]) => phrases.map(value => escape(normalize(value))).sort((a, b) => b.length - a.length).join('|');
const boundary = (inside: string, flags = 'u') => new RegExp('(?<![\\p{L}\\p{M}\\p{N}])(?:' + inside + ')(?![\\p{L}\\p{M}\\p{N}])', flags);
const contains = (text: string, phrases: string[]) => boundary(pattern(phrases)).test(text);

function findValue<T extends string>(sentence: string, values: Record<T, string[]>): T | null {
  const matches = (Object.keys(values) as T[]).filter(key => contains(sentence, values[key]));
  return matches.length === 1 ? matches[0] : null;
}

export const readLanguage = (speech: string) => findValue(normalize(speech), languageAliases);
export const readState = (speech: string) => findValue(normalize(speech), stateAliases);
export const readCommodity = (speech: string) => findValue(normalize(speech), commodityAliases);
export function readDistrict(speech: string, state: StateName) {
  const text = normalize(speech);
  const choices = districts[state].filter(name => contains(text, districtAliases[name]));
  return choices.length === 1 ? choices[0] : null;
}
export const readCard = (speech: string) => findValue(normalize(speech.replace(/\.(?=\s*\p{L})/gu, ' ')), cardAliases);

const commands = ['yes', 'correct', 'no', 'prepare', 'save', 'repeat', 'end', 'retry', 'back', 'stop', 'restart'] as const;
export function command(speech: string): (typeof commands)[number] | null {
  const normalized = normalize(speech).replace(/[.\s]+$/, '');
  for (const key of commands) {
    if (groups[key].some(phrase => normalize(phrase) === normalized)) return key;
  }
  return null;
}

const words = new Map(numeralGroups.flatMap((aliases, value) => aliases.map(alias => [normalize(alias), value] as const)));
const numberPattern = pattern([...words.keys()]);
const amountPattern = boundary('(?<numeric>-?[0-9]+(?:\\.[0-9]+)?)(?:\\s?kg(?:s)?)?|' + numberPattern, 'gu');

function amounts(text: string) {
  return [...text.matchAll(amountPattern)].map(match => ({
    value: match.groups?.numeric === undefined ? words.get(match[0])! : Number(match.groups.numeric),
    start: match.index,
  }));
}

function reportedAmounts(text: string, values: ReturnType<typeof amounts>) {
  const cue = boundary(pattern(groups.expected)).exec(text);
  const hasReceipt = contains(text, groups.received) || cue?.[0] === 'instead of';
  if (values.length !== 2 || !cue || !hasReceipt
    || contains(text, nonKilogramUnits) || contains(text, negatedReceipt)) return null;
  const [first, second] = values;
  const separators = [...text.matchAll(boundary(pattern(contrastWords), 'gu'))];
  const separator = separators.find(match => match.index > first.start && match.index < second.start);
  if (!separator && separators.some(match => (match.index > second.start && cue.index > match.index)
    || (match.index < first.start && cue.index < match.index))) return null;
  const valueAfterCue = values.find(item => item.start >= cue.index + cue[0].length);
  const expected = separator ? (cue.index < separator.index ? first : second) : (valueAfterCue ?? second);
  const received = expected === first ? second : first;
  if (!isQuantity(received.value, 0) || !isQuantity(expected.value, 0.01)) return null;
  return { receivedKg: received.value, claimedKg: expected.value };
}

export function readIncident(speech: string): Incident | null {
  const text = normalize(speech);
  const commodity = findValue(text, commodityAliases);
  const quantities = reportedAmounts(text, amounts(text));
  if (!commodity || !quantities || quantities.receivedKg >= quantities.claimedKg) return null;
  return { category: 'shortage', commodity, ...quantities };
}

export type IncidentField = 'commodity' | 'receivedKg' | 'claimedKg';
export type RevisionField = IncidentField | 'state' | 'district' | 'card';
export type IncidentParts = Partial<Pick<Incident, IncidentField>>;

const revisionAliases: Record<RevisionField, string[]> = {
  commodity: ['grain', 'commodity', 'अनाज', 'ಧಾನ್ಯ', 'தானியம்', 'ధాన్యం'],
  receivedKg: ['received amount', 'received quantity', 'amount received', 'how much i got', 'मिली मात्रा', 'ಸಿಕ್ಕ ಪ್ರಮಾಣ', 'கிடைத்த அளவு', 'వచ్చిన పరిమాణం'],
  claimedKg: ['expected amount', 'expected quantity', 'amount expected', 'अपेक्षित मात्रा', 'ನಿರೀಕ್ಷಿತ ಪ್ರಮಾಣ', 'எதிர்பார்த்த அளவு', 'ఆశించిన పరిమాణం'],
  state: ['state', 'राज्य', 'ರಾಜ್ಯ', 'மாநிலம்', 'రాష్ట్రం'],
  district: ['district', 'जिला', 'ज़िला', 'जिले', 'ಜಿಲ್ಲೆ', 'மாவட்டம்', 'జిల్లా'],
  card: ['card category', 'card type', 'ration card', 'कार्ड श्रेणी', 'ಚೀಟಿ ವರ್ಗ', 'அட்டை வகை', 'కార్డు వర్గం'],
};

export function requestedRevision(speech: string) {
  const text = normalize(speech);
  if (!contains(text, groups.change)) return null;
  const field = findValue(text, revisionAliases);
  if (field) return field;
  const received = contains(text, groups.received);
  const expected = contains(text, groups.expected);
  if (received === expected) return null;
  return received ? 'receivedKg' : 'claimedKg';
}

export function wantsCorrection(speech: string) {
  return contains(normalize(speech), groups.change);
}

export function readAmount(speech: string, field: 'receivedKg' | 'claimedKg') {
  const text = normalize(speech);
  if (contains(text, nonKilogramUnits)) return undefined;
  const opposite = field === 'receivedKg' ? groups.expected : groups.received;
  if (contains(text, opposite)) return undefined;
  const values = amounts(text);
  const value = values[0]?.value;
  return values.length === 1 && isQuantity(value, field === 'receivedKg' ? 0 : 0.01) ? value : undefined;
}

export function readIncidentParts(speech: string, focus?: IncidentField): IncidentParts {
  const text = normalize(speech);
  const commodity = readCommodity(text);
  const parts: IncidentParts = commodity ? { commodity } : {};
  if (contains(text, nonKilogramUnits) || contains(text, negatedReceipt)) return parts;
  const values = amounts(text);
  const quantities = reportedAmounts(text, values);
  if (quantities) return { ...parts, ...quantities };
  if (values.length !== 1) return parts;
  const [amount] = values;
  const separator = boundary(pattern(contrastWords)).exec(text);
  const clause = separator
    ? (amount.start < separator.index ? text.slice(0, separator.index) : text.slice(separator.index + separator[0].length))
    : text;
  const expected = contains(clause, groups.expected);
  const received = contains(clause, groups.received);
  const field = expected ? (received && !separator ? undefined : 'claimedKg')
    : received ? 'receivedKg'
    : focus === 'receivedKg' || focus === 'claimedKg' ? focus : undefined;
  if (field && isQuantity(amount.value, field === 'receivedKg' ? 0 : 0.01)) parts[field] = amount.value;
  return parts;
}

const privateFields = [
  'my name is', 'my phone number', 'my mobile number', 'my home address',
  'my aadhaar number', 'my aadhar number', 'my card number', 'ration card number',
  'मेरा नाम', 'मेरा फोन नंबर', 'मेरा पता', 'आधार नंबर', 'राशन कार्ड नंबर',
  'ನನ್ನ ಹೆಸರು', 'ನನ್ನ ಫೋನ್ ಸಂಖ್ಯೆ', 'ನನ್ನ ವಿಳಾಸ', 'ಆಧಾರ್ ಸಂಖ್ಯೆ', 'ಪಡಿತರ ಚೀಟಿ ಸಂಖ್ಯೆ',
  'என் பெயர்', 'என் தொலைபேசி எண்', 'என் முகவரி', 'ஆதார் எண்', 'குடும்ப அட்டை எண்',
  'నా పేరు', 'నా ఫోన్ నంబర్', 'నా చిరునామా', 'ఆధార్ నంబర్', 'రేషన్ కార్డు నంబర్',
];

export function hasPrivateDetails(speech: string) {
  const text = normalize(speech);
  const values = amounts(text);
  return contains(text, privateFields) || /(?:\p{Nd}[\s.-]*){7,}/u.test(text)
    || values.length >= 7
    || (/(?:aadhaar|aadhar|uidai|(?:ration )?card number|आधार|ಕಾರ್ಡ್ ಸಂಖ್ಯೆ|அட்டை எண்|కార్డు నంబర్)/u.test(text)
      && values.length > 0);
}

export type Amendment = Partial<Pick<Incident, 'receivedKg' | 'claimedKg' | 'commodity'>>
  & { state?: StateName; district?: string; card?: Card };

export function readAmendment(speech: string, current: Incident, state?: StateName): Amendment | null {
  const text = normalize(speech);
  if (contains(text, nonKilogramUnits) || contains(text, negatedReceipt)) return null;
  const nextState = readState(text);
  const nextDistrict = nextState ?? state;
  const district = nextDistrict ? readDistrict(text, nextDistrict) : null;
  const commodity = findValue(text, commodityAliases);
  const card = readCard(text);
  const numbers = amounts(text);
  const editIntent = contains(text, groups.change);
  if (!editIntent && !(numbers.length === 1 && contains(text, [...groups.received, ...groups.expected]))) return null;
  if (numbers.length > 2 || (numbers.length === 2 && contains(text, ['or', 'या', 'ಅಥವಾ', 'அல்லது', 'లేదా']))) return null;

  const change: Amendment = {};
  if (nextState) change.state = nextState;
  if (district) change.district = district;
  if (commodity) change.commodity = commodity;
  if (card) change.card = card;
  if (numbers.length) {
    const explicitReceived = contains(text, groups.received);
    const preferClaimed = contains(text, groups.expected)
      || (!explicitReceived && numbers.length === 2 && numbers[0].value === current.claimedKg);
    change[preferClaimed ? 'claimedKg' : 'receivedKg'] = numbers.at(-1)!.value;
  }
  return Object.keys(change).length ? change : null;
}
