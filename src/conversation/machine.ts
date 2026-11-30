import { districts, isQuantity, parseDraft, shortage } from '../../shared/domain.ts';
import type { Card, Complaint, DemoRecord, Draft, Incident, Language, SaveRequest, Selection, StateName } from '../../shared/domain.ts';
import { copy, fill } from './copy.ts';
import type { MessageKey } from './copy.ts';
import { command } from './intents.ts';
import { hasPrivateDetails, readAmendment, readAmount, readCard, readCommodity, readDistrict,
  readIncident, readIncidentParts, readLanguage, readState, requestedRevision, requestedLanguage, localizeLocation,
  wantsCorrection } from './parse.ts';
import type { IncidentField, IncidentParts, RevisionField } from './parse.ts';
import { speechCopy } from './speech-copy.ts';
import type { VoiceCopyKey } from './speech-copy.ts';

export type Phase = 'idle' | 'language' | 'incident' | 'confirmIncident' | 'editIncident'
  | 'state' | 'district' | 'card' | 'lookup' | 'lookupError' | 'prepare' | 'noShortage'
  | 'review' | 'editReview' | 'revise' | 'saving' | 'saveError' | 'saved' | 'ended';

type Effect = { kind: 'lookup'; selection: Selection } | { kind: 'save'; request: SaveRequest };
type Variables = Record<string, string | number>;
type Revision = { field: RevisionField; from: 'confirmIncident' | 'prepare' | 'review'; nextState?: StateName };
export type RecoveryReason = 'noSpeech' | 'unrecognized' | 'timeout' | 'privateInput';
export type InputSource = 'voice' | 'typed' | 'sample';

export type Call = {
  phase: Phase;
  language: Language;
  turn: number;
  prompt: MessageKey | VoiceCopyKey;
  values: Variables;
  failures: number;
  recovery?: RecoveryReason;
  paused?: boolean;
  requestId?: string;
  heard?: string;
  inputSource?: InputSource;
  reported?: IncidentParts;
  focus?: IncidentField;
  revision?: Revision;
  incident?: Incident;
  state?: StateName;
  district?: string;
  card?: Card;
  record?: DemoRecord;
  afterLookup?: 'prepare' | 'review';
  complaint?: Complaint;
  effect?: Effect;
};

export function initialCall(language: Language = 'en'): Call {
  return { phase: 'idle', language, turn: 0, prompt: 'welcome', values: {}, failures: 0 };
}

function move(call: Call, phase: Phase, prompt: Call['prompt'], values: Variables = {}): Call {
  return { ...call, phase, prompt, turn: call.turn + 1, values, effect: undefined,
    failures: 0, recovery: undefined, paused: false };
}

export function speechFailure(call: Call, reason: RecoveryReason): Call {
  return { ...call, turn: call.turn + 1, failures: call.failures + 1, recovery: reason };
}

export function resume(call: Call): Call {
  return { ...call, turn: call.turn + 1, paused: false, failures: 0, recovery: undefined };
}

function clarify(call: Call, phase: Phase, prompt: Call['prompt'], values: Variables = {}): Call {
  return speechFailure({ ...call, phase, prompt, values }, 'unrecognized');
}

export function begin(call: Call, requestId: string): Call {
  return move({ ...initialCall(call.language), turn: call.turn, requestId }, 'language', 'welcome');
}

export function repeat(call: Call): Call {
  if (call.paused || call.failures >= 3) return resume(call);
  if (call.phase === 'saved' && call.complaint) {
    return move(call, 'saved', 'saved', { reference: call.complaint.reference });
  }
  if (call.phase === 'editIncident' && call.incident) return incidentConfirmation(call, call.incident);
  if (call.phase === 'editReview') return showComparison(call, call.afterLookup ?? 'prepare');
  return call.effect ? call : { ...call, turn: call.turn + 1 };
}

export function end(call: Call): Call {
  if (call.phase === 'saving' || call.phase === 'idle' || call.phase === 'ended') return call;
  return move(call, 'ended', 'ended');
}

export function chooseLanguage(call: Call, language: Language): Call {
  if (call.effect) return call;
  const updated = { ...call, language };
  if (call.phase === 'language') return move(updated, 'incident', 'incident');
  if (call.language === language || call.phase === 'idle') return updated;
  return { ...updated, turn: call.turn + 1 };
}

