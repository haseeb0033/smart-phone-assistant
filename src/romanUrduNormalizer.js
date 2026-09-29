const WORD_REPLACEMENTS = new Map([
  ['krdo', 'kardo'],
  ['krna', 'karna'],
  ['krni', 'karni'],
  ['kro', 'karo'],
  ['kr', 'kar'],
  ['msg', 'message'],
  ['txt', 'text'],
  ['ph', 'phone'],
  ['cal', 'call'],
  ['whatsap', 'whatsapp'],
  ['watsapp', 'whatsapp'],
  ['k', 'ke'],
  ['mein', 'main'],
  ['mai', 'main'],
  ['me', 'main'],
  ['hu', 'hoon'],
  ['hun', 'hoon'],
  ['aj', 'aaj'],
  ['mjhy', 'mujhe'],
  ['mujy', 'mujhe'],
  ['ap', 'aap'],
  ['apko', 'aapko'],
  ['bht', 'bohat'],
  ['rha', 'raha'],
  ['rhi', 'rahi'],
  ['gya', 'gaya'],
  ['gyi', 'gayi'],
]);

function normalizeToken(token) {
  const leading = token.match(/^\W*/u)?.[0] || '';
  const trailing = token.match(/\W*$/u)?.[0] || '';
  const core = token.slice(leading.length, token.length - trailing.length);
  const replacement = WORD_REPLACEMENTS.get(core.toLowerCase());
  return `${leading}${replacement || core}${trailing}`;
}

export function normalizeRomanUrdu(input) {
  const original = typeof input === 'string' ? input : '';
  const normalized = original
    .split(/(\s+)/u)
    .map((part) => /^\s+$/u.test(part) ? part : normalizeToken(part))
    .join('');

  return { original, normalized, lower: normalized.toLowerCase() };
}

export function normalizeRomanUrduText(input) {
  return normalizeRomanUrdu(input).normalized;
}

export const romanUrduReplacements = WORD_REPLACEMENTS;
