import { getTodayDateString, getYesterdayDateString } from './dateUtils.js';
import {
  matchCustomerWithTamilSupport,
  parseTamilAmountWords,
  stripCaseSuffixes,
  TAMIL_NUMBER_WORDS,
  TANGLISH_NUMBER_WORDS,
  getNameMatchKeys,
  normalizeTamilUnicode,
} from './tamilNlp.js';

function hasTamilScript(text) {
  return /[\u0B80-\u0BFF]/.test(text);
}

const INTENT_PHRASES = [
  'கடனாக கொடுத்தேன்', 'கடனா கொடுத்தேன்', 'கடனாக குடுத்தேன்', 'கடனா குடுத்தேன்',
  'கடன் வாங்கினார்', 'கடன் வாங்குனார்', 'கடன் வாங்கியது', 'கடன் வாங்கினான்', 'கடன் வாங்கினாள்',
  'பாக்கி கட்டினார்', 'பாக்கி அடைத்தார்', 'பாக்கி செலுத்தினார்', 'பாக்கி தீர்த்தார்',
  'பாக்கி எழுதுங்கள்', 'பாக்கியில் எழுது', 'பாக்கியில போடு',
  'பணம் கொடுத்தார்', 'பணம் குடுத்தார்', 'பணம் செலுத்தினார்', 'பணம் தந்தார்',
  'ரூபாய் தந்தார்', 'ரூபா தந்தார்', 'ரூபாய் கொடுத்தார்', 'ரூபா கொடுத்தார்',
  'கொடுத்துள்ளார்', 'செட்டில் செய்தார்',
  'bought on credit', 'took on credit', 'paid in cash',
  'panam kuduthaar', 'panam koduthar', 'baaki kattinar', 'rooba thanthaar',
  'kadan vanginar', 'kadanaga koduthen',
  'கொடுத்தார்', 'குடுத்தார்', 'செலுத்தினார்', 'வாங்கினார்', 'வாங்கியது', 'தந்தார்',
  'கடன்', 'பாக்கி', 'credit', 'udhaar', 'udhar', 'payment', 'paid', 'bought', 'took', 'gave', 'settled'
];

const FILLER_STOPWORDS = new Set([
  'today', 'yesterday', 'worth', 'on', 'in', 'at', 'to', 'from', 'for', 'of', 'by', 'with',
  'rupees', 'rupee', 'rs', 'inr', 'cash', 'rooba', 'roobai', 'kadan', 'baaki', 'panam',
  'ரூபாய்', 'ரூபா', 'பணம்', 'கடன்', 'பாக்கி', 'இன்று', 'இன்றைய', 'நேற்று', 'விற்பனை', 'வரவு'
]);