export function promptText(call: Call, aloud = false) {
  const localized = speechCopy[call.language];
  if (call.paused) return localized.paused;
  const values = { ...call.values };
  if (typeof values.grain === 'string' && (values.grain === 'rice' || values.grain === 'wheat')) {
    values.grain = copy[call.language][values.grain];
  }
  for (const field of ['state', 'district']) {
    if (typeof values[field] === 'string') values[field] = localizeLocation(values[field], call.language);
  }
  if (aloud && typeof values.card === 'string') values.card = values.card.split('').join(' ');
  if (aloud && typeof values.reference === 'string') {
    const [prefix, digits] = values.reference.split('-');
    values.reference = prefix + ', ' + [...digits].join(' ');
  }
  const prompts = { ...copy[call.language], ...localized };
  const prompt = fill(prompts[call.prompt], values);
  if (!call.recovery) return prompt;
  return [localized[call.recovery], call.failures >= 2 ? localized.slow : '', prompt,
    call.failures >= 3 ? localized.wait : ''].filter(Boolean).join(' ');
}

export function summary(call: Call) {
  if (!call.incident) return null;
  const demoKg = call.record?.demoKg;
  const gap = demoKg === undefined ? undefined : shortage(demoKg, call.incident.receivedKg);
  return { ...call.incident, state: call.state, district: call.district, card: call.card, demoKg, gap };
}

function incidentConfirmation(call: Call, incident: Incident): Call {
  return move({ ...call, incident, focus: undefined, revision: undefined }, 'confirmIncident', 'confirmIncident', incidentValues(incident));
}

const incidentPrompts = { commodity: 'askGrain', receivedKg: 'askReceived', claimedKg: 'askExpected' } as const;

function collectIncident(call: Call, text: string) {
  const parts = readIncidentParts(text, call.focus);
  if (!Object.keys(parts).length) {
    return clarify(call, 'incident', call.focus ? incidentPrompts[call.focus] : 'incidentHelp');
  }
  const reported = { ...call.reported, ...parts };
  const { commodity, receivedKg, claimedKg } = reported;
  if (commodity && receivedKg !== undefined && claimedKg !== undefined) {
    if (receivedKg < claimedKg) return incidentConfirmation({ ...call, reported },
      { category: 'shortage', commodity, receivedKg, claimedKg });
    return move({ ...call, reported: { commodity, receivedKg }, focus: 'claimedKg' }, 'incident', 'quantityConflict');
  }
  const focus = !commodity ? 'commodity' : receivedKg === undefined ? 'receivedKg' : 'claimedKg';
  return move({ ...call, reported, focus }, 'incident', incidentPrompts[focus]);
}

function incidentValues(incident: Incident): Variables {
  return { grain: incident.commodity, received: incident.receivedKg, claimed: incident.claimedKg };
}

function districtPrompt(call: Call, state: StateName): Call {
  return move({ ...call, state, district: undefined, record: undefined }, 'district', 'district', { state });
}

const districtValues = (state: StateName) => ({ state, district: districts[state].join(', ') });

function startLookup(call: Call, card: Card, afterLookup: 'prepare' | 'review'): Call {
  if (!call.incident || !call.state || !call.district) return move(call, 'state', 'state');
  const selection = { state: call.state, district: call.district, card, commodity: call.incident.commodity };
  return { ...move({ ...call, card, record: undefined, afterLookup }, 'lookup', 'lookup'),
    effect: { kind: 'lookup', selection } };
}

function showComparison(call: Call, mode: 'prepare' | 'review'): Call {
  const { incident, record } = call;
  if (!incident || !record) return move(call, 'state', 'state');
  const gap = shortage(record.demoKg, incident.receivedKg);
  const values = { ...incidentValues(incident), demo: record.demoKg, gap,
    state: record.state, district: record.district, card: record.card };
  if (gap === 0) return move(call, 'noShortage', 'noShortage', values);
  return move(call, mode, mode, values);
}

export function lookupComplete(call: Call, record: DemoRecord | null): Call {
  if (call.phase !== 'lookup') return call;
  if (!record) return move({ ...call, state: undefined, district: undefined, card: undefined }, 'state', 'missing');
  return showComparison({ ...call, record }, call.afterLookup ?? 'prepare');
}

function startSave(call: Call): Call {
  const draft: Draft | null = parseDraft({
    ...call.incident, state: call.state, district: call.district, card: call.card,
  });
  if (!call.requestId || !draft || !call.record || shortage(call.record.demoKg, draft.receivedKg) === 0) return call;
  return {
    ...move(call, 'saving', 'saving'),
    effect: { kind: 'save', request: { draft, confirmed: true, requestId: call.requestId } },
  };
}

export function saveComplete(call: Call, complaint: Complaint): Call {
  if (call.phase !== 'saving') return call;
  return move({ ...call, complaint }, 'saved', 'saved', { reference: complaint.reference });
}

export function failed(call: Call): Call {
  if (call.phase === 'lookup') return move(call, 'lookupError', 'lookupError');
  if (call.phase === 'saving') return move(call, 'saveError', 'saveError');
  return call;
}

