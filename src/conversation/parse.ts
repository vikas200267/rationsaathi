import { districts, isQuantity } from '../../shared/domain.ts';
import type { Card, Commodity, Incident, Language, StateName } from '../../shared/domain.ts';
import { boundary, contains, normalize, pattern } from './text.ts';

const stateAliases: Record<StateName, string[]> = {
  Karnataka: ['karnataka', 'ಕರ್ನಾಟಕ', 'ಕರ್ನಾಟಕದಲ್ಲಿ', 'कर्नाटक', 'கர்நாடகா', 'கர்நாடகம்', 'கர்நாடகாவில்', 'కర్ణాటక', 'కర్ణాటకలో'],
  'Tamil Nadu': ['tamil nadu', 'tamilnadu', 'ತಮಿಳುನಾಡು', 'तमिलनाडु', 'तमिल नाडु', 'தமிழ்நாடு', 'తమిళనాడు'],
  Telangana: ['telangana', 'ತೆಲಂಗಾಣ', 'तेलंगाना', 'தெலங்கானா', 'తెలంగాణ'],
  'Uttar Pradesh': ['uttar pradesh', 'uttarpradesh', 'ಉತ್ತರ ಪ್ರದೇಶ', 'उत्तर प्रदेश', 'உத்தரப் பிரதேசம்', 'ఉత్తర ప్రదేశ్', 'ఉత్తరప్రదేశ్'],
};

type District = (typeof districts)[StateName][number];
const districtAliases: Record<District, string[]> = {
  'Bengaluru Urban': ['bengaluru urban', 'bangalore urban', 'bengaluru', 'bangalore', 'bangaluru', 'ಬೆಂಗಳೂರು ನಗರ', 'ಬೆಂಗಳೂರು', 'ಬೆಂಗಳೂರಿನಲ್ಲಿ', 'बेंगलुरु शहरी', 'बेंगलुरु', 'बेंगलुरू', 'बैंगलोर', 'பெங்களூரு', 'பெங்களூரில்', 'బెంగళూరు', 'బెంగళూరులో'],
  Mysuru: ['mysuru', 'mysore', 'ಮೈಸೂರು', 'ಮೈಸೂರಿನಲ್ಲಿ', 'मैसूर', 'மைசூரு', 'மைசூரில்', 'మైసూరు', 'మైసూరులో'],
  Chennai: ['chennai', 'madras', 'चेन्नई', 'ಚೆನ್ನೈ', 'சென்னை', 'சென்னையில்', 'చెన్నై', 'చెన్నైలో'],
  Hyderabad: ['hyderabad', 'हैदराबाद', 'ಹೈದರಾಬಾದ್', 'ಹೈದರಾಬಾದಿನಲ್ಲಿ', 'ஹைதராபாத்', 'ஹைதராபாத்தில்', 'హైదరాబాద్', 'హైదరాబాద్‌లో'],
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
  rice: ['rice', 'chawal', 'chaawal', 'chaval', 'akki', 'arisi', 'biyyam', 'ಅಕ್ಕಿ', 'ಅಕ್ಕಿಯನ್ನು', 'चावल', 'அரிசி', 'அரிசியை', 'బియ్యం', 'బియ్యాన్ని'],
  wheat: ['wheat', 'gehun', 'gehu', 'godhi', 'gothumai', 'godhumalu', 'ಗೋಧಿ', 'गेहूँ', 'गेहूं', 'गेहू', 'கோதுமை', 'గోధుమలు', 'గోధుమ'],
};

const cardAliases: Record<Card, string[]> = {
  PHH: ['phh', 'p h h', 'priority household', 'priority households', 'ಪಿ ಎಚ್ ಎಚ್', 'ಪಿಎಚ್‌ಎಚ್', 'पी एच एच', 'पीएचएच', 'பி எச் எச்', 'பிஎச்எச்', 'పి హెచ్ హెచ్', 'పీహెచ్హెచ్'],
  AAY: ['aay', 'a a y', 'antyodaya', 'antyodaya anna yojana', 'ಅಂತ್ಯೋದಯ', 'ಎ ಎ ವೈ', 'अंत्योदय', 'ए ए वाई', 'அந்த்யோதயா', 'ஏ ஏ ஒய்', 'అంత్యోదయ', 'ఏ ఏ వై'],
};

