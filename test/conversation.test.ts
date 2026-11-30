import assert from 'node:assert/strict';
import test from 'node:test';
import { begin, failed, hear, initialCall, lookupComplete, promptText, repeat, resume,
  saveComplete, speechFailure, summary } from '../src/conversation/machine.ts';
import { readIncident } from '../src/conversation/parse.ts';
import type { Call } from '../src/conversation/machine.ts';
import type { DemoRecord } from '../shared/domain.ts';

const id = '1234567890abcdef1234567890abcdef';
const record: DemoRecord = {
  state: 'Karnataka', district: 'Bengaluru Urban', card: 'PHH', commodity: 'rice', demoKg: 5, demonstration: true,
};

function inCall(...answers: string[]) {
  return answers.reduce((call, answer) => hear(call, answer), begin(initialCall(), id));
}

function lookup(received = 'three', claimed = 'five') {
  return inCall('English', 'I got only ' + received + ' kilos of rice, but expected ' + claimed,
    'yes', 'Karnataka', 'Bengaluru Urban', 'P. H. H.');
}

test('the demonstration guides one question at a time and recalculates before explicit save', () => {
  let call = lookup();
  assert.equal(call.phase, 'lookup');
  assert.deepEqual(call.effect, {
    kind: 'lookup', selection: { state: 'Karnataka', district: 'Bengaluru Urban', card: 'PHH', commodity: 'rice' },
  });

  call = lookupComplete(call, record);
  assert.equal(call.phase, 'prepare');
  assert.match(promptText(call), /difference is 2 kilograms/);
  assert.equal(summary(call)?.gap, 2);

  call = hear(call, 'yes');
  assert.equal(call.phase, 'review');
  assert.equal(call.effect, undefined);
  assert.equal(hear(call, 'prepare complaint').effect, undefined);
  assert.equal(hear(call, 'correct').effect, undefined);
  assert.equal(hear(call, 'सही है').effect, undefined);
  assert.match(promptText(hear(call, 'correct')), /Do you confirm saving/);
  assert.equal(summary(hear(call, 'Change the received quantity to two grams'))?.receivedKg, 3);

  call = hear(call, 'Change three kilos to two kilos');
  assert.equal(call.phase, 'review');
  assert.equal(summary(call)?.gap, 3);
  assert.match(promptText(call), /You received 2 kilograms/);
  assert.match(promptText(call), /shortage is 3/);
  assert.equal(call.effect, undefined);
  assert.equal(hear(call, 'yes but wait').effect, undefined);

  call = hear(call, 'yes');
  const save = call.effect;
  assert.equal(save?.kind, 'save');
  if (save?.kind !== 'save') throw new Error('Expected save');
  assert.equal(save.request.confirmed, true);
  assert.equal(save.request.draft.receivedKg, 2);
  const retry = hear(failed(call), 'retry');
  assert.deepEqual(retry.effect, save);

  call = saveComplete(call, {
    ...save.request.draft, demoKg: 5, shortageKg: 3, demonstration: true, confirmed: true,
    reference: 'DEMO-1042', submittedToGovernment: false, createdAt: new Date().toISOString(),
  });
  assert.match(promptText(call), /DEMO-1042/);
  assert.match(promptText(call, true), /DEMO, 1 0 4 2/);
  assert.match(promptText(call), /No official government submission/);
  assert.match(promptText(repeat(hear(call, 'What next?'))), /DEMO-1042/);
});

test('requires the location fields separately and recovers from missing records', () => {
  let call = inCall('English', 'I got three kilos of rice but expected five', 'yes', 'Karnataka Bengaluru Urban PHH');
  assert.equal(call.phase, 'district');
  assert.equal(call.card, undefined);
  call = hear(call, 'Hyderabad');
  assert.equal(call.phase, 'district');
  assert.match(promptText(call), /Bengaluru Urban/);
  assert.equal(lookupComplete(lookup(), null).phase, 'state');
  assert.equal(failed(lookup()).phase, 'lookupError');
  assert.equal(hear(failed(lookup()), 'retry').effect?.kind, 'lookup');
});

