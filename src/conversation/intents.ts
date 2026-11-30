import { boundary, contains, normalize, pattern } from './text.ts';

const acknowledgments = {
  yes: ['yes', 'yeah', 'yep', 'go ahead', 'i confirm', 'i agree', 'i approve', 'you have my permission',
    'हाँ', 'हां', 'जी हाँ', 'जी हां', 'मेरी सहमति है', 'haan', 'ಹೌದು', 'ಹೌದು ಮಾಡಿ', 'ನನ್ನ ಒಪ್ಪಿಗೆ ಇದೆ', 'ಹೂಂ',
    'ஆம்', 'ஆமாம்', 'செய்யலாம்', 'எனக்குச் சம்மதம்', 'அனுமதிக்கிறேன்', 'అవును', 'నా అంగీకారం ఉంది', 'చేయండి'],
  correct: ['correct', 'right', 'that is right', "that's right", 'that is correct', "that's correct", 'those details are right',
    'सही है', 'बिल्कुल सही', 'ಸರಿ', 'ಅದು ಸರಿ', 'சரி', 'அது சரி', 'సరే', 'అది సరైనది'],
  no: ['no', 'no thanks', 'not correct', 'incorrect', 'not now', 'i disagree',
    'नहीं', 'नही', 'अभी नहीं', 'ಇಲ್ಲ', 'ಬೇಡ', 'இல்லை', 'வேண்டாம்', 'కాదు', 'వద్దు'],
  repeat: ['repeat', 'say it again', 'once more', 'दोहराएँ', 'दोहराएं', 'फिर से बताएं', 'ಮತ್ತೆ ಹೇಳಿ',
    'திரும்பச் சொல்', 'மீண்டும் சொல்', 'మళ్లీ చెప్పు', 'మళ్ళీ చెప్పు'],
  end: ['end call', 'end the call', 'hang up', 'cancel', 'cancel complaint', 'कॉल ख़त्म करें', 'कॉल खत्म करें',
    'बंद करें', 'ಕರೆ ಮುಗಿಸಿ', 'அழைப்பை முடிக்கவும்', 'கால் முடி', 'కాల్ ముగించండి'],
  retry: ['retry', 'try again', 'फिर कोशिश करें', 'फिर से कोशिश करें', 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', 'மீண்டும் முயற்சி', 'మళ్లీ ప్రయత్నించు'],
  back: ['go back', 'back', 'previous question', 'पीछे जाएँ', 'वापस जाएँ', 'ಹಿಂದೆ ಹೋಗಿ', 'பின்னால் போ', 'వెనక్కి వెళ్లు'],
  stop: ['stop', 'pause', 'pause the call', 'रुको', 'रुकिए', 'ನಿಲ್ಲಿಸಿ', 'நிறுத்து', 'ఆపు'],
  restart: ['restart', 'start over', 'restart the call', 'फिर से शुरू करें', 'ಮತ್ತೆ ಆರಂಭಿಸಿ', 'மீண்டும் தொடங்கு', 'మళ్లీ మొదలు పెట్టు'],
} as const;

const polite = ['please', 'yes please', 'kindly', 'sure', 'okay', 'ok', 'now', 'thanks', 'thank you',
  'कृपया', 'जी', 'अब', 'प्लीज़', 'ದಯವಿಟ್ಟು', 'ಈಗ', 'தயவுசெய்து', 'இப்போது', 'దయచేసి', 'ఇప్పుడు'];
const edgePoliteness = pattern(polite);
const trimPoliteness = new RegExp(`^(?:${edgePoliteness})\\s+|\\s+(?:${edgePoliteness})$`, 'gu');
const refusal = ['no', 'not', 'never', "don't", 'dont', 'do not', "can't", 'cannot', 'नहीं', 'नही', 'मत', 'न करें',
  'ಇಲ್ಲ', 'ಬೇಡ', 'ಮಾಡಬೇಡಿ', 'ಉಳಿಸಬೇಡಿ', 'இல்லை', 'வேண்டாம்', 'வேண்டியதில்லை', 'சேமிக்காதே', 'சேமிக்காதீர்கள்',
  'వద్దు', 'కాదు', 'చేయవద్దు', 'చేయకండి', 'దాచవద్దు'];
const qualified = ['but', 'however', 'if', 'unless', 'maybe', 'probably', 'instead', 'wait', 'hold on', 'later',
  'not yet', 'लेकिन', 'मगर', 'अगर', 'शायद', 'बाद में', 'रुकिए', 'ಆದರೆ', 'ಒಂದು ವೇಳೆ', 'ಬಹುಶಃ', 'ನಂತರ',
  'ஆனால்', 'என்றால்', 'ஒருவேளை', 'பிறகு', 'కానీ', 'ఒకవేళ', 'బహుశా', 'తర్వాత', 'ఆగండి'];
const question = ['how', 'why', 'what happens', 'what if', 'whether', 'should i', 'should we', 'did you', 'is it saved',
  'कैसे', 'क्यों', 'क्या होगा', 'क्या मुझे', 'ಹೇಗೆ', 'ಯಾಕೆ', 'ಏನಾಗುತ್ತದೆ', 'எப்படி', 'ஏன்', 'என்ன ஆகும்', 'ఎలా', 'ఎందుకు', 'ఏమవుతుంది'];

const complaint = ['complaint', 'draft', 'demo record', 'शिकायत', 'ದೂರು', 'ದೂರನ್ನು',
  'புகார்', 'புகாரை', 'புகாரைச்', 'புகாரைத்', 'ఫిర్యాదు', 'ఫిర్యాదును'];
const call = ['call', 'session', 'conversation', 'कॉल', 'बातचीत', 'ಕರೆ', 'ಕರೆಯನ್ನು', 'அழைப்பு', 'அழைப்பை', 'கால்', 'కాల్', 'సంభాషణ'];
const again = ['again', 'once more', 'one more time', 'फिर', 'दोबारा', 'दुबारा', 'ಮತ್ತೆ', 'ಮತ್ತೊಮ್ಮೆ', 'மீண்டும்', 'திரும்ப', 'మళ్లీ', 'మళ్ళీ', 'మరోసారి'];

const grammar = {
  repeat: {
    action: ['repeat', 'read back', 'say', 'tell', 'read', 'hear', 'दोहराइए', 'दोहरा दें', 'बताइए', 'बताओ', 'बोलिए',
      'ಹೇಳಿ', 'ಓದಿ', 'ಕೇಳಬೇಕು', 'சொல்லுங்கள்', 'சொல்லவும்', 'வாசியுங்கள்', 'చెప్పండి', 'వినాలి', 'చదవండి'],
    target: [...again, 'reference', 'summary', 'question', 'संदर्भ नंबर', 'सारांश', 'ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ', 'ಸಾರಾಂಶ',
      'குறிப்பு எண்', 'சுருக்கம்', 'సూచన సంఖ్య', 'సారాంశం'],
  },
  retry: { action: ['try', 'retry', 'कोशिश', 'प्रयास', 'ಪ್ರಯತ್ನಿಸಿ', 'முயற்சி', 'ప్రయత్నించండి', 'ప్రయత్నించు'], target: again },
  back: { action: ['go back', 'return', 'previous', 'वापस', 'पिछला', 'ಹಿಂದೆ', 'ಹಿಂದಿನ', 'முந்தைய', 'பின்னால்', 'వెనక్కి', 'మునుపటి'],
    target: ['step', 'question', 'answer', 'one step', 'सवाल', 'प्रश्न', 'ಪ್ರಶ್ನೆ', 'பதில்', 'கேள்வி', 'ప్రశ్న', 'జవాబు'] },
  stop: { action: ['pause', 'hold', 'stop listening', 'रोकिए', 'रोकें', 'ನಿಲ್ಲಿಸಿ', 'நிறுத்துங்கள்', 'நிறுத்து', 'ఆపండి', 'ఆపు'], target: call },
  end: { action: ['end', 'close', 'finish', 'disconnect', 'समाप्त', 'खत्म', 'बंद', 'ಮುಗಿಸಿ', 'முடிக்கவும்', 'முடியுங்கள்', 'ముగించండి'], target: call },
  restart: { action: ['restart', 'start', 'begin', 'शुरू', 'आरंभ', 'ಆರಂಭಿಸಿ', 'ಪ್ರಾರಂಭಿಸಿ', 'தொடங்குங்கள்', 'தொடங்கலாம்', 'మొదలుపెట్టండి', 'ప్రారంభించండి'],
    target: [...again, 'over', 'from scratch', 'from the beginning', 'शुरुआत से', 'ಮೊದಲಿನಿಂದ', 'முதலிலிருந்து', 'మొదటి నుంచి'] },
  prepare: { action: ['prepare', 'draft', 'write up', 'write', 'make', 'create', 'तैयार', 'बनाइए', 'ಸಿದ್ಧಪಡಿಸಿ', 'ತಯಾರಿಸಿ',
    'தயாரியுங்கள்', 'தயார்', 'உருவாக்குங்கள்', 'తయారు', 'సిద్ధం'], target: complaint.filter(word => word !== 'draft') },
  save: { action: ['save', 'saving', 'store', 'keep', 'सहेज', 'सहेजें', 'सहेजिए', 'सेव', 'दर्ज', 'ಉಳಿಸಿ', 'ಉಳಿಸಬಹುದು', 'ಸೇವ್',
    'சேமிக்கவும்', 'சேமி', 'சேமியுங்கள்', 'சேமிக்கலாம்', 'சேமித்து', 'సేవ్', 'దాచండి', 'నమోదు చేయండి'],
    target: [...complaint, 'it', 'this', 'इसे', 'ಇದನ್ನು', 'இதை', 'దీన్ని', 'దాన్ని'] },
};

type Intent = keyof typeof acknowledgments | keyof typeof grammar;

const saveAgreement = new RegExp('^(?:' + [
  "(?:(?:yes|yeah|go ahead(?: and)?|you (?:can|may)|i want you to|i would like you to|please|just) )*"
    + '(?:save|store) (?:(?:my|the|this) )?(?:demo complaint|complaint|draft|demo record|record|it|this)(?: for me)?',
  'i (?:confirm|approve|consent to) (?:saving|storing) (?:(?:my|the|this) )?(?:demo complaint|complaint|draft|demo record|record|it|this)',
  '(?:(?:हाँ|हां|जी हाँ|जी हां|haan|yes) )?(?:(?:मेरी|इस|यह|डेमो|the|my|demo) )*'
    + '(?:शिकायत(?: को)?|complaint|इसे) (?:सहेज(?: दें| दीजिए| लीजिए)?|सहेजें|सहेजिए|सेव कर (?:दो|दीजिए|दें)|दर्ज कर (?:दें|दीजिए)|save (?:kar do|karo|kar dijiye))',
  '(?:(?:ಹೌದು|yes) )?(?:(?:ನನ್ನ|ಈ|ಡೆಮೋ|my|demo) )*'
    + '(?:ದೂರನ್ನು|ದೂರು|complaint|ಇದನ್ನು) (?:ಉಳಿಸಿ(?:ಬಿಡಿ)?|ಉಳಿಸಬಹುದು|ಸೇವ್ ಮಾಡಿ|save maadi)',
  '(?:(?:ஆம்|ஆமாம்|yes) )?(?:(?:என்|இந்த|டெமோ|my|demo) )*'
    + '(?:புகாரைச்?|புகார்|complaint|இதை) (?:சேமிக்கவும்|சேமி|சேமியுங்கள்|சேமிக்கலாம்|சேமித்து விடுங்கள்|save pannunga)',
  '(?:(?:అవును|yes) )?(?:(?:నా|ఈ|డెమో|my|demo) )*'
    + '(?:ఫిర్యాదును|ఫిర్యాదు|complaint|దీన్ని|దాన్ని) (?:సేవ్ చేయండి|సేవ్ చెయ్యండి|దాచండి|నమోదు చేయండి|save cheyandi)',
].join('|') + ')$', 'u');

export function command(speech: string): Intent | null {
  let text = normalize(speech).replace(/[.\s]+$/, '');
  let previous: string;
  do {
    previous = text;
    text = text.replace(trimPoliteness, '').trim();
  } while (text !== previous);

  for (const [intent, phrases] of Object.entries(acknowledgments)) {
    if (phrases.some(phrase => normalize(phrase) === text)) {
      return intent === 'yes' && /[?？]\s*$/.test(speech) ? null : intent as Intent;
    }
  }
  if (contains(text, qualified) || contains(text, question)) return null;
  const denied = contains(text, refusal);
  if (!denied && !/[?？]\s*$/.test(speech) && saveAgreement.test(text)) return 'save';
  const matches = (Object.entries(grammar) as [keyof typeof grammar, typeof grammar.save][])
    .filter(([, { action, target }]) => {
      // One occurrence cannot count as both a verb and its object.
      const verb = boundary(pattern(action)).exec(text);
      return verb && contains(text.slice(0, verb.index) + ' ' + text.slice(verb.index + verb[0].length), target);
    }).map(([intent]) => intent);
  if (matches.length !== 1) return null;
  const [intent] = matches;
  if (denied) return intent === 'prepare' || intent === 'save' ? 'no' : null;
  return intent === 'save' ? null : intent;
}