const groups = {
  change: ['change', 'correct', 'actually', 'set', 'edit', 'update', 'make it', 'revise', 'replace', 'wrong',
    'बदल', 'बदलें', 'बदलना', 'बदल दीजिए', 'कर दें', 'असल में', 'गलत', 'ಬದಲಾಯಿಸಿ', 'ಬದಲಿಸಿ', 'ತಿದ್ದು', 'ವಾಸ್ತವವಾಗಿ', 'ತಪ್ಪು',
    'மாற்று', 'மாற்றுங்கள்', 'மாற்ற', 'உண்மையில்', 'திருத்துங்கள்', 'தவறு', 'మార్చు', 'మార్చండి', 'నిజానికి', 'సరిచేయండి', 'తప్పు'],
  received: ['got', 'receive', 'received', 'only', 'gave me', 'gave us', 'handed me', 'handed out', 'given', 'ended up with', 'took home',
    'mila', 'sirf', 'sikkitu', 'kittitu', 'kidaithathu', 'vachindi', 'मिला', 'मिली', 'मिले', 'प्राप्त', 'दिया', 'दिए', 'बस',
    'ಸಿಕ್ಕಿತು', 'ಸಿಕ್ಕ', 'ಸಿಕ್ಕಿದ್ದು', 'ಕೇವಲ', 'ಕೊಟ್ಟರು', 'கிடைத்தது', 'கிடைத்த', 'வந்தது', 'கொடுத்தார்கள்', 'கொடுத்தாங்க', 'மட்டும்',
    'వచ్చింది', 'వచ్చిన', 'వచ్చాయి', 'ఇచ్చారు', 'దొరికింది', 'మాత్రమే'],
  expected: ['expect', 'expected', 'expecting', 'should get', 'should have', 'should be', 'was due', 'were due', 'due to receive',
    'was supposed to get', 'supposed to receive', 'was promised', 'promised', 'entitled to', 'entitlement',
    'milna chahiye tha', 'chahiye tha', 'ummeed', 'हक़', 'हक', 'मिलना चाहिए', 'मिलना चाहिए था', 'मिलना था', 'उम्मीद', 'अपेक्षित',
    'ನಿರೀಕ್ಷಿಸಿದ್ದೆ', 'ನಿರೀಕ್ಷಿಸಿದ್ದಿರಿ', 'ನಿರೀಕ್ಷೆ', 'ನಿರೀಕ್ಷಿತ', 'ಸಿಗಬೇಕಿತ್ತು', 'ಬರಬೇಕಿತ್ತು', 'ಹಕ್ಕು',
    'எதிர்பார்த்தேன்', 'எதிர்பார்த்த', 'எதிர்பார்த்தீர்கள்', 'கிடைக்க வேண்டும்', 'கிடைக்க வேண்டியது', 'வர வேண்டியது',
    'వస్తుందని అనుకున్నాను', 'వస్తుందని', 'ఆశించిన', 'ఆశించాను', 'అనుకున్నాను', 'రావాల్సింది', 'ఇవ్వాల్సింది'],
};

const clauseBreaks = ['but', 'however', 'and', 'while', 'lekin', 'magar', 'लेकिन', 'मगर', 'परंतु', 'और', 'ಆದರೆ', 'ಮತ್ತು', 'ஆனால்', 'மற்றும்', 'కానీ', 'మరియు', '|'];
const comparisons = ['out of', 'instead of', 'rather than'];
const choices = ['or', 'either', 'maybe', 'and a bit', 'approximately', 'around', 'या', 'लगभग', 'ಅಥವಾ', 'ಸುಮಾರು', 'அல்லது', 'சுமார்', 'లేదా', 'సుమారు'];
const nonKilogramUnits = ['gram', 'grams', 'g', 'pound', 'pounds', 'lb', 'lbs', 'litre', 'litres', 'liter', 'liters',
  'ग्राम', 'ಗ್ರಾಂ', 'கிராம்', 'గ్రాములు'];
const negatedReceipt = ['did not receive', "didn't receive", 'did not get', "didn't get", 'never received',
  'नहीं मिला', 'नहीं मिली', 'नहीं मिले', 'ಸಿಗಲಿಲ್ಲ', 'கிடைக்கவில்லை', 'రాలేదు', 'ఇవ్వలేదు'];