test('negative responses and no-shortage results do not initiate writes', () => {
  const prepare = lookupComplete(lookup(), record);
  assert.equal(hear(prepare, 'no').phase, 'ended');
  const review = hear(prepare, 'prepare complaint');
  const correction = hear(review, 'no');
  assert.equal(correction.phase, 'editReview');
  assert.equal(hear(correction, 'yes').effect, undefined);
  assert.equal(hear(correction, 'repeat').phase, 'review');
  assert.equal(hear(correction, 'repeat').effect, undefined);
  const noShortage = lookupComplete(lookup('five', 'six'), record);
  assert.equal(noShortage.phase, 'noShortage');
  assert.equal(hear(noShortage, 'save complaint').effect, undefined);
  assert.equal(hear(hear(noShortage, 'change five kilos to two kilos'), 'yes').phase, 'review');
});

test('understands bounded incident and confirmation phrases across five language configurations', () => {
  const scenarios = [
    ['English', 'en', 'I got 3kg of rice, but I expected 5kg', 'yes', 'Karnataka', 'Bengaluru Urban', 'PHH'],
    ['ಕನ್ನಡ', 'kn', 'ನನಗೆ ಮೂರು ಕಿಲೋ ಅಕ್ಕಿ ಸಿಕ್ಕಿತು, ಆದರೆ ಐದು ಕಿಲೋ ನಿರೀಕ್ಷಿಸಿದ್ದೆ', 'ಹೌದು', 'ಕರ್ನಾಟಕ', 'ಬೆಂಗಳೂರು ನಗರ', 'ಪಿ ಎಚ್ ಎಚ್'],
    ['हिन्दी', 'hi', 'मुझे ३ किलो चावल मिला, लेकिन ५ किलो मिलना चाहिए था', 'हाँ', 'कर्नाटक', 'बेंगलुरु', 'पी एच एच'],
    ['தமிழ்', 'ta', 'எனக்கு மூன்று கிலோ அரிசி கிடைத்தது, ஆனால் ஐந்து கிலோ எதிர்பார்த்தேன்', 'ஆம்', 'கர்நாடகா', 'பெங்களூரு', 'பி எச் எச்'],
    ['తెలుగు', 'te', 'నాకు మూడు కిలోల బియ్యం వచ్చింది, కానీ ఐదు కిలోలు వస్తుందని అనుకున్నాను', 'అవును', 'కర్ణాటక', 'బెంగళూరు', 'పి హెచ్ హెచ్'],
  ];
  for (const [language, key, incident, yes, state, district, card] of scenarios) {
    const initial: Call = inCall(language, incident);
    assert.equal(initial.language, key);
    assert.equal(initial.phase, 'confirmIncident', incident);
    const comparison = lookupComplete([yes, state, district, card].reduce((call, answer) => hear(call, answer), initial), record);
    assert.equal(comparison.phase, 'prepare', language);
    const save = hear(hear(comparison, yes), yes);
    assert.equal(save.phase, 'saving', language);
  }
  assert.equal(readIncident('I expected five kilos of rice but I got three')?.receivedKg, 3);
  assert.equal(readIncident('पाँच किलो चावल की उम्मीद थी लेकिन मुझे तीन किलो मिला')?.receivedKg, 3);
  assert.equal(readIncident('I got five kilos of rice but expected three'), null);
  assert.equal(readIncident('I did not receive 3 kilos of rice but expected 5'), null);
  assert.equal(readIncident('I expected five kilos of rice and arrived at three'), null);
  assert.equal(readIncident('I got three grams of rice but expected five'), null);
  assert.equal(readIncident('I got negative quantities. I received -3 kg rice but expected 5 kg.'), null);
});

test('asks only for missing fields and confirms the numbers before any lookup', () => {
  let call = inCall('English', 'I got three kilos of rice');
  assert.match(promptText(call), /How many kilos did you expect/);
  assert.equal(call.reported?.receivedKg, 3);
  call = hear(call, 'five or six');
  assert.equal(call.reported?.claimedKg, undefined);
  assert.match(promptText(call), /How many kilos did you expect/);
  call = hear(call, 'five');
  assert.equal(call.phase, 'confirmIncident');
  assert.match(promptText(call), /got 3 kilograms and expected 5/);
  assert.equal(call.effect, undefined);
  call = hear(call, 'Actually, I received two kilos');
  assert.equal(call.phase, 'confirmIncident');
  assert.match(promptText(call), /got 2 kilograms and expected 5/);
  assert.equal(hear(call, 'yes').phase, 'state');

  const noGrain = inCall('English', 'I received three kilos but expected five');
  assert.equal(noGrain.focus, 'commodity');
  assert.equal(hear(noGrain, 'wheat').incident?.commodity, 'wheat');
  const clipped = inCall('English', 'I receive 3 kilos of rice');
  assert.equal(clipped.focus, 'claimedKg');
  assert.equal(hear(clipped, 'I expect 5 kilos').incident?.claimedKg, 5);
});

