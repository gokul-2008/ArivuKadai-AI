/**
 * Tamil & Tanglish NLP Utilities for ArivuKadai AI.
 * Handles Tamil word numbers, transliteration, case suffix stripping, and customer name resolution.
 */

/**
 * Normalize Tamil Unicode text:
 * - Remove zero-width spaces, joiners, and BOM control characters.
 * - Reattach floating or stray combining marks (\p{M}) to their preceding base character.
 * - Normalize to Unicode NFC.
 * - Collapse repeated whitespaces without touching valid word boundaries.
 */
export function normalizeTamilUnicode(text) {
  if (!text) return '';
  return String(text)
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
    .replace(/\s+(\p{M}+)/gu, '$1')
    .normalize('NFC')
    .replace(/[^\S\r\n]+/g, ' ')
    .trim();
}

// Mapping of exact Tamil word numbers
export const TAMIL_NUMBER_WORDS = {
  // 1 to 9
  'ஒன்று': 1, 'ஒன்னு': 1, 'ஒரு': 1,
  'இரண்டு': 2, 'ரெண்டு': 2, 'இரு': 2,
  'மூன்று': 3, 'மூணு': 3,
  'நான்கு': 4, 'நாலு': 4,
  'ஐந்து': 5, 'அஞ்சு': 5,
  'ஆறு': 6,
  'ஏழு': 7,
  'எட்டு': 8,
  'ஒன்பது': 9,

  // 10 to 19
  'பத்து': 10,
  'பதினொன்று': 11, 'பதினொன்னு': 11,
  'பன்னிரண்டு': 12, 'பன்னிரெண்டு': 12,
  'பதிமூன்று': 13, 'பதிமூணு': 13,
  'பதினான்கு': 14, 'பதினாலு': 14,
  'பதினைந்து': 15, 'பதினாஞ்சு': 15,
  'பதினாறு': 16,
  'பதினேழு': 17,
  'பதினெட்டு': 18,
  'பத்தொன்பது': 19,

  // Tens
  'இருபது': 20,
  'முப்பது': 30,
  'நாற்பது': 40, 'நாப்பது': 40,
  'ஐம்பது': 50, 'அம்பது': 50,
  'அறுபது': 60,
  'எழுபது': 70,
  'எண்பது': 80,
  'தொண்ணூறு': 90,

  // Hundreds
  'நூறு': 100, 'நூற்று': 100, 'நூத்தி': 100,
  'இருநூறு': 200, 'இருநூற்று': 200, 'இருநூத்தி': 200, 'ரெண்டுநூறு': 200,
  'முன்னூறு': 300, 'முன்நூறு': 300, 'முன்னூற்று': 300, 'முன்னூத்தி': 300,
  'நானூறு': 400, 'நானூற்று': 400,
  'ஐநூறு': 500, 'அஞ்நூறு': 500, 'ஐநூற்று': 500, 'ஐநூத்தி': 500,
  'அறுநூறு': 600, 'அறுநூற்று': 600,
  'எழுநூறு': 700, 'எழுநூற்று': 700,
  'எண்ணூறு': 800, 'எண்ணூற்று': 800,
  'தொள்ளாயிரம்': 900, 'தொள்ளாயிரத்து': 900,

  // Thousands
  'ஆயிரம்': 1000, 'ஆயிரத்து': 1000, 'ஆயிரத்தி': 1000,
  'இரண்டாயிரம்': 2000, 'ரெண்டாயிரம்': 2000, 'இரண்டாயிரத்து': 2000,
  'மூவாயிரம்': 3000, 'மூவாயிரத்து': 3000,
  'நாலாயிரம்': 4000,
  'ஐயாயிரம்': 5000, 'ஐஞ்சாயிரம்': 5000,
  'பத்தாயிரம்': 10000,
};