function applyCorrection(call: Call, text: string): Call | null {
  const { incident } = call;
  if (!incident) return null;
  const change = readAmendment(text, incident, call.state);
  if (!change) return null;
  const changedIncident: Incident = {
    category: incident.category,
    commodity: change.commodity ?? incident.commodity,
    receivedKg: change.receivedKg ?? incident.receivedKg,
    claimedKg: change.claimedKg ?? incident.claimedKg,
  };
  const fixingInitial = call.phase === 'editIncident' || call.phase === 'confirmIncident';
  if (!isQuantity(changedIncident.receivedKg, 0) || !isQuantity(changedIncident.claimedKg, 0.01)
    || changedIncident.receivedKg >= changedIncident.claimedKg) {
    return move(call, fixingInitial ? 'editIncident' : 'editReview', 'correctionBad');
  }
  if (fixingInitial) return incidentConfirmation(call, changedIncident);
  const mode = call.afterLookup ?? 'prepare';
  const next: Call = { ...call, incident: changedIncident, afterLookup: mode, district: change.district ?? call.district };
  if (change.state && change.state !== call.state) {
    if (!change.district) {
      return move({ ...next, revision: { field: 'district', from: mode, nextState: change.state } },
        'revise', 'district', { state: change.state });
    }
    const updated = { ...next, state: change.state, district: change.district };
    const card = change.card ?? call.card;
    return card ? startLookup(updated, card, mode) : move(updated, 'card', 'card');
  }
  const card = change.card ?? call.card;
  if (card && (card !== call.card || next.district !== call.district
    || changedIncident.commodity !== incident.commodity || !call.record)) {
    return startLookup(next, card, mode);
  }
  return showComparison(next, mode);
}

function requestRevision(call: Call, field: RevisionField, from: Revision['from']): Call {
  if (from === 'confirmIncident' && !(field in incidentPrompts)) {
    return clarify(call, 'editIncident', 'correction');
  }
  const revision = { field, from };
  if (field === 'district' && call.state) return move({ ...call, revision }, 'revise', 'district', { state: call.state });
  const prompt = field === 'card' ? 'card' : field === 'state' || field === 'district' ? 'state' : incidentPrompts[field];
  return move({ ...call, revision }, 'revise', prompt);
}

function revise(call: Call, text: string): Call {
  const { revision, incident } = call;
  if (!revision || !incident) return call;
  const { field, from, nextState } = revision;
  const next = { ...call, revision: undefined };
  const mode = from === 'prepare' ? 'prepare' : 'review';
  const askAgain = () => clarify(call, 'revise', call.prompt, call.values);
  if (field === 'state') {
    const state = readState(text);
    if (!state) return askAgain();
    if (state === call.state) return showComparison(next, mode);
    return move({ ...call, revision: { field: 'district', from, nextState: state } }, 'revise', 'district', { state });
  }
  if (field === 'district') {
    const state = nextState ?? call.state;
    const district = state && readDistrict(text, state);
    if (!state || !district) return state ? clarify(call, 'revise', 'districtHelp', districtValues(state)) : askAgain();
    const updated = { ...next, state, district };
    return call.card ? startLookup(updated, call.card, mode) : move(updated, 'card', 'card');
  }
  if (field === 'card') {
    const card = readCard(text);
    return card ? startLookup(next, card, mode) : askAgain();
  }
  if (field === 'commodity') {
    const commodity = readCommodity(text);
    if (!commodity) return askAgain();
    const changed = { ...incident, commodity };
    return from === 'confirmIncident' ? incidentConfirmation(next, changed)
      : call.card ? startLookup({ ...next, incident: changed }, call.card, mode) : askAgain();
  }
  const value = readAmount(text, field);
  if (value === undefined) return askAgain();
  const changed = { ...incident, [field]: value };
  if (changed.receivedKg >= changed.claimedKg) {
    return clarify(call, 'revise', field === 'claimedKg' ? 'quantityConflict' : 'askReceived');
  }
  return from === 'confirmIncident' ? incidentConfirmation(next, changed)
    : showComparison({ ...next, incident: changed }, mode);
}