test('empty replies are ignored and an unsupported language stays at language selection', () => {
  const call = begin(initialCall(), id);
  assert.strictEqual(hear(call, '  '), call);
  const unknown = hear(call, 'French');
  assert.equal(unknown.phase, 'language');
  assert.equal(unknown.language, 'en');
  assert.equal(unknown.failures, 1);
  assert.equal(unknown.effect, undefined);
  const selected = hear(unknown, 'Tamil');
  assert.equal(selected.language, 'ta');
  assert.equal(selected.phase, 'incident');
  assert.equal(selected.failures, 0);
});

test('invalid corrections preserve the quantities and require a new review', () => {
  const review = hear(lookupComplete(lookup(), record), 'yes');
  for (const reply of ['Actually I received six kilos', 'Set the received quantity to 101 kg']) {
    const revised = hear(review, reply);
    assert.equal(revised.phase, 'editReview');
    assert.equal(revised.incident?.receivedKg, 3);
    assert.equal(revised.effect, undefined);
    assert.equal(hear(revised, 'save complaint').effect, undefined);
  }
  const corrected = hear(review, 'Actually I received 2.5 kg');
  assert.equal(summary(corrected)?.gap, 2.5);
  assert.equal(corrected.effect, undefined);
  assert.equal(hear(corrected, 'save complaint').effect?.kind, 'save');
});

test('handles mixed-script phrases without switching the selected speech language', () => {
  const scenarios = [
    ['Hindi', 'मुझे तीन kg rice मिला, lekin paanch kg expected था'],
    ['Kannada', 'ನನಗೆ mooru kg rice ಸಿಕ್ಕಿತು, ಆದರೆ five kg expected'],
    ['Tamil', 'எனக்கு three kg rice கிடைத்தது, ஆனால் ஐந்து kg expected'],
    ['Telugu', 'నాకు మూడు kg rice వచ్చింది, కానీ five kg expected'],
  ];
  for (const [language, spoken] of scenarios) {
    const call = inCall(language, spoken);
    assert.equal(call.phase, 'confirmIncident', spoken);
    assert.deepEqual(call.incident, { category: 'shortage', commodity: 'rice', receivedKg: 3, claimedKg: 5 });
    assert.notEqual(call.language, 'en');
  }
});

test('recognition failures retain the draft, slow the second prompt, and reset on valid input', () => {
  let call = inCall('English', 'I got three kilos of rice');
  call = speechFailure(call, 'noSpeech');
  assert.match(promptText(call), /didn’t hear you.*How many kilos did you expect/);
  assert.equal(call.failures, 1);
  call = speechFailure(call, 'timeout');
  assert.match(promptText(call), /Time ran out.*try slowly.*guided demo/);
  assert.equal(call.failures, 2);
  assert.equal(call.reported?.receivedKg, 3);
  call = speechFailure(call, 'unrecognized');
  assert.match(promptText(call), /Tap the microphone/);
  const recovered = hear(resume(call), 'five');
  assert.equal(recovered.failures, 0);
  assert.equal(recovered.phase, 'confirmIncident');

  const review = hear(lookupComplete(lookup(), record), 'yes');
  assert.equal(hear(hear(review, 'unknown phrase'), 'unknown phrase').failures, 2);
});

test('supports reviewed corrections, back, and pause without reusing a stale location or consent', () => {
  let call = hear(lookupComplete(lookup(), record), 'yes');
  const ambiguous = hear(call, 'Actually I received two or three kilos');
  assert.equal(ambiguous.revision?.field, 'receivedKg');
  assert.equal(summary(ambiguous)?.receivedKg, 3);
  call = hear(call, 'change the district');
  assert.equal(call.revision?.field, 'district');
  assert.match(promptText(call), /Which district/);
  assert.equal(hear(call, 'go back').phase, 'review');
  assert.equal(hear(call, 'Bengaluru or Mysuru').revision?.field, 'district');
  call = hear(call, 'Mysore');
  assert.equal(call.effect?.kind, 'lookup');
  if (call.effect?.kind !== 'lookup') throw new Error('Expected lookup');
  assert.deepEqual(call.effect.selection, { state: 'Karnataka', district: 'Mysuru', card: 'PHH', commodity: 'rice' });
  call = lookupComplete(call, { ...record, district: 'Mysuru', demoKg: 6 });
  assert.equal(call.phase, 'review');
  assert.equal(summary(call)?.gap, 3);
  const paused = hear(call, 'stop');
  assert.equal(paused.paused, true);
  assert.equal(paused.effect, undefined);
  assert.equal(resume(paused).incident?.receivedKg, 3);
  assert.equal(hear(call, 'go back').phase, 'prepare');
});