const negatedNumber = ['not', 'never', "didn't expect", "don't expect", 'नहीं', 'नही', 'ಇಲ್ಲ', 'இல்லை', 'కాదు'];
const zeroReceipt = ['nothing at all', 'got no rice', 'received no rice', 'no rice at all', 'no wheat at all', 'no grain at all', 'zero kilos', 'कुछ भी नहीं मिला',
  'ಏನೂ ಸಿಗಲಿಲ್ಲ', 'எதுவும் கிடைக்கவில்லை', 'ఏమీ రాలేదు', 'ఏమీ ఇవ్వలేదు'];

const numeralGroups = [
  ['zero', 'none', 'शून्य', 'जीरो', 'ಸೊನ್ನೆ', 'ಶೂನ್ಯ', 'பூஜ்ஜியம்', 'సున్నా'],
  ['one', 'एक', 'ಒಂದು', 'ஒன்று', 'ஒரு', 'ఒకటి', 'ఒక'],
  ['two', 'eradu', 'irandu', 'rendu', 'दो', 'ಎರಡು', 'இரண்டு', 'రెండు'],
  ['three', 'teen', 'mooru', 'moondru', 'moodu', 'तीन', 'ಮೂರು', 'மூன்று', 'மூணு', 'మూడు'],
  ['four', 'chaar', 'naalku', 'naangu', 'nalugu', 'चार', 'ನಾಲ್ಕು', 'நான்கு', 'నాలుగు'],
  ['five', 'paanch', 'panch', 'aidu', 'aindhu', 'पाँच', 'पांच', 'ಐದು', 'ஐந்து', 'ఐదు'],
  ['six', 'छह', 'छः', 'ಆರು', 'ஆறு', 'ఆరు'],
  ['seven', 'सात', 'ಏಳು', 'ஏழு', 'ఏడు'],
  ['eight', 'आठ', 'ಎಂಟು', 'எட்டு', 'ఎనిమిది'],
  ['nine', 'नौ', 'ಒಂಬತ್ತು', 'ஒன்பது', 'తొమ్మిది'],
  ['ten', 'दस', 'ಹತ್ತು', 'பத்து', 'పది'],
  ['eleven', 'ग्यारह', 'ಹನ್ನೊಂದು', 'பதினொன்று', 'పదకొండు'],
  ['twelve', 'बारह', 'ಹನ್ನೆರಡು', 'பன்னிரண்டு', 'పన్నెండు'],
  ['thirteen', 'तेरह', 'ಹದಿಮೂರು', 'பதின்மூன்று', 'పదమూడు'],
  ['fourteen', 'चौदह', 'ಹದಿನಾಲ್ಕು', 'பதினான்கு', 'పద్నాలుగు'],
  ['fifteen', 'पंद्रह', 'ಪದಿನೈದು', 'பதினைந்து', 'పదిహేను'],
];

function findValue<T extends string>(sentence: string, values: Record<T, string[]>): T | null {
  const matches = (Object.keys(values) as T[]).filter(key => contains(sentence, values[key]));
  return matches.length === 1 ? matches[0] : null;
}

const languageNames = Object.fromEntries(Object.entries(languageAliases)
  .map(([key, aliases]) => [key, aliases.filter(alias => alias !== key)])) as typeof languageAliases;

export function readLanguage(speech: string) {
  const text = normalize(speech).replace(/\.$/, '');
  return Object.hasOwn(languageAliases, text) ? text as Language : findValue(text, languageNames);
}

export function requestedLanguage(speech: string) {
  const text = normalize(speech);
  const changeLanguage = ['switch to', 'speak in', 'say it in', 'continue in', 'change language',
    'में बोलिए', 'में बात करें', 'भाषा बदलें', 'ಭಾಷೆ ಬದಲಿಸಿ', 'ಭಾಷೆಯಲ್ಲಿ ಹೇಳಿ', 'ಭಾಷೆಯಲ್ಲಿ ಮಾತಾಡಿ',
    'மொழியை மாற்றுங்கள்', 'மொழியில் பேசுங்கள்', 'భాష మార్చండి', 'భాషలో మాట్లాడండి'];
  return contains(text, changeLanguage) ? readLanguage(text) : null;
}