function goBack(call: Call): Call {
  if (call.revision) {
    const next = { ...call, revision: undefined };
    return call.revision.from === 'confirmIncident' && call.incident
      ? incidentConfirmation(next, call.incident) : showComparison(next, call.revision.from === 'prepare' ? 'prepare' : 'review');
  }
  switch (call.phase) {
    case 'incident': return move(call, 'language', 'welcome');
    case 'confirmIncident':
    case 'editIncident': return move({ ...call, reported: undefined, incident: undefined, focus: undefined }, 'incident', 'incident');
    case 'state': return call.incident ? incidentConfirmation(call, call.incident) : move(call, 'incident', 'incident');
    case 'district': return move({ ...call, state: undefined, district: undefined, record: undefined }, 'state', 'state');
    case 'card': return call.state ? districtPrompt(call, call.state) : move(call, 'state', 'state');
    case 'prepare':
    case 'noShortage':
    case 'lookupError': return move({ ...call, record: undefined, card: undefined }, 'card', 'card');
    case 'editReview': return showComparison(call, call.afterLookup ?? 'prepare');
    case 'review': return showComparison({ ...call, afterLookup: 'prepare' }, 'prepare');
    default: return repeat(call);
  }
}

export function hear(call: Call, spoken: string, inputSource: InputSource = 'typed'): Call {
  const text = spoken.trim();
  if (!text || call.effect || call.phase === 'idle' || call.phase === 'ended') return call;
  const intent = command(text);
  if (intent === 'end') return end(call);
  if (intent === 'repeat') return repeat(call);
  if (intent === 'stop') return { ...resume(call), paused: true };
  if (intent === 'back') return goBack(call);
  if (hasPrivateDetails(text)) {
    return speechFailure({ ...call, heard: undefined }, 'privateInput');
  }
  const next = { ...call, heard: text.slice(0, 240), inputSource };
  const language = requestedLanguage(text);
  if (language && call.phase !== 'language') return chooseLanguage(next, language);
  const field = requestedRevision(text);
  switch (call.phase) {
    case 'language': {
      const language = readLanguage(text);
      if (language) return chooseLanguage(next, language);
      const incident = readIncidentParts(text);
      if (incident.commodity && (incident.receivedKg !== undefined || incident.claimedKg !== undefined)) {
        return collectIncident(next, text);
      }
      return clarify(next, 'language', 'welcome');
    }
    case 'incident': {
      return collectIncident(next, text);
    }
    case 'confirmIncident':
      if (intent === 'yes' || intent === 'correct') return move({ ...next, afterLookup: 'prepare' }, 'state', 'state');
      return applyCorrection(next, text) ?? (field ? requestRevision(next, field, 'confirmIncident')
        : intent === 'no' || wantsCorrection(text)
          ? move(next, 'editIncident', 'correction') : clarify(next, 'confirmIncident', 'confirmHelp'));
    case 'editIncident': {
      const incident = readIncident(text);
      return incident ? incidentConfirmation(next, incident)
        : applyCorrection(next, text) ?? (field ? requestRevision(next, field, 'confirmIncident')
          : clarify(next, 'editIncident', 'correction'));
    }
    case 'state': {
      const state = readState(text);
      return state ? districtPrompt(next, state) : clarify(next, 'state', 'stateHelp');
    }
    case 'district': {
      if (!call.state) return move(next, 'state', 'state');
      const district = readDistrict(text, call.state);
      return district ? move({ ...next, district }, 'card', 'card')
        : clarify(next, 'district', 'districtHelp', districtValues(call.state));
    }
    case 'card': {
      const card = readCard(text);
      return card ? startLookup(next, card, next.afterLookup ?? 'prepare') : clarify(next, 'card', 'card');
    }
    case 'lookupError':
      return (intent === 'retry' || intent === 'yes') && call.card
        ? startLookup(next, call.card, call.afterLookup ?? 'prepare') : repeat(next);
    case 'prepare':
      if (intent === 'yes' || intent === 'prepare') return showComparison({ ...next, afterLookup: 'review' }, 'review');
      if (intent === 'no') return move(next, 'ended', 'declined');
      return applyCorrection(next, text) ?? (field ? requestRevision(next, field, 'prepare')
        : clarify(next, 'prepare', 'prepareHelp'));
    case 'review': {
      if (intent === 'yes' || intent === 'save') return startSave(next);
      const changed = applyCorrection(next, text);
      if (changed) return changed;
      if (field) return requestRevision(next, field, 'review');
      if (intent === 'no' || (wantsCorrection(text) && intent !== 'correct')) return move(next, 'editReview', 'correctionFields');
      const review = showComparison(next, 'review');
      return { ...review, failures: next.failures + 1, recovery: 'unrecognized' };
    }
    case 'editReview':
    case 'noShortage':
      return applyCorrection(next, text) ?? (field ? requestRevision(next, field, call.afterLookup ?? 'prepare')
        : clarify(next, call.phase, 'correctionFields'));
    case 'revise':
      return revise(next, text);
    case 'saveError':
      return intent === 'retry' ? startSave(next) : repeat(next);
    case 'saved':
      return move(next, 'saved', 'savedHelp');
    default:
      return call;
  }
}
