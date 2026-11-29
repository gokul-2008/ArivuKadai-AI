import { getTodayDateString } from '../utils/dateUtils.js';
import { parseCommandLocally } from '../utils/parserFallback.js';

const VALID_INTENTS = new Set([
  'RECORD_TRANSACTION',
  'BALANCE_ENQUIRY',
  'TOTAL_OUTSTANDING',
  'CUSTOMER_PAYMENTS',
  'TODAY_CREDITS',
  'HIGHEST_OUTSTANDING',
  'UNKNOWN',
]);

async function callGeminiParser(transcript, existingCustomers = [], language = 'en-IN') {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const today = getTodayDateString();
  const customerNames = existingCustomers.map((c) => c.name).join(', ') || 'None yet';

  const systemPrompt = `You are a structured voice command extractor for ArivuKadai AI, an Indian Kirana shop credit (Udhaar) ledger app.
Today's date is ${today}.
Known customers in database: ${customerNames}.
The user speaks in English, Tamil, or Tanglish (Tamil-English).

Classify the input into exactly one intent:
- RECORD_TRANSACTION: recording a new credit purchase (CREDIT, e.g. "கடன் வாங்கினார்", "கடனாக கொடுத்தேன்") or customer payment (PAYMENT, e.g. "பணம் கொடுத்தார்", "பாக்கி கட்டினார்"). Note: "கடனாக கொடுத்தேன்" is CREDIT given by shopkeeper.
- BALANCE_ENQUIRY: asking how much a specific customer owes (e.g. "ரவி எவ்வளவு பாக்கி வைத்திருக்கிறார்?", "ரவியின் கடன் எவ்வளவு?").
- TOTAL_OUTSTANDING: asking for the shop's total outstanding credit (e.g. "மொத்த பாக்கி எவ்வளவு?").
- HIGHEST_OUTSTANDING: asking who owes the most (e.g. "யாருக்கு அதிக பாக்கி உள்ளது?").
- CUSTOMER_PAYMENTS: asking how much a specific customer has paid (e.g. "ரவி எவ்வளவு பணம் கொடுத்துள்ளார்?").
- TODAY_CREDITS: asking to show today's credit transactions or sales summary (e.g. "இன்று விற்பனை எவ்வளவு?").
- UNKNOWN: cannot determine intent.

Support Tamil number words: ஐம்பது=50, நூறு=100, இருநூறு=200, முன்னூறு=300, ஐநூறு=500, ஆயிரம்=1000, ஆயிரத்து ஐநூறு=1500.

Return ONLY valid JSON with these fields:
{
  "intent": "...",
  "customerName": string or null,
  "amount": number or null,
  "type": "CREDIT" | "PAYMENT" | null,
  "description": string or null,
  "transactionDate": "YYYY-MM-DD" or null
}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nUser command: "${transcript}"` }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API responded with status ${response.status}`);
    }

    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error('Empty Gemini response');

    const parsed = JSON.parse(rawText);
    if (!parsed || !VALID_INTENTS.has(parsed.intent)) {
      throw new Error('Invalid intent from Gemini');
    }

    if (parsed.intent === 'RECORD_TRANSACTION') {
      const amount = Number(parsed.amount);
      if (!parsed.customerName || !Number.isFinite(amount) || amount <= 0) {
        throw new Error('Incomplete transaction fields from Gemini');
      }
      const type = String(parsed.type || 'CREDIT').toUpperCase() === 'PAYMENT' ? 'PAYMENT' : 'CREDIT';
      const isTamil = /[\u0B80-\u0BFF]/.test(transcript) || String(language).startsWith('ta');
      const fallbackDesc = isTamil
        ? (type === 'PAYMENT' ? 'பணம் செலுத்துதல்' : 'கடன் பதிவு')
        : (type === 'PAYMENT' ? 'Cash payment' : 'Groceries');
      return {
        intent: 'RECORD_TRANSACTION',
        customerName: String(parsed.customerName).trim(),
        amount: Math.round(amount * 100) / 100,
        type,
        description: (parsed.description && String(parsed.description).trim()) || fallbackDesc,
        transactionDate: parsed.transactionDate || today,
        rawText: transcript,
        parserSource: 'gemini',
      };
    }

    return {
      intent: parsed.intent,
      customerName: parsed.customerName ? String(parsed.customerName).trim() : null,
      rawText: transcript,
      parserSource: 'gemini',
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Parse a voice or text command using Gemini when configured, with deterministic local fallback.
 */
export async function parseVoiceCommand(transcript, existingCustomers = [], language = 'en-IN') {
  const cleaned = String(transcript || '').trim();
  if (!cleaned) {
    return parseCommandLocally('', existingCustomers, language);
  }

  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '') {
    try {
      const geminiResult = await callGeminiParser(cleaned, existingCustomers, language);
      if (geminiResult && geminiResult.intent !== 'UNKNOWN') {
        return geminiResult;
      }
    } catch (err) {
      console.warn('[AI Parser] Gemini failed, falling back to local parser:', err.message);
    }
  }

  return parseCommandLocally(cleaned, existingCustomers, language);
}