// Tanglish numbers phonetic map
export const TANGLISH_NUMBER_WORDS = {
  'onnu': 1, 'rendu': 2, 'moonu': 3, 'naalu': 4, 'anju': 5,
  'pathu': 10, 'iruvadhu': 20, 'muppadhu': 30, 'naappadhu': 40,
  'aimbadhu': 50, 'ambadhu': 50, 'aruvadhu': 60, 'ezhuvadhu': 70, 'enbadhu': 80, 'thonnooru': 90,
  'nooru': 100, 'irunooru': 200, 'munnooru': 300, 'naanooru': 400,
  'ainooru': 500, 'ayinooru': 500, 'annooru': 500,
  'aayiram': 1000, 'ayiram': 1000, 'rendaayiram': 2000,
};

// Known Kirana customer name transliteration equivalents (both directions)
export const COMMON_NAME_PAIRS = [
  ['ravi', 'ரவி', 'ரவ'],
  ['meena', 'மீனா', 'மீன'],
  ['karthik', 'கார்த்திக்', 'கார்த்தி', 'கார்திக்'],
  ['lakshmi', 'லட்சுமி', 'லக்ஷ்மி', 'லெட்சுமி', 'லக்‌ஷ்மி'],
  ['suresh', 'சுரேஷ்', 'சுரேசு'],
  ['kumar', 'குமார்', 'குமரன்'],
  ['murugan', 'முருகன்', 'முருகா'],
  ['ramesh', 'ரமேஷ்', 'ரமேசு'],
  ['priya', 'பிரியா', 'பிரிய'],
  ['anand', 'ஆனந்த்', 'ஆனந்தன்'],
  ['selvam', 'செல்வம்', 'செல்வா'],
  ['kannan', 'கண்ணன்'],
  ['mani', 'மணி'],
  ['raja', 'ராஜா', 'ராஜன்'],
  ['vijay', 'விஜய்', 'விஜயன்'],
  ['saravanan', 'சரவணன்'],
  ['ganesh', 'கணேஷ்', 'கணேசன்'],
  ['mohan', 'மோகன்'],
  ['praveen', 'பிரவீன்'],
  ['dinesh', 'தினேஷ்'],
];

/**
 * Remove common Tamil and Tanglish case suffixes attached to customer names.
 * e.g., ரவிக்கு -> ரவி, ரவியின் -> ரவி, ரவியிடம் -> ரவி, Raviku -> Ravi
 */
export function stripCaseSuffixes(rawName) {
  if (!rawName) return '';
  let name = String(rawName).trim();

  // Tamil suffixes:
  // -க்கு (dative: to/for), -வுக்கு, -ற்கு
  // -இன், -யின் (genitive: of/'s)
  // -உடைய (genitive: 's)
  // -ஐ, -யை (accusative)
  // -ிடம், -விடம் (locative: from/with)
  // -கிட்ட, -கிட்டே (colloquial: from/to)
  // -ஓடு, -யோடு (sociative: with)
  const tamilSuffixRegex = /(?:க்கு|வுக்கு|ற்கு|களுக்கு|யின்|இன்|உடைய|விடம்|ிடம்|கிட்டே|கிட்ட|யை|ஐ|யோடு|ஓடு)$/u;
  name = name.replace(tamilSuffixRegex, '');

  // Tanglish suffixes:
  // -kku, -ku, -oda, -in, -kitta, -idam, -'s
  const tanglishSuffixRegex = /(?:'s|kku|ku|oda|kitta|idam|in)$/i;
  name = name.replace(tanglishSuffixRegex, '');

  return name.trim();
}

/**
 * Convert Tamil text representation into approximate English Latin script for phonetic matching.
 */
export function tamilToLatinApprox(tamilStr) {
  if (!tamilStr) return '';
  let str = String(tamilStr).trim();

  // Consonant + vowel signs mapping
  const charMap = {
    'க': 'k', 'ங': 'ng', 'ச': 's', 'ஞ': 'ny', 'ட': 't', 'ண': 'n',
    'த': 'th', 'ந': 'n', 'ப': 'p', 'ம': 'm', 'ய': 'y', 'ர': 'r',
    'ல': 'l', 'வ': 'v', 'ழ': 'zh', 'ள': 'l', 'ற': 'r', 'ன': 'n',
    'ஜ': 'j', 'ஷ': 'sh', 'ஸ': 's', 'ஹ': 'h', 'க்ஷ': 'ksh',
    'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo',
    'எ': 'e', 'ஏ': 'ae', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'oa', 'ஔ': 'au',
    'ா': 'a', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo',
    'ெ': 'e', 'ே': 'e', 'ை': 'ai', 'ொ': 'o', 'ோ': 'o', 'ௌ': 'au',
    '்': '', // Pulli (virama)
  };

  let result = '';
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (charMap[char] !== undefined) {
      result += charMap[char];
    } else if (/[a-zA-Z0-9]/.test(char)) {
      result += char.toLowerCase();
    }
  }
  return result;
}