const scripts = {
  hi: /\p{Script=Devanagari}/u, kn: /\p{Script=Kannada}/u, ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u,
};

export function localizeLocation(value: string, language: Language) {
  if (language === 'en') return value;
  return value.split(', ').map(name => {
    const aliases = stateAliases[name as StateName] ?? districtAliases[name as District];
    return aliases?.find(alias => scripts[language].test(alias)) ?? name;
  }).join(', ');
}
export const readState = (speech: string) => findValue(normalize(speech), stateAliases);
export const readCommodity = (speech: string) => findValue(normalize(speech), commodityAliases);
export function readDistrict(speech: string, state: StateName) {
  const text = normalize(speech);
  const choices = districts[state].filter(name => contains(text, districtAliases[name]));
  return choices.length === 1 ? choices[0] : null;
}
export const readCard = (speech: string) => findValue(normalize(speech.replace(/\.(?=\s*\p{L})/gu, ' ')), cardAliases);

const words = new Map(numeralGroups.flatMap((aliases, value) => aliases.map(alias => [normalize(alias), value] as const)));
for (const [value, aliases] of [
  [0.5, ['half', 'आधा', 'आधी', 'ಅರ್ಧ', 'அரை', 'అర']],
  [1.5, ['डेढ़', 'डेढ', 'ಒಂದೂವರೆ', 'ஒன்றரை', 'ஒண்ணரை', 'ఒకటిన్నర']],
  [2.5, ['ढाई', 'ಎರಡೂವರೆ', 'இரண்டரை', 'ரெண்டரை', 'రెండున్నర']],
  [3.5, ['साढ़े तीन', 'ಮೂರೂವರೆ', 'மூன்றரை', 'மூணரை', 'మూడున్నర']],
] as const) {
  for (const alias of aliases) words.set(normalize(alias), value);
}
const numberPattern = pattern([...words.keys()]);
const amountPattern = boundary('(?:(?<negative>minus |negative |माइनस |ಋಣ |மைனஸ் |మైనస్ ))?'
  + '(?:(?<numeric>-?[0-9]+(?:\\.[0-9]+)?)|(?<written>' + numberPattern + '))'
  + '(?<half> and (?:a )?half)?(?:\\s?kg(?:s)?)?', 'gu');

const reportText = (speech: string) => normalize(speech.replace(/[,;।](?!\p{Nd})/gu, ' | '));
const unclearAmount = (text: string) => contains(text, [...choices, ...nonKilogramUnits]);

function amounts(text: string) {
  return [...text.matchAll(amountPattern)].map(match => {
    const { negative, numeric, written, half } = match.groups!;
    const base = numeric === undefined ? words.get(written)! : Number(numeric);
    const absolute = Math.abs(base) + (half ? 0.5 : 0);
    return { value: negative || base < 0 || numeric?.startsWith('-') ? -absolute : absolute,
      start: match.index, end: match.index + match[0].length };
  });
}

function amountRole(clause: string): 'receivedKg' | 'claimedKg' | undefined {
  // An expected-amount phrase can contain a receipt verb, such as "due to receive".
  if (contains(clause, groups.expected)) return 'claimedKg';
  return contains(clause, groups.received) ? 'receivedKg' : undefined;
}

function reportedAmounts(text: string, values: ReturnType<typeof amounts>) {
  if (unclearAmount(text)) return null;
  if (contains(text, zeroReceipt) && values.length === 1
    && contains(text, groups.expected) && isQuantity(values[0].value, 0.01)) {
    return { receivedKg: 0, claimedKg: values[0].value };
  }
  if (values.length !== 2 || contains(text, [...negatedReceipt, ...negatedNumber])) return null;
  const [first, second] = values;
  const between = text.slice(first.end, second.start);
  const comparison = boundary(pattern(comparisons)).exec(between);
  if (comparison && amountRole(text.slice(0, first.end)) === 'receivedKg'
    && isQuantity(first.value, 0) && isQuantity(second.value, 0.01)) {
    return { receivedKg: first.value, claimedKg: second.value };
  }
  for (const separator of between.matchAll(boundary(pattern(clauseBreaks), 'gu'))) {
    const start = first.end + separator.index;
    const left = amountRole(text.slice(0, start));
    const right = amountRole(text.slice(start + separator[0].length));
    if (!left || !right || left === right) continue;
    const [receivedKg, claimedKg] = left === 'receivedKg' ? [first.value, second.value] : [second.value, first.value];
    return isQuantity(receivedKg, 0) && isQuantity(claimedKg, 0.01) ? { receivedKg, claimedKg } : null;
  }
  return null;
}

