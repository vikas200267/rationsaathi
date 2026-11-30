export const languages = {
  en: { name: 'English', locale: 'en-IN' },
  kn: { name: 'ಕನ್ನಡ', locale: 'kn-IN' },
  hi: { name: 'हिन्दी', locale: 'hi-IN' },
  ta: { name: 'தமிழ்', locale: 'ta-IN' },
  te: { name: 'తెలుగు', locale: 'te-IN' },
} as const;

export type Language = keyof typeof languages;
export type Commodity = 'rice' | 'wheat';
export type Card = 'PHH' | 'AAY';

export const districts = {
  Karnataka: ['Bengaluru Urban', 'Mysuru'],
  'Tamil Nadu': ['Chennai'],
  Telangana: ['Hyderabad'],
  'Uttar Pradesh': ['Lucknow'],
} as const;

export type StateName = keyof typeof districts;
export type Selection = {
  state: StateName;
  district: string;
  card: Card;
  commodity: Commodity;
};
export type Incident = {
  category: 'shortage';
  commodity: Commodity;
  receivedKg: number;
  claimedKg: number;
};
export type Draft = Incident & Selection;
export type DemoRecord = Selection & { demonstration: true; demoKg: number };
export type Complaint = Draft & {
  demonstration: true;
  submittedToGovernment: false;
  confirmed: true;
  demoKg: number;
  shortageKg: number;
  reference: string;
  createdAt: string;
};
export type SaveRequest = { draft: Draft; confirmed: true; requestId: string };

export function isState(value: unknown): value is StateName {
  return typeof value === 'string' && Object.hasOwn(districts, value);
}

export function isCard(value: unknown): value is Card {
  return value === 'PHH' || value === 'AAY';
}

export function isCommodity(value: unknown): value is Commodity {
  return value === 'rice' || value === 'wheat';
}

export function isQuantity(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= 100
    && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
}

export function shortage(demoKg: number, receivedKg: number) {
  return Math.max(0, Math.round((demoKg - receivedKg) * 100) / 100);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSelection(value: unknown): Selection | null {
  if (!isRecord(value)) return null;
  const { state, district, card, commodity } = value;
  if (!isState(state) || !isCard(card) || !isCommodity(commodity)
    || typeof district !== 'string' || !(districts[state] as readonly string[]).includes(district)) {
    return null;
  }
  return { state, district, card, commodity };
}

export function parseDraft(value: unknown): Draft | null {
  if (!isRecord(value)) return null;
  const selection = parseSelection(value);
  const { category, receivedKg, claimedKg } = value;
  if (!selection || category !== 'shortage' || !isQuantity(receivedKg, 0)
    || !isQuantity(claimedKg, 0.01) || receivedKg >= claimedKg) return null;
  return { ...selection, category, receivedKg, claimedKg };
}

export function parseDemoRecord(value: unknown): DemoRecord | null {
  const selection = parseSelection(value);
  if (!selection || !isRecord(value) || value.demonstration !== true || !isQuantity(value.demoKg, 0.01)) return null;
  return { ...selection, demonstration: true, demoKg: value.demoKg };
}

export function parseComplaint(value: unknown): Complaint | null {
  const draft = parseDraft(value);
  if (!draft || !isRecord(value)) return null;
  const { reference, createdAt, demoKg, shortageKg } = value;
  if (value.confirmed !== true || value.demonstration !== true || value.submittedToGovernment !== false
    || typeof reference !== 'string' || !/^DEMO-[0-9]+$/.test(reference)
    || typeof createdAt !== 'string' || Number.isNaN(Date.parse(createdAt))
    || !isQuantity(demoKg, 0.01) || !isQuantity(shortageKg, 0.01)
    || shortageKg !== shortage(demoKg, draft.receivedKg)) return null;
  return { ...draft, confirmed: true, demonstration: true, submittedToGovernment: false,
    reference, createdAt, demoKg, shortageKg };
}