/**
 * Normalize a customer name into comparable phonetic keys.
 */
export function getNameMatchKeys(name) {
  const stripped = stripCaseSuffixes(name).toLowerCase();
  const keys = new Set([stripped]);

  // Check known pair dictionary
  for (const group of COMMON_NAME_PAIRS) {
    const groupLower = group.map((g) => g.toLowerCase());
    if (groupLower.some((g) => g === stripped || stripped.startsWith(g) || g.startsWith(stripped))) {
      groupLower.forEach((g) => keys.add(g));
    }
  }

  // Transliteration key
  const latin = tamilToLatinApprox(stripped);
  if (latin) keys.add(latin);

  return Array.from(keys);
}

/**
 * Match a name mentioned in text or query against a list of existing customers.
 * Returns: { matchedCustomer, isAmbiguous, candidateNames }
 */
export function matchCustomerWithTamilSupport(candidateName, existingCustomers = []) {
  if (!candidateName || existingCustomers.length === 0) {
    return { matchedCustomer: null, isAmbiguous: false, candidateNames: [] };
  }

  const cleaned = stripCaseSuffixes(candidateName).trim().toLowerCase();
  if (!cleaned) {
    return { matchedCustomer: null, isAmbiguous: false, candidateNames: [] };
  }

  const targetKeys = getNameMatchKeys(cleaned);

  // 1. Check exact match
  const exact = existingCustomers.filter(
    (c) => c.name.trim().toLowerCase() === cleaned
  );
  if (exact.length === 1) {
    return { matchedCustomer: exact[0], isAmbiguous: false, candidateNames: [exact[0].name] };
  }
  if (exact.length > 1) {
    return { matchedCustomer: null, isAmbiguous: true, candidateNames: exact.map((c) => c.name) };
  }

  // 2. Check cross-lingual dictionary & phonetic key matches
  const keyMatches = existingCustomers.filter((c) => {
    const cKeys = getNameMatchKeys(c.name);
    return targetKeys.some((tk) =>
      cKeys.some((ck) => ck === tk || (tk.length >= 3 && ck.length >= 3 && (ck.startsWith(tk) || tk.startsWith(ck))))
    );
  });

  if (keyMatches.length === 1) {
    return { matchedCustomer: keyMatches[0], isAmbiguous: false, candidateNames: [keyMatches[0].name] };
  }
  if (keyMatches.length > 1) {
    return {
      matchedCustomer: null,
      isAmbiguous: true,
      candidateNames: keyMatches.map((c) => c.name),
    };
  }

  return { matchedCustomer: null, isAmbiguous: false, candidateNames: [] };
}

/**
 * Parse Tamil and Tanglish number phrases into a numerical value.
 * e.g., 'ஆயிரத்து ஐநூறு' -> 1500, 'முன்னூறு' -> 300, 'ஐம்பது' -> 50
 */