test('redacts identifiers without disturbing the current question', () => {
  const call = inCall('Hindi', 'मुझे तीन किलो rice मिला');
  const privateReply = hear(call, 'मेरा आधार १२३४ ५६७८ ९०१२ है', 'voice');
  assert.equal(privateReply.heard, undefined);
  assert.equal(privateReply.focus, 'claimedKg');
  assert.match(promptText(privateReply), /आधार और राशन कार्ड नंबर न बताएं/);
  assert.equal(hear(call, 'My name is Example', 'voice').heard, undefined);
  assert.equal(hear(call, 'my ration card number is ABC123', 'voice').heard, undefined);
  const next = hear(privateReply, 'पाँच');
  assert.equal(next.phase, 'confirmIncident');
  assert.equal(next.incident?.receivedKg, 3);
});

test('complete calls accept conversational reports, corrections and commands in each supported language', () => {
  const scenarios = [
    ['Please use English', 'Five kilos of rice were due, but the shop handed me three kilos', 'Those details are right.',
      'The shop is in Karnataka', 'It is in Bangalore Urban', 'We have a priority household card',
      'Could you write up a demo complaint for me?', 'Actually they gave me two and a half kilos',
      'Please go ahead and save my complaint now', 'Could I hear the reference again, please?'],
    ['हिन्दी में बात करें', 'दुकानदार ने बस तीन किलो चावल दिया, पाँच किलो मेरा हक़ था', 'बिल्कुल सही',
      'दुकान कर्नाटक में है', 'दुकान बेंगलुरू जिले में है', 'हमारा कार्ड पी एच एच है',
      'मेरी डेमो शिकायत तैयार कर दीजिए', 'असल में मुझे ढाई किलो ही दिया', 'कृपया मेरी शिकायत सहेज दीजिए',
      'कृपया संदर्भ नंबर दोबारा बताइए'],
    ['ಕನ್ನಡ', 'ಐದು ಕಿಲೋ ಅಕ್ಕಿ ಸಿಗಬೇಕಿತ್ತು, ಅಂಗಡಿಯವರು ಕೇವಲ ಮೂರು ಕಿಲೋ ಕೊಟ್ಟರು', 'ಅದು ಸರಿ',
      'ಅಂಗಡಿ ಕರ್ನಾಟಕದಲ್ಲಿ ಇದೆ', 'ಅಂಗಡಿ ಬೆಂಗಳೂರಿನಲ್ಲಿ ಇದೆ', 'ನನ್ನದು ಪಿ ಎಚ್ ಎಚ್',
      'ನನ್ನ ದೂರನ್ನು ಸಿದ್ಧಪಡಿಸಿ', 'ವಾಸ್ತವವಾಗಿ ಎರಡೂವರೆ ಕಿಲೋ ಕೊಟ್ಟರು', 'ದಯವಿಟ್ಟು ನನ್ನ ದೂರನ್ನು ಉಳಿಸಿಬಿಡಿ',
      'ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ'],
    ['தமிழ்', 'வர வேண்டியது ஐந்து கிலோ அரிசி, கடையில் மூணு கிலோ மட்டும் கொடுத்தாங்க', 'அது சரி',
      'கடை கர்நாடகாவில் உள்ளது', 'கடை பெங்களூரில் உள்ளது', 'எங்கள் அட்டை பி எச் எச்',
      'என் புகாரைத் தயார் செய்யுங்கள்', 'உண்மையில் ரெண்டரை கிலோ கொடுத்தாங்க', 'தயவுசெய்து என் புகாரைச் சேமியுங்கள்',
      'குறிப்பு எண் மீண்டும் சொல்லுங்கள்'],
    ['తెలుగు', 'ఐదు కిలోలు రావాల్సింది కానీ బియ్యం మూడు కిలోలు ఇచ్చారు', 'అది సరైనది',
      'దుకాణం కర్ణాటకలో ఉంది', 'దుకాణం బెంగళూరులో ఉంది', 'మా కార్డు పి హెచ్ హెచ్',
      'నా ఫిర్యాదును సిద్ధం చేయండి', 'నిజానికి రెండున్నర కిలోలు ఇచ్చారు', 'దయచేసి నా ఫిర్యాదును సేవ్ చెయ్యండి',
      'సూచన సంఖ్య మరోసారి చెప్పండి'],
  ];
  for (const [language, report, confirm, state, district, card, prepare, correction, saveReply, repeatReply] of scenarios) {
    let call = inCall(language, report, confirm, state, district, card);
    assert.equal(call.effect?.kind, 'lookup', report);
    call = hear(lookupComplete(call, record), prepare);
    assert.equal(call.phase, 'review', prepare);
    call = hear(call, correction);
    assert.equal(summary(call)?.receivedKg, 2.5, correction);
    assert.equal(summary(call)?.gap, 2.5);
    assert.equal(call.effect, undefined);
    if (call.language !== 'en') assert.doesNotMatch(promptText(call, true), /Bengaluru Urban|Karnataka/);
    call = hear(call, saveReply);
    assert.equal(call.effect?.kind, 'save', saveReply);
    if (call.effect?.kind !== 'save') throw new Error('Expected save');
    call = saveComplete(call, { ...call.effect.request.draft, demoKg: 5, shortageKg: 2.5,
      demonstration: true, confirmed: true, reference: 'DEMO-1042',
      submittedToGovernment: false, createdAt: '2026-11-30T00:00:00Z' });
    assert.match(promptText(hear(call, repeatReply)), /DEMO-1042/, repeatReply);
  }
});