export function readIncident(speech: string): Incident | null {
  const text = reportText(speech);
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
  receivedKg: ['received amount', 'received quantity', 'amount received', 'how much i got', 'मिली मात्रा', 'जितना मिला', 'ಸಿಕ್ಕ ಪ್ರಮಾಣ', 'கிடைத்த அளவு', 'వచ్చిన పరిమాణం'],
  claimedKg: ['expected amount', 'expected quantity', 'amount expected', 'अपेक्षित मात्रा', 'निर्‍धारित मात्रा', 'ನಿರೀಕ್ಷಿತ ಪ್ರಮಾಣ', 'எதிர்பார்த்த அளவு', 'ஆశించిన పరిమాణం'],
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
  if (unclearAmount(text)) return undefined;
  if (field === 'receivedKg' && contains(text, zeroReceipt) && amounts(text).every(amount => amount.value === 0)) return 0;
  if (contains(text, [...negatedReceipt, ...negatedNumber])) return undefined;
  const role = amountRole(text);
  if (role && role !== field) return undefined;
  const values = amounts(text);
  const value = values[0]?.value;
  return values.length === 1 && isQuantity(value, field === 'receivedKg' ? 0 : 0.01) ? value : undefined;
}

export function readIncidentParts(speech: string, focus?: IncidentField): IncidentParts {
  const text = reportText(speech);
  const commodity = readCommodity(text);
  const parts: IncidentParts = commodity ? { commodity } : {};
  if (unclearAmount(text)) return parts;
  const values = amounts(text);
  const quantities = reportedAmounts(text, values);
  if (quantities) return { ...parts, ...quantities };
  if (!values.length && contains(text, zeroReceipt)) return { ...parts, receivedKg: 0 };
  if (contains(text, [...negatedReceipt, ...negatedNumber])) return parts;
  if (values.length !== 1) return parts;
  const [amount] = values;
  const breaks = [...text.matchAll(boundary(pattern(clauseBreaks), 'gu'))];
  const before = breaks.findLast(match => match.index < amount.start);
  const after = breaks.find(match => match.index >= amount.end);
  const clause = text.slice(before ? before.index + before[0].length : 0, after?.index);
  const field = amountRole(clause) ?? (focus === 'commodity' ? undefined : focus);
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
  const text = reportText(speech);
  if (unclearAmount(text)) return null;
  const nextState = readState(text);
  const nextDistrict = nextState ?? state;
  const district = nextDistrict ? readDistrict(text, nextDistrict) : null;
  const commodity = findValue(text, commodityAliases);
  const card = readCard(text);
  const numbers = amounts(text);
  const both = reportedAmounts(text, numbers);
  const role = amountRole(text);
  const editIntent = contains(text, groups.change);
  const none = contains(text, zeroReceipt) && !numbers.length;
  if (!editIntent && !both && !none && !(numbers.length === 1 && role)) return null;
  if (numbers.length > 2 || (!both && !none && contains(text, [...negatedReceipt, ...negatedNumber]))) return null;

  const change: Amendment = { ...both };
  if (nextState) change.state = nextState;
  if (district) change.district = district;
  if (commodity) change.commodity = commodity;
  if (card) change.card = card;
  if (none) change.receivedKg = 0;
  if (!both && numbers.length) {
    const named = requestedRevision(text);
    let field = named === 'receivedKg' || named === 'claimedKg' ? named : role;
    if (numbers.length === 2) {
      const between = text.slice(numbers[0].end, numbers[1].start);
      if (!contains(between, ['to', 'into', 'with', 'से', 'की जगह', 'ಬದಲು', 'இருந்து', 'బదులు'])) return null;
      if (!field) {
        field = numbers[0].value === current.claimedKg ? 'claimedKg'
          : numbers[0].value === current.receivedKg ? 'receivedKg' : undefined;
      }
    }
    if (!field) return null;
    change[field] = numbers.at(-1)!.value;
  }
  return Object.keys(change).length ? change : null;
}