export function parseTamilAmountWords(text) {
  if (!text) return null;
  const normalized = text.toLowerCase().trim();

  // 1. Compound check: ஆயிரத்து / இரண்டாயிரத்து + hundreds
  // 1500: ஆயிரத்து ஐநூறு / ஆயிரத்து ஐந்நூறு
  const thousandCompoundMatch = /(?:ஆயிரத்து|ஆயிரத்தி)\s*(தொள்ளாயிரம்|எண்ணூறு|எழுநூறு|அறுநூறு|ஐநூறு|அஞ்நூறு|நானூறு|முன்னூறு|முன்நூறு|இருநூறு|நூறு|ஐம்பது|அம்பது)?/u.exec(normalized);
  if (thousandCompoundMatch) {
    let sum = 1000;
    const sub = thousandCompoundMatch[1];
    if (sub && TAMIL_NUMBER_WORDS[sub]) {
      sum += TAMIL_NUMBER_WORDS[sub];
    }
    return sum;
  }

  const twoThousandCompoundMatch = /(?:இரண்டாயிரத்து|ரெண்டாயிரத்து)\s*(தொள்ளாயிரம்|எண்ணூறு|எழுநூறு|அறுநூறு|ஐநூறு|அஞ்நூறு|நானூறு|முன்னூறு|முன்நூறு|இருநூறு|நூறு|ஐம்பது|அம்பது)?/u.exec(normalized);
  if (twoThousandCompoundMatch) {
    let sum = 2000;
    const sub = twoThousandCompoundMatch[1];
    if (sub && TAMIL_NUMBER_WORDS[sub]) {
      sum += TAMIL_NUMBER_WORDS[sub];
    }
    return sum;
  }

  // 2. Compound check: நூற்று / நூத்தி + tens/units (e.g. நூற்று ஐம்பது -> 150)
  const hundredCompoundMatch = /(?:நூற்று|நூத்தி)\s*(தொண்ணூறு|எண்பது|எழுபது|அறுபது|ஐம்பது|அம்பது|நாற்பது|நாப்பது|முப்பது|இருபது|பத்து)?/u.exec(normalized);
  if (hundredCompoundMatch && hundredCompoundMatch[1]) {
    const tensVal = TAMIL_NUMBER_WORDS[hundredCompoundMatch[1]] || 0;
    return 100 + tensVal;
  }

  const twoHundredCompoundMatch = /(?:இருநூற்று|இருநூத்தி)\s*(தொண்ணூறு|எண்பது|எழுபது|அறுபது|ஐம்பது|அம்பது|நாற்பது|நாப்பது|முப்பது|இருபது|பத்து)?/u.exec(normalized);
  if (twoHundredCompoundMatch && twoHundredCompoundMatch[1]) {
    const tensVal = TAMIL_NUMBER_WORDS[twoHundredCompoundMatch[1]] || 0;
    return 200 + tensVal;
  }

  const threeHundredCompoundMatch = /(?:முன்னூற்று|முன்னூத்தி)\s*(தொண்ணூறு|எண்பது|எழுபது|அறுபது|ஐம்பது|அம்பது|நாற்பது|நாப்பது|முப்பது|இருபது|பத்து)?/u.exec(normalized);
  if (threeHundredCompoundMatch && threeHundredCompoundMatch[1]) {
    const tensVal = TAMIL_NUMBER_WORDS[threeHundredCompoundMatch[1]] || 0;
    return 300 + tensVal;
  }

  const fiveHundredCompoundMatch = /(?:ஐநூற்று|ஐநூத்தி)\s*(தொண்ணூறு|எண்பது|எழுபது|அறுபது|ஐம்பது|அம்பது|நாற்பது|நாப்பது|முப்பது|இருபது|பத்து)?/u.exec(normalized);
  if (fiveHundredCompoundMatch && fiveHundredCompoundMatch[1]) {
    const tensVal = TAMIL_NUMBER_WORDS[fiveHundredCompoundMatch[1]] || 0;
    return 500 + tensVal;
  }

  // 3. Scan for standalone words in TAMIL_NUMBER_WORDS
  // Sort keys by descending length so larger phrases match first
  const sortedTamilWords = Object.keys(TAMIL_NUMBER_WORDS).sort((a, b) => b.length - a.length);
  for (const word of sortedTamilWords) {
    const regex = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${word}(?=$|[^\\p{L}\\p{M}\\p{N}])`, 'u');
    if (regex.test(normalized)) {
      return TAMIL_NUMBER_WORDS[word];
    }
  }

  // 4. Scan for standalone words in TANGLISH_NUMBER_WORDS
  const sortedTanglishWords = Object.keys(TANGLISH_NUMBER_WORDS).sort((a, b) => b.length - a.length);
  for (const word of sortedTanglishWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(normalized)) {
      return TANGLISH_NUMBER_WORDS[word];
    }
  }

  return null;
}