const STOP_WORDS = new Set([
  'i', 'me', 'my', 'you', 'he', 'she', 'they', 'we', 'a', 'an', 'the',
  'on', 'in', 'at', 'to', 'from', 'for', 'of', 'by', 'with', 'worth',
  'rupees', 'rupee', 'rs', 'inr', 'today', 'yesterday', 'credit', 'udhaar',
  'udhar', 'paid', 'pay', 'payment', 'received', 'bought', 'took', 'gave',
  'add', 'record', 'log', 'enter', 'save', 'show', 'how', 'much', 'does',
  'did', 'owe', 'owes', 'balance', 'total', 'outstanding', 'transactions',
  'and', 'is', 'are', 'was', 'were', 'cash', 'kadan', 'panam', 'baaki',
  'ku', 'kku', 'oda', 'kuduthaar', 'koduthar', 'vanginar', 'evlo', 'inniku',
  'ரூபாய்', 'ரூபா', 'கடன்', 'பணம்', 'பாக்கி', 'இன்று', 'இன்றைய', 'நேற்று', 'எவ்வளவு',
  'மொத்த', 'வாங்கினார்', 'வாங்கியது', 'கொடுத்தார்', 'வைத்திருக்கிறார்', 'உள்ளது',
  'அதிக', 'யாருக்கு', 'விற்பனை', 'வரவு', 'செலுத்தினார்', 'கட்டினார்', 'தந்தார்',
]);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function capitalizeWords(text) {
  if (!text) return '';
  if (hasTamilScript(text)) return text;
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function detectDate(text) {
  const lower = text.toLowerCase();
  const isoMatch = /\b(\d{4}-\d{2}-\d{2})\b/.exec(text);
  if (isoMatch) return isoMatch[1];
  if (lower.includes('yesterday') || text.includes('நேற்று')) {
    return getYesterdayDateString();
  }
  return getTodayDateString();
}

/**
 * Extract amount from numeric digits or Tamil/Tanglish words.
 * Never guesses an unclear amount as 0.
 */
export function extractAmount(text) {
  if (!text) return null;

  // 1. Regex for digit amounts (e.g. ₹300, 300 rupees, 300 rooba, 300 ரூபாய், or bare 300)
  const patterns = [
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)/i,
    /(\d+(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|inr|ரூபாய்|ரூபா|rooba|roobai)/iu,
    /\b(\d+(?:\.\d{1,2})?)\b/,
  ];

  for (const regex of patterns) {
    const match = regex.exec(text);
    if (match) {
      // Avoid matching year in YYYY-MM-DD
      const isDateYear = new RegExp(`\\b${match[1]}-\\d{2}-\\d{2}\\b`).test(text);
      if (!isDateYear) {
        const value = Number(match[1]);
        if (Number.isFinite(value) && value > 0) {
          return Math.round(value * 100) / 100;
        }
      }
    }
  }

  // 2. Check for Tamil & Tanglish words (e.g. முன்னூறு, ஐநூறு, ஆயிரம், ஆயிரத்து ஐநூறு, ஐம்பது)
  const wordAmount = parseTamilAmountWords(text);
  if (wordAmount && wordAmount > 0) {
    return wordAmount;
  }

  return null;
}

/**
 * Identify customer from query, supporting Tamil script, transliteration, and case suffixes.
 */
function extractCustomer(text, existingCustomers = []) {
  // 1. Try matching with existing customers in SQLite
  // Check multi-word tokens and individual words preserving combining marks (\p{M})
  const words = text
    .replace(/[^\p{L}\p{M}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  // Check 2-word combinations first, then 1-word
  for (let len = 2; len >= 1; len--) {
    for (let i = 0; i <= words.length - len; i++) {
      const candidatePhrase = words.slice(i, i + len).join(' ');
      const matchResult = matchCustomerWithTamilSupport(candidatePhrase, existingCustomers);
      if (matchResult.isAmbiguous) {
        return { isAmbiguous: true, candidateNames: matchResult.candidateNames };
      }
      if (matchResult.matchedCustomer) {
        return {
          customerName: matchResult.matchedCustomer.name,
          customerRecord: matchResult.matchedCustomer,
          isAmbiguous: false,
        };
      }
    }
  }

  // 2. Fallback: extract customer name candidate from syntax for new customers
  const patterns = [
    /(?:does|did)\s+([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?)\s+(?:owe|pay|paid|borrow|take)/iu,
    /(?:from|for|to)\s+([\p{L}\p{M}]+)\b/iu,
    /^([\p{L}\p{M}]+)\s+(?:bought|took|borrowed|paid|gave|settled|returned|\d+|கடன்|பணம்|ரூபாய்|ரூபா|எவ்வளவு|பாக்கி)/iu,
    /^([\p{L}\p{M}]+)'s\s+(?:balance|credit|udhaar|payment|payments|account)/iu,
    /^([\p{L}\p{M}]+)\s+(?:balance|baaki|kadan|paaki|பாக்கி)/iu,
    // Tamil patterns:
    /([\p{L}\p{M}]+)(?:க்கு|வுக்கு|ற்கு|களுக்கு)\s+எவ்வளவு/iu,
    /([\p{L}\p{M}]+)(?:யின்|இன்)\s+கடன்/iu,
    /([\p{L}\p{M}]+)\s+எவ்வளவு\s+(?:பாக்கி|பணம்|கடன்)/iu,
  ];

  for (const regex of patterns) {
    const match = regex.exec(text.trim());
    if (match && match[1]) {
      const candidate = stripCaseSuffixes(match[1].trim());
      if (candidate && !STOP_WORDS.has(candidate.toLowerCase()) && !/^\d+$/.test(candidate)) {
        return { customerName: capitalizeWords(candidate), isAmbiguous: false };
      }
    }
  }

  // 3. Fallback: first non-stopword word
  for (const token of words) {
    const candidate = stripCaseSuffixes(token);
    if (candidate && !/^\d+$/.test(candidate) && !STOP_WORDS.has(candidate.toLowerCase()) && candidate.length > 1) {
      return { customerName: capitalizeWords(candidate), isAmbiguous: false };
    }
  }

  return { customerName: null, isAmbiguous: false };
}

/**
 * Extract clean description from transaction text:
 * - Separates customer, amount, intent phrases and punctuation.
 * - Preserves Tamil Unicode characters and combining marks (\p{M}).
 * - Preserves actual spoken item names (e.g., 'மளிகை', 'அரிசி பருப்பு', 'தேங்காய் எண்ணெய்').
 * - Provides localized safe fallbacks:
 *     CREDIT: 'கடன் பதிவு' (Tamil) / 'Groceries' (English)
 *     PAYMENT: 'பணம் செலுத்துதல்' (Tamil) / 'Cash payment' (English)
 */
export function extractCleanDescription(text, type, customerName, language = 'en-IN') {
  let s = text.trim();
  const isTamil = hasTamilScript(text) || String(language).startsWith('ta');

  // Check English "bought ... worth/for/of/on" pattern first
  if (!isTamil) {
    const boughtMatch = /(?:bought|took)\s+(.+?)\s+(?:worth|for|of|on)\b/i.exec(s);
    if (boughtMatch && boughtMatch[1]) {
      const candidate = cleanDescriptionTokens(boughtMatch[1], customerName);
      if (candidate) return capitalizeWords(candidate);
    }
    const itemForMatch = /\bfor\s+([a-zA-Z\s,&-]+?)(?:\s+(?:worth|on|today|yesterday|for|credit|udhaar|rupees|rs|\d)|$)/i.exec(s);
    if (itemForMatch && itemForMatch[1]) {
      const candidate = cleanDescriptionTokens(itemForMatch[1], customerName);
      if (candidate && candidate.toLowerCase() !== (customerName || '').toLowerCase()) {
        return capitalizeWords(candidate);
      }
    }
  }

  // 1. Remove customer name & all its transliterated variations and case suffixes
  if (customerName) {
    const nameVariants = getNameMatchKeys(customerName);
    nameVariants.push(customerName);
    nameVariants.sort((a, b) => b.length - a.length);
    for (const v of nameVariants) {
      const custRegex = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${escapeRegex(v)}(?:க்கு|வுக்கு|ற்கு|களுக்கு|யின்|இன்|உடைய|விடம்|ிடம்|கிட்ட|கிட்டே|'s|ku|kku|in|oda)?(?=[^\\p{L}\\p{M}\\p{N}]|$)`, 'giu');
      s = s.replace(custRegex, ' ');
    }
  }

  // 2. Remove multi-word and single-word intent phrases (longest first)
  const sortedIntent = [...INTENT_PHRASES].sort((a, b) => b.length - a.length);
  for (const phrase of sortedIntent) {
    const pRegex = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${escapeRegex(phrase)}(?=[^\\p{L}\\p{M}\\p{N}]|$)`, 'giu');
    s = s.replace(pRegex, ' ');
  }

  // 3. Remove Tamil & Tanglish number words
  const sortedNumberWords = [
    ...Object.keys(TAMIL_NUMBER_WORDS),
    ...Object.keys(TANGLISH_NUMBER_WORDS),
  ].sort((a, b) => b.length - a.length);
  for (const nw of sortedNumberWords) {
    const nwRegex = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${escapeRegex(nw)}(?=[^\\p{L}\\p{M}\\p{N}]|$)`, 'giu');
    s = s.replace(nwRegex, ' ');
  }

  // 4. Remove numeric amounts, currencies, and dates
  s = s
    .replace(/(?:₹|rs\.?|inr)\s*\d+(?:\.\d{1,2})?/gi, ' ')
    .replace(/\d+(?:\.\d{1,2})?\s*(?:rupees?|rs\.?|inr|ரூபாய்|ரூபா|rooba|roobai)?/gi, ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
    .replace(/\b\d+\b/g, ' ');

  // 5. Clean punctuation while PRESERVING letters and combining vowel/pulli marks: \p{L}\p{M}
  s = s.replace(/[^\p{L}\p{M}\p{N}\s,&-]/gu, ' ');

  // 6. Filter tokens against filler stopwords
  const tokens = s
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => !FILLER_STOPWORDS.has(t.toLowerCase()) && !STOP_WORDS.has(t.toLowerCase()));

  const cleaned = tokens.join(' ').trim();

  if (cleaned) {
    if (!hasTamilScript(cleaned)) {
      return capitalizeWords(cleaned);
    }
    return cleaned;
  }

  // 7. Safe Fallback Descriptions
  if (isTamil) {
    return type === 'PAYMENT' ? 'பணம் செலுத்துதல்' : 'கடன் பதிவு';
  }
  return type === 'PAYMENT' ? 'Cash payment' : 'Groceries';
}

export function extractDescription(text, type, customerName, language = 'en-IN') {
  return extractCleanDescription(text, type, customerName, language);
}

function cleanDescriptionTokens(text, customerName) {
  let s = text;
  if (customerName) {
    s = s.replace(new RegExp(escapeRegex(customerName), 'gi'), ' ');
  }
  for (const nw of Object.keys(TAMIL_NUMBER_WORDS)) {
    s = s.replace(new RegExp(escapeRegex(nw), 'gi'), ' ');
  }
  s = s
    .replace(/(?:₹|rs\.?|inr)\s*\d+(?:\.\d{1,2})?/gi, ' ')
    .replace(/\d+(?:\.\d{1,2})?\s*(?:rupees?|rs\.?|inr|ரூபாய்|ரூபா|rooba|roobai)?/gi, ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N}\s,&-]/gu, ' ');

  const tokens = s
    .split(/\s+/)
    .filter(Boolean)
    .filter((t) => !STOP_WORDS.has(t.toLowerCase()) && !FILLER_STOPWORDS.has(t.toLowerCase()));

  return tokens.join(' ').trim();
}

/**
 * Detect voice balance, payment, summary, or top-debtor enquiry intents.
 */
function detectEnquiryIntent(text, existingCustomers) {
  const lower = text.toLowerCase();

  // 1. Highest outstanding: "யாருக்கு அதிக பாக்கி உள்ளது?", "Who owes the most?"
  if (
    (text.includes('யாருக்கு') && (text.includes('அதிக') || text.includes('பாக்கி') || text.includes('கடன்'))) ||
    (lower.includes('who') && (lower.includes('highest') || lower.includes('most') || lower.includes('maximum')))
  ) {
    return { intent: 'HIGHEST_OUTSTANDING' };
  }

  // 2. Today's summary / sales / credits:
  // "இன்று விற்பனை எவ்வளவு?", "இன்றைய வரவு எவ்வளவு?", "இன்றைய கடன் எவ்வளவு?", "Inniku sales evlo?"
  if (
    (lower.includes('today') || text.includes('இன்றைய') || text.includes('இன்று') || lower.includes('inniku') || lower.includes('innaiku')) &&
    (lower.includes('credit') ||
      lower.includes('udhaar') ||
      lower.includes('sales') ||
      lower.includes('varavu') ||
      text.includes('கடன்') ||
      text.includes('விற்பனை') ||
      text.includes('வரவு')) &&
    !extractAmount(text)
  ) {
    return { intent: 'TODAY_CREDITS' };
  }

  // 3. Total shop outstanding:
  // "மொத்த பாக்கி எவ்வளவு?", "மொத்த கடன் எவ்வளவு?", "Show my total outstanding", "Moththa baaki evlo?"
  if (
    (lower.includes('total') || text.includes('மொத்த') || lower.includes('moththa')) &&
    (lower.includes('outstanding') ||
      lower.includes('credit') ||
      lower.includes('owe') ||
      lower.includes('balance') ||
      lower.includes('baaki') ||
      text.includes('பாக்கி') ||
      text.includes('கடன்'))
  ) {
    return { intent: 'TOTAL_OUTSTANDING' };
  }

  // 4. Customer payment enquiry:
  // "ரவி எவ்வளவு பணம் கொடுத்துள்ளார்?", "ரவி எவ்வளவு கட்டியுள்ளார்?", "How much did Ravi pay?"
  const hasPaymentEnquirySignal =
    (lower.includes('how much') || lower.includes('show') || text.includes('எவ்வளவு') || lower.includes('evlo')) &&
    (lower.includes('pay') ||
      lower.includes('paid') ||
      lower.includes('payment') ||
      text.includes('கொடுத்துள்ளார்') ||
      text.includes('செலுத்தினார்') ||
      text.includes('கட்டியுள்ளார்') ||
      text.includes('கொடுத்தார்'));

  if (hasPaymentEnquirySignal && !extractAmount(text)) {
    const cust = extractCustomer(text, existingCustomers);
    if (cust.isAmbiguous) {
      return { intent: 'AMBIGUOUS_CUSTOMER', candidates: cust.candidateNames };
    }
    return { intent: 'CUSTOMER_PAYMENTS', customerName: cust.customerName };
  }

  // 5. Customer balance enquiry:
  // "ரவி எவ்வளவு பாக்கி வைத்திருக்கிறார்?", "ரவியின் கடன் எவ்வளவு?", "ரவிக்கு எவ்வளவு பாக்கி?", "How much does Ravi owe me?"
  const hasQuestionWord =
    lower.includes('how much') ||
    lower.includes('evlo') ||
    text.includes('எவ்வளவு');

  const hasBalanceSignal =
    hasQuestionWord ||
    lower.includes('owe') ||
    lower.includes('balance') ||
    lower.includes('baaki') ||
    lower.includes('paaki') ||
    (text.includes('பாக்கி') && !text.includes('பாக்கி கட்டினார்') && !text.includes('பாக்கி அடைத்தார்'));

  if (hasBalanceSignal && !extractAmount(text)) {
    const cust = extractCustomer(text, existingCustomers);
    if (cust.isAmbiguous) {
      return { intent: 'AMBIGUOUS_CUSTOMER', candidates: cust.candidateNames };
    }
    if (cust.customerName) {
      return { intent: 'BALANCE_ENQUIRY', customerName: cust.customerName };
    }
    if (lower.includes('outstanding') || lower.includes('balance') || text.includes('பாக்கி')) {
      return { intent: 'TOTAL_OUTSTANDING' };
    }
  }

  return null;
}

/**
 * Determine CREDIT vs PAYMENT transaction type accurately in Tamil and Tanglish.
 */
function classifyTransactionType(text) {
  const lower = text.toLowerCase();

  // PRIORITY 1: Explicit "கடனாக கொடுத்தேன்" / "கடனா கொடுத்தேன்" / "கடனாக குடுத்தேன்"
  // Shopkeeper gave provisions as credit -> CREDIT!
  if (/கடனா(?:க)?\s+(?:கொடுத்தேன்|குடுத்தேன்|தந்தேன்)/u.test(text) || /kadan(?:aga)?\s+(?:koduthen|kuduthen)/i.test(lower)) {
    return 'CREDIT';
  }

  // PRIORITY 2: Explicit payment indicators:
  // "பாக்கி கட்டினார்", "பாக்கி அடைத்தார்", "பாக்கி தீர்த்தார்", "பாக்கி செலுத்தினார்", "பணம் கொடுத்தார்", "பணம் செலுத்தினார்", "ரூபாய் தந்தார்", "செட்டில் செய்தார்"
  const isExplicitPayment =
    /(?:பாக்கி|பணம்|ரூபாய்|ரூபா)\s*(?:கட்டினார்|அடைத்தார்|செலுத்தினார்|தீர்த்தார்|தந்தார்|கொடுத்தார்|குடுத்தார்)/u.test(text) ||
    /(?:baaki|panam|rooba|roobai)\s*(?:kattinar|kuduthaar|koduthar|thanthaar|settled)/i.test(lower) ||
    /செட்டில்\s+செய்தார்/u.test(text) ||
    /\b(?:paid|pay|payment|received|settled|returned|deposit)\b/i.test(lower);

  if (isExplicitPayment) {
    return 'PAYMENT';
  }

  // PRIORITY 3: Explicit credit indicators:
  // "கடன் வாங்கினார்", "கடன்", "பாக்கி எழுதுங்கள்", "பாக்கி வைத்துள்ளார்", "udhaar", "bought on credit"
  const isCredit =
    /(?:கடன்\s*வாங்கினார்|கடன்\s*வாங்குனார்|கடன்\s*வாங்கியது|பாக்கி\s*எழுதுங்கள்|பாக்கியில\s*போடு|கடன்)/u.test(text) ||
    /\b(?:credit|udhaar|udhar|bought|took|borrowed|kadan)\b/i.test(lower);

  if (isCredit) {
    return 'CREDIT';
  }

  // PRIORITY 4: General payment keywords if no credit signal
  if (/(?:கொடுத்தார்|குடுத்தார்|செலுத்தினார்|தந்தார்|வரவு)/u.test(text) || /\b(?:koduthar|kuduthaar|thanthaar)\b/i.test(lower)) {
    return 'PAYMENT';
  }

  // Default to CREDIT for Kirana store purchases
  return 'CREDIT';
}

/**
 * Deterministic local natural-language parser for Kirana credit transactions and enquiries.
 */
export function parseCommandLocally(transcript, existingCustomers = [], language = 'en-IN') {
  const text = normalizeTamilUnicode(transcript);
  if (!text) {
    return {
      intent: 'UNKNOWN',
      error: 'Empty command. Please speak or type a transaction or balance enquiry.',
      parserSource: 'local-fallback',
    };
  }

  // 1. Detect Enquiries (Balance, Total, Payments, Today, Top Debtor)
  const enquiry = detectEnquiryIntent(text, existingCustomers);
  if (enquiry) {
    return {
      ...enquiry,
      rawText: text,
      parserSource: 'local-fallback',
    };
  }

  // 2. Extract Amount
  const amount = extractAmount(text);

  // 3. Classify Transaction Type (CREDIT vs PAYMENT)
  const type = classifyTransactionType(text);

  // 4. Extract Customer Name
  const custResult = extractCustomer(text, existingCustomers);
  if (custResult.isAmbiguous) {
    return {
      intent: 'AMBIGUOUS_CUSTOMER',
      rawText: text,
      candidates: custResult.candidateNames,
      error: 'Multiple customers match this name. Please specify the full name.',
      parserSource: 'local-fallback',
    };
  }

  const customerName = custResult.customerName;
  const transactionDate = detectDate(text);
  const description = extractDescription(text, type, customerName, language);

  if (!amount || !customerName) {
    return {
      intent: 'UNKNOWN',
      rawText: text,
      partial: { customerName, amount, type, description, transactionDate },
      error: !amount
        ? 'Could not detect an amount. Try e.g. "ரவி முன்னூறு ரூபாய் கடன்" or "Ravi bought groceries worth 300 rupees on credit."'
        : 'Could not identify the customer name. Please include the customer name.',
      parserSource: 'local-fallback',
    };
  }

  return {
    intent: 'RECORD_TRANSACTION',
    customerName,
    amount,
    type,
    description,
    transactionDate,
    rawText: text,
    parserSource: 'local-fallback',
  };
}
