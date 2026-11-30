export function normalize(speech: string) {
  return speech.normalize('NFKC').toLowerCase()
    .replace(/[\u0966-\u096F\u0CE6-\u0CEF\u0BE6-\u0BEF\u0C66-\u0C6F]/g,
      digit => String((digit.charCodeAt(0) & 15) - 6))
    .replace(/[’‘]/g, "'")
    .replace(/−/g, '-')
    .replace(/[\u200c\u200d]/g, '')
    .replace(/[?!,;:।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const pattern = (phrases: string[]) => phrases.map(value => escape(normalize(value)))
  .sort((a, b) => b.length - a.length).join('|');
export const boundary = (inside: string, flags = 'u') =>
  new RegExp('(?<![\\p{L}\\p{M}\\p{N}])(?:' + inside + ')(?![\\p{L}\\p{M}\\p{N}])', flags);
export const contains = (text: string, phrases: string[]) => boundary(pattern(phrases)).test(text);