test('interprets comparison phrasing and unsupported or uncertain quantities conservatively', () => {
  assert.equal(readIncident('I took home two and a half kilos of rice out of five')?.receivedKg, 2.5);
  assert.equal(readIncident('Five kilos of rice were due and I got three')?.claimedKg, 5);
  assert.equal(readIncident('I received half a kilo of rice rather than five')?.receivedKg, 0.5);
  assert.equal(readIncident('No rice at all. I expected five kilos; I got nothing at all')?.receivedKg, 0);
  assert.equal(readIncident('மூன்று கிலோ அரிசி கிடைக்கவில்லை, ஆனால் ஐந்து கிலோ கிடைக்க வேண்டும்'), null);
  assert.equal(readIncident('I got minus three kilos of rice but expected five'), null);
  assert.equal(readIncident('I got around three kilos of rice but expected five'), null);
  assert.equal(readIncident('I got three pounds of rice but expected five'), null);
  for (const reply of ['two kilos or three', 'did not receive three kilos', 'approximately two kilos', 'not five kilos', '−3']) {
    const call = inCall('English', 'Rice', reply);
    assert.equal(call.focus, 'receivedKg', reply);
    assert.equal(call.reported?.receivedKg, undefined, reply);
  }

  const directReport = inCall('The shop gave me only three kilos of rice');
  assert.equal(directReport.focus, 'claimedKg');
  const switched = hear(directReport, 'Could we continue in Tamil');
  assert.equal(switched.language, 'ta');
  assert.equal(switched.reported?.receivedKg, 3);
  assert.match(promptText(switched), /எதிர்பார்த்தீர்கள்/);
  assert.equal(hear(switched, 'ஐந்து கிலோ').phase, 'confirmIncident');
});

test('uncertain and reported consent never bypass final confirmation', () => {
  const review = hear(lookupComplete(lookup(), record), 'Could you create a complaint for me');
  assert.equal(review.phase, 'review');
  for (const phrase of [
    'yes?', 'sure', 'yes but wait', 'only save if everything is right', 'please do not save it',
    'I told him to save my complaint', 'did you save my complaint?', 'what happens if you save it?',
    'please save it and change the district', 'हाँ लेकिन बाद में सहेजें', 'मेरी शिकायत मत सहेजें',
    'ದೂರನ್ನು ಉಳಿಸಬೇಡಿ', 'புகாரைச் சேமிக்காதீர்கள்', 'ఫిర్యాదు సేవ్ చేయవద్దు',
  ]) {
    assert.equal(hear(review, phrase).effect, undefined, phrase);
  }
  assert.equal(hear(review, 'I approve saving this demo complaint').effect?.kind, 'save');
  assert.equal(hear(review, 'yes complaint save karo').effect?.kind, 'save');
  assert.equal(hear(review, 'take me back to the previous question').phase, 'prepare');
  assert.equal(hear(review, 'please pause this call').paused, true);
});
